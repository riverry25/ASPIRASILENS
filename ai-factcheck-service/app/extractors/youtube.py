from __future__ import annotations

import re
from typing import Any, Callable
from urllib.parse import parse_qs, urlparse

import httpx
from pydantic import BaseModel

from app.extractors.url_safe import ExtractedInput
from app.nlp.preprocess import redact_pii

YOUTUBE_ID_RE = re.compile(r"^[A-Za-z0-9_-]{11}$")
YOUTUBE_VIDEOS_ENDPOINT = "https://www.googleapis.com/youtube/v3/videos"
YOUTUBE_COMMENTS_ENDPOINT = "https://www.googleapis.com/youtube/v3/commentThreads"
YOUTUBE_OEMBED_ENDPOINT = "https://www.youtube.com/oembed"


class YoutubeComment(BaseModel):
    comment_id: str
    author_masked: str
    text: str
    published_at: str | None = None
    like_count: int = 0
    is_complaint: bool = False
    complaint_score: float = 0.0
    topic_hint: str | None = None


class YoutubePreview(BaseModel):
    video_id: str
    canonical_url: str
    title: str
    channel: str
    published_at: str | None = None
    description_excerpt: str = ""
    total_scanned_comments: int = 0
    filtered_complaint_count: int = 0
    comments: list[YoutubeComment] = []
    comments_note: str | None = None
    used_api_key: bool = False


def extract_youtube_video_id(url: str) -> str | None:
    """Ambil ID video YouTube (11 karakter) dari URL resmi YouTube."""
    try:
        parsed = urlparse((url or "").strip())
    except ValueError:
        return None

    host = (parsed.hostname or "").lower()
    video_id: str | None = None

    if host in ("youtu.be", "www.youtu.be"):
        parts = [p for p in parsed.path.split("/") if p]
        if parts:
            video_id = parts[0]
    elif host in ("youtube.com", "www.youtube.com", "m.youtube.com"):
        if parsed.path == "/watch":
            video_id = (parse_qs(parsed.query).get("v") or [None])[0]
        else:
            parts = [p for p in parsed.path.split("/") if p]
            if len(parts) >= 2 and parts[0] in ("shorts", "live", "embed"):
                video_id = parts[1]

    if video_id and YOUTUBE_ID_RE.match(video_id):
        return video_id
    return None


async def extract_youtube_claim(url: str, api_key: str | None) -> ExtractedInput:
    """Ambil judul & deskripsi video YouTube melalui YouTube Data API v3 sebagai input klaim yang diperiksa.

    Catatan kebijakan: metadata YouTube hanya digunakan sebagai teks klaim yang diverifikasi saat permintaan,
    bukan sebagai ground truth dan tidak disimpan untuk melatih model.
    """
    video_id = extract_youtube_video_id(url)
    if not video_id:
        raise ValueError("URL YouTube tidak valid. Gunakan format youtube.com/watch?v=... atau youtu.be/...")

    if not api_key or not api_key.strip():
        raise ValueError(
            "YOUTUBE_API_KEY belum dikonfigurasi pada backend AI FactCheck. "
            "Tambahkan kunci YouTube Data API v3 di ai-factcheck-service/.env atau tulis klaim video pada kolom pertanyaan."
        )

    params = {
        "part": "snippet",
        "id": video_id,
        "key": api_key.strip(),
    }

    async with httpx.AsyncClient(timeout=8.0) as client:
        resp = await client.get(YOUTUBE_VIDEOS_ENDPOINT, params=params)

    if resp.status_code in (403, 429):
        raise ValueError("Kuota atau izin YouTube Data API v3 tidak tersedia saat ini. Coba lagi nanti atau tulis klaim langsung.")
    if resp.status_code >= 400:
        raise ValueError(f"Gagal membaca metadata video YouTube (HTTP {resp.status_code}).")

    payload = resp.json()
    items = payload.get("items") or []
    if not items:
        raise ValueError("Video YouTube tidak ditemukan atau bersifat privat.")

    snippet = items[0].get("snippet") or {}
    title = " ".join(str(snippet.get("title") or "").split()).strip()
    channel = " ".join(str(snippet.get("channelTitle") or "Kanal YouTube").split()).strip()
    description = " ".join(str(snippet.get("description") or "").split()).strip()
    published_at = snippet.get("publishedAt")

    combined = f"{title}. {description[:900]}".strip()
    if len(combined) < 8:
        raise ValueError("Metadata video YouTube tidak memuat teks yang cukup untuk diperiksa.")

    return ExtractedInput(
        source_mode="youtube",
        canonical_url=f"https://www.youtube.com/watch?v={video_id}",
        title=title or f"Video YouTube {video_id}",
        publisher=f"YouTube · {channel}",
        published_at=published_at,
        text=combined[:1500],
    )


