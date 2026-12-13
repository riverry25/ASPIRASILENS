from __future__ import annotations

import re
from urllib.parse import parse_qs, urlparse

import httpx

from app.extractors.url_safe import ExtractedInput

YOUTUBE_ID_RE = re.compile(r"^[A-Za-z0-9_-]{11}$")
YOUTUBE_API_ENDPOINT = "https://www.googleapis.com/youtube/v3/videos"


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
            "Tambahkan kunci YouTube Data API v3 di ai-factcheck-service/.env atau salin pernyataan video ke mode Teks Klaim."
        )

    params = {
        "part": "snippet",
        "id": video_id,
        "key": api_key.strip(),
    }

    async with httpx.AsyncClient(timeout=8.0) as client:
        resp = await client.get(YOUTUBE_API_ENDPOINT, params=params)

    if resp.status_code in (403, 429):
        raise ValueError("Kuota atau izin YouTube Data API v3 tidak tersedia saat ini. Coba lagi nanti atau gunakan mode Teks Klaim.")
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

    # Gabungkan judul dan ringkasan awal deskripsi (maksimal 1200 karakter) sebagai pernyataan yang dicek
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
