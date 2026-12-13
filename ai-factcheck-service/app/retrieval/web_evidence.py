from __future__ import annotations

import re
import xml.etree.ElementTree as ET
from email.utils import parsedate_to_datetime

import httpx
from bs4 import BeautifulSoup

from app.retrieval.corpus import EvidenceItem, STOPWORDS_ID, _lexical_overlap

QUERY_NOISE = STOPWORDS_ID | frozenset(
    {
        "apakah", "benarkah", "betulkah", "katanya", "kabarnya", "tolong", "cek",
        "jadi", "menjadi", "saja", "banyak", "sangat", "banget", "sudah", "belum",
        "kang", "pak", "bapak", "ibu", "mas", "mbak", "bro", "gan", "daerah",
        "hoax", "hoaks", "benar", "salah", "fakta", "bukan", "tidak",
    }
)

CREDIBLE_PUBLISHERS = (
    ".go.id", "antara", "kompas", "tempo", "detik", "cnn indonesia", "cnbc indonesia",
    "liputan6", "tirto", "turnbackhoax", "cekfakta", "mafinda", "pikiran rakyat",
    "bbc", "republika", "mediaindonesia", "katadata", "bisnis.com", "prfm",
)

WIKIPEDIA_ID_API = "https://id.wikipedia.org/w/api.php"
GOOGLE_NEWS_RSS_ID = "https://news.google.com/rss/search"
USER_AGENT = "AspirasiLens-FactCheck/2.0 (+https://aspirasilens.local; contact: admin@aspirasilens.local)"


def build_search_query(text: str, max_terms: int = 8) -> str:
    """Saring kata kunci inti dari pertanyaan atau komentar warga untuk kueri pencarian bukti."""
    words = re.findall(r"[a-zA-Z0-9]+", (text or "").lower())
    seen: set[str] = set()
    terms: list[str] = []
    for w in words:
        mapped = "jalan" if w == "jalanan" else w
        if len(mapped) < 3 or mapped in QUERY_NOISE or mapped in seen:
            continue
        seen.add(mapped)
        terms.append(mapped)
        if len(terms) >= max_terms:
            break
    if not terms:
        fallback = [w for w in words if len(w) >= 3][:max_terms]
        return " ".join(fallback)
    return " ".join(terms)


def _publisher_bonus(publisher: str, url: str) -> float:
    combined = f"{publisher} {url}".lower()
    return 0.08 if any(p in combined for p in CREDIBLE_PUBLISHERS) else 0.0


def _iso_from_rss_date(raw: str | None) -> str | None:
    if not raw:
        return None
    try:
        return parsedate_to_datetime(raw.strip()).isoformat()
    except Exception:
        return raw.strip()


def parse_google_news_rss(xml_text: str, query: str, limit: int = 4) -> list[EvidenceItem]:
    """Parse XML Google News RSS Indonesia menjadi daftar EvidenceItem terurut relevansi."""
    if not xml_text or "<item>" not in xml_text:
        return []
    try:
        root = ET.fromstring(xml_text)
    except ET.ParseError:
        return []

    clean_q = build_search_query(query, max_terms=10)
    results: list[EvidenceItem] = []

    for item in root.findall(".//item")[:20]:
        raw_title = (item.findtext("title") or "").strip()
        link = (item.findtext("link") or "").strip()
        pub_date = _iso_from_rss_date(item.findtext("pubDate"))
        source_el = item.find("source")
        publisher = (source_el.text or "").strip() if source_el is not None and source_el.text else ""
        if not publisher and " - " in raw_title:
            parts = raw_title.rsplit(" - ", 1)
            raw_title, publisher = parts[0].strip(), parts[1].strip()
        elif publisher and raw_title.endswith(f" - {publisher}"):
            raw_title = raw_title[: -(len(publisher) + 3)].strip()
        publisher = publisher or "Media Berita Indonesia"

        raw_desc = item.findtext("description") or ""
        desc_text = " ".join(BeautifulSoup(raw_desc, "html.parser").get_text(" ", strip=True).split())
        # Bersihkan pengulangan nama penerbit di akhir snippet Google News
        if publisher and desc_text.endswith(publisher):
            desc_text = desc_text[: -len(publisher)].strip(" -–|")
        if len(desc_text) < 24 or desc_text.lower() == raw_title.lower() or raw_title.lower() in desc_text.lower():
            excerpt = desc_text if len(desc_text) >= len(raw_title) else raw_title
        else:
            excerpt = f"{raw_title}. {desc_text}"

        overlap = _lexical_overlap(clean_q, f"{raw_title} {excerpt}")
        if overlap < 0.14:
            continue
        score = round(min(1.0, overlap + _publisher_bonus(publisher, link)), 4)

        results.append(
            EvidenceItem(
                source_kind="berita_web",
                source_ref_id=None,
                title=raw_title[:260] or "Berita Terkait",
                publisher=publisher[:180],
                url=link if link.startswith(("http://", "https://")) else None,
                published_at=pub_date,
                excerpt=excerpt[:600],
                relevance_score=score,
                scope_note="Liputan berita publik dari indeks Google News Indonesia.",
            )
        )

    results.sort(key=lambda e: e.relevance_score, reverse=True)
    return results[:limit]