async def fetch_youtube_preview(
    url: str,
    api_key: str | None,
    classifier: Callable[[str], Any] | None = None,
    only_complaints: bool = True,
    max_comments: int = 30,
) -> YoutubePreview:
    """Ambil pratinjau video & komentar publik YouTube lalu saring khusus keluhan warga via model NLP."""
    video_id = extract_youtube_video_id(url)
    if not video_id:
        raise ValueError("URL YouTube tidak valid. Gunakan format youtube.com/watch?v=... atau youtu.be/...")

    canonical = f"https://www.youtube.com/watch?v={video_id}"

    # Fallback aman ke oEmbed publik jika YOUTUBE_API_KEY belum diisi
    if not api_key or not api_key.strip():
        title = f"Video YouTube ({video_id})"
        channel = "Kanal YouTube"
        try:
            async with httpx.AsyncClient(timeout=6.0) as client:
                r = await client.get(YOUTUBE_OEMBED_ENDPOINT, params={"url": canonical, "format": "json"})
            if r.status_code == 200:
                info = r.json()
                title = str(info.get("title") or title).strip()
                channel = str(info.get("author_name") or channel).strip()
        except Exception:
            pass
        return YoutubePreview(
            video_id=video_id,
            canonical_url=canonical,
            title=title,
            channel=channel,
            description_excerpt="",
            total_scanned_comments=0,
            filtered_complaint_count=0,
            comments=[],
            comments_note=(
                "Tambahkan YOUTUBE_API_KEY di ai-factcheck-service/.env untuk memuat dan menyaring "
                "komentar keluhan warga dari video ini secara otomatis."
            ),
            used_api_key=False,
        )

    key = api_key.strip()
    async with httpx.AsyncClient(timeout=8.0) as client:
        v_resp = await client.get(YOUTUBE_VIDEOS_ENDPOINT, params={"part": "snippet", "id": video_id, "key": key})
        if v_resp.status_code in (403, 429):
            raise ValueError("Kuota atau izin YouTube Data API v3 tidak tersedia saat ini.")
        if v_resp.status_code >= 400:
            raise ValueError(f"Gagal membaca metadata video YouTube (HTTP {v_resp.status_code}).")
        v_items = v_resp.json().get("items") or []
        if not v_items:
            raise ValueError("Video YouTube tidak ditemukan atau bersifat privat.")

        snippet = v_items[0].get("snippet") or {}
        title = " ".join(str(snippet.get("title") or f"Video {video_id}").split()).strip()
        channel = " ".join(str(snippet.get("channelTitle") or "Kanal YouTube").split()).strip()
        published_at = snippet.get("publishedAt")
        description = " ".join(str(snippet.get("description") or "").split()).strip()[:360]

        c_resp = await client.get(
            YOUTUBE_COMMENTS_ENDPOINT,
            params={
                "part": "snippet",
                "videoId": video_id,
                "maxResults": min(max(max_comments, 5), 50),
                "order": "relevance",
                "textFormat": "plainText",
                "key": key,
            },
        )

    if c_resp.status_code in (403, 404):
        return YoutubePreview(
            video_id=video_id,
            canonical_url=canonical,
            title=title,
            channel=channel,
            published_at=published_at,
            description_excerpt=description,
            total_scanned_comments=0,
            filtered_complaint_count=0,
            comments=[],
            comments_note="Komentar pada video ini dinonaktifkan atau dibatasi oleh pemilik kanal.",
            used_api_key=True,
        )

    raw_items = (c_resp.json().get("items") or []) if c_resp.status_code == 200 else []
    scanned: list[YoutubeComment] = []

    for idx, item in enumerate(raw_items, start=1):
        top = ((item.get("snippet") or {}).get("topLevelComment") or {}).get("snippet") or {}
        raw_text = str(top.get("textDisplay") or "").strip()
        if len(raw_text) < 8:
            continue
        redacted, _ = redact_pii(raw_text)
        redacted = redacted[:500]

        is_comp = True
        score = 0.5
        topic_hint: str | None = None
        if classifier is not None:
            sig = classifier(redacted)
            is_comp = bool(sig.is_complaint)
            score = float(sig.complaint_score)
            topic_hint = sig.topic_hint

        scanned.append(
            YoutubeComment(
                comment_id=str(item.get("id") or f"c-{idx}"),
                author_masked=f"Warga #{idx}",
                text=redacted,
                published_at=top.get("publishedAt"),
                like_count=int(top.get("likeCount") or 0),
                is_complaint=is_comp,
                complaint_score=round(score, 4),
                topic_hint=topic_hint,
            )
        )

    complaints_only = [c for c in scanned if c.is_complaint]
    complaints_only.sort(key=lambda c: (c.complaint_score, c.like_count), reverse=True)
    displayed = complaints_only if only_complaints else sorted(scanned, key=lambda c: (c.is_complaint, c.complaint_score, c.like_count), reverse=True)

    note: str | None = None
    if scanned and not complaints_only and only_complaints:
        note = f"Dari {len(scanned)} komentar publik teratas, model NLP tidak menemukan komentar berbentuk keluhan layanan warga."

    return YoutubePreview(
        video_id=video_id,
        canonical_url=canonical,
        title=title,
        channel=channel,
        published_at=published_at,
        description_excerpt=description,
        total_scanned_comments=len(scanned),
        filtered_complaint_count=len(complaints_only),
        comments=displayed,
        comments_note=note,
        used_api_key=True,
    )