async def search_google_news_id(query: str, limit: int = 4) -> list[EvidenceItem]:
    """Ambil berita terkini berbahasa Indonesia dari Google News RSS (gratis, tanpa API key)."""
    clean_q = build_search_query(query, max_terms=8)
    if not clean_q:
        return []
    params = {"q": clean_q, "hl": "id", "gl": "ID", "ceid": "ID:id"}
    try:
        async with httpx.AsyncClient(timeout=6.0, headers={"User-Agent": USER_AGENT}, follow_redirects=True) as client:
            resp = await client.get(GOOGLE_NEWS_RSS_ID, params=params)
        if resp.status_code != 200:
            return []
        return parse_google_news_rss(resp.text, query, limit=limit)
    except Exception:
        return []


async def search_wikipedia_id(query: str, limit: int = 3) -> list[EvidenceItem]:
    """Cari rujukan ensiklopedia publik berbahasa Indonesia (Wikipedia ID) untuk fakta tokoh/jabatan/lembaga."""
    clean_q = build_search_query(query, max_terms=6)
    if not clean_q:
        return []

    search_queries = [clean_q]
    tokens = clean_q.split()
    # Jika kueri panjang (mis. "amran wakil presiden indonesia"), tambahkan kueri tokoh pertama + jabatan
    if len(tokens) >= 3:
        search_queries.append(" ".join(tokens[:2]))
        search_queries.append(tokens[0])

    page_ids: list[int] = []
    seen_ids: set[int] = set()
    try:
        async with httpx.AsyncClient(timeout=6.0, headers={"User-Agent": USER_AGENT}) as client:
            for sq in search_queries:
                if len(page_ids) >= limit:
                    break
                r = await client.get(
                    WIKIPEDIA_ID_API,
                    params={
                        "action": "query",
                        "list": "search",
                        "srsearch": sq,
                        "srlimit": limit,
                        "format": "json",
                    },
                )
                if r.status_code != 200:
                    continue
                for hit in (r.json().get("query") or {}).get("search") or []:
                    pid = int(hit["pageid"])
                    if pid not in seen_ids:
                        seen_ids.add(pid)
                        page_ids.append(pid)
                        if len(page_ids) >= limit:
                            break

            if not page_ids:
                return []

            p_resp = await client.get(
                WIKIPEDIA_ID_API,
                params={
                    "action": "query",
                    "prop": "extracts|info",
                    "inprop": "url",
                    "exintro": 1,
                    "explaintext": 1,
                    "exchars": 550,
                    "pageids": "|".join(str(p) for p in page_ids[:limit]),
                    "format": "json",
                },
            )
            if p_resp.status_code != 200:
                return []
            pages = (p_resp.json().get("query") or {}).get("pages") or {}
    except Exception:
        return []

    items: list[EvidenceItem] = []
    for pid in page_ids[:limit]:
        page = pages.get(str(pid))
        if not page:
            continue
        title = str(page.get("title") or "").strip()
        extract = " ".join(str(page.get("extract") or "").split()).strip()
        if not extract:
            continue
        fullurl = str(page.get("fullurl") or f"https://id.wikipedia.org/wiki/{title.replace(' ', '_')}")
        # Pastikan artikel relevan: minimal 2 kata kunci cocok, atau kata entitas pertama ada di judul artikel
        q_list = clean_q.split()
        q_tokens = set(q_list)
        doc_tokens = set(re.findall(r"[a-z0-9]+", f"{title} {extract}".lower()))
        title_tokens = set(re.findall(r"[a-z0-9]+", title.lower()))
        matched_count = len(q_tokens & doc_tokens)
        primary_in_title = bool(q_list and q_list[0] in title_tokens)
        overlap = _lexical_overlap(clean_q, f"{title} {extract}")
        if overlap < 0.25 or (matched_count < min(2, len(q_tokens)) and not primary_in_title):
            continue
        items.append(
            EvidenceItem(
                source_kind="wikipedia_id",
                source_ref_id=None,
                title=title[:260],
                publisher="Wikipedia Indonesia",
                url=fullurl,
                published_at=None,
                excerpt=extract[:600],
                relevance_score=round(min(1.0, overlap + 0.08), 4),
                scope_note="Ringkasan rujukan publik Wikipedia bahasa Indonesia (verifikasi tambahan ke sumber primer disarankan).",
            )
        )

    items.sort(key=lambda e: e.relevance_score, reverse=True)
    return items[:limit]
