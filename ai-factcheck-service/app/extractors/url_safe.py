from __future__ import annotations

import ipaddress
import socket
from urllib.parse import urljoin, urlparse

import httpx
from bs4 import BeautifulSoup
from pydantic import BaseModel

MAX_DOWNLOAD_BYTES = 1_500_000
MAX_REDIRECTS = 3
FETCH_TIMEOUT_SECONDS = 8.0


class UnsafeUrlError(ValueError):
    """Dilempar ketika URL melanggar kebijakan keamanan SSRF/skema."""


class ExtractedInput(BaseModel):
    source_mode: str
    canonical_url: str
    title: str
    publisher: str
    published_at: str | None = None
    text: str


def _is_forbidden_ip(ip_str: str) -> bool:
    try:
        ip = ipaddress.ip_address(ip_str)
    except ValueError:
        return True
    return (
        ip.is_private
        or ip.is_loopback
        or ip.is_link_local
        or ip.is_multicast
        or ip.is_reserved
        or ip.is_unspecified
    )


def validate_public_url(url: str) -> str:
    """Validasi ketat anti-SSRF: hanya HTTP(S) dan hanya alamat IP publik."""
    cleaned = (url or "").strip()
    if len(cleaned) < 10 or len(cleaned) > 1000:
        raise UnsafeUrlError("Panjang URL tidak valid (10–1000 karakter).")

    parsed = urlparse(cleaned)
    if parsed.scheme not in ("http", "https"):
        raise UnsafeUrlError("Hanya protokol http dan https yang diizinkan.")

    host = (parsed.hostname or "").strip().lower()
    if not host:
        raise UnsafeUrlError("Hostname URL tidak ditemukan.")

    if host in ("localhost", "localhost.localdomain") or host.endswith((".local", ".internal", ".localhost")):
        raise UnsafeUrlError("Host jaringan lokal tidak diizinkan.")

    # Jika host berbentuk literal IP, periksa langsung
    try:
        ipaddress.ip_address(host)
        if _is_forbidden_ip(host):
            raise UnsafeUrlError("Alamat IP privat, loopback, atau metadata diblokir.")
        return cleaned
    except ValueError:
        pass

    # Resolusi DNS dan pastikan tidak ada IP hasil resolusi yang mengarah ke jaringan privat
    try:
        infos = socket.getaddrinfo(host, parsed.port or (443 if parsed.scheme == "https" else 80), type=socket.SOCK_STREAM)
    except socket.gaierror as exc:
        raise UnsafeUrlError(f"Host tidak dapat diresolusi secara publik: {host}") from exc

    if not infos:
        raise UnsafeUrlError("Tidak ada alamat IP publik untuk host tersebut.")

    for info in infos:
        ip_addr = info[4][0]
        if _is_forbidden_ip(ip_addr):
            raise UnsafeUrlError("Host mengarah ke alamat IP privat atau loopback dan diblokir demi keamanan.")

    return cleaned


def parse_html_article(url: str, html: str) -> ExtractedInput:
    """Ekstrak judul, penerbit, tanggal terbit, dan teks utama bersih dari HTML artikel."""
    soup = BeautifulSoup(html, "html.parser")
    for tag in soup(["script", "style", "noscript", "iframe", "svg", "nav", "footer"]):
        tag.decompose()

    title_el = soup.find("meta", property="og:title")
    title = (title_el.get("content") if title_el else None) or (soup.title.string if soup.title else None) or url
    title = " ".join(str(title).split()).strip()[:280]

    pub_el = soup.find("meta", property="og:site_name")
    publisher = (pub_el.get("content") if pub_el else None) or (urlparse(url).hostname or "Sumber Web")
    publisher = " ".join(str(publisher).split()).strip()[:180]

    date_el = (
        soup.find("meta", property="article:published_time")
        or soup.find("meta", attrs={"name": "pubdate"})
        or soup.find("meta", attrs={"name": "date"})
        or soup.find("time")
    )
    published_at: str | None = None
    if date_el:
        raw_dt = date_el.get("content") or date_el.get("datetime")
        if raw_dt:
            published_at = str(raw_dt).strip()[:64]

    container = soup.find("article") or soup.find("main") or soup.body or soup
    paragraphs = [" ".join(p.get_text(" ", strip=True).split()) for p in container.find_all(["h1", "h2", "p"])]
    meaningful = [p for p in paragraphs if len(p) >= 20]
    body_text = " ".join(meaningful) if meaningful else " ".join(container.get_text(" ", strip=True).split())
    combined = f"{title}. {body_text}".strip()[:1800]

    return ExtractedInput(
        source_mode="url",
        canonical_url=url,
        title=title,
        publisher=publisher,
        published_at=published_at,
        text=combined,
    )


async def extract_url_content(url: str) -> ExtractedInput:
    """Ambil halaman web publik secara aman dengan validasi setiap redirect dan batas ukuran."""
    current_url = validate_public_url(url)
    headers = {"User-Agent": "AspirasiLens-FactCheck/1.0 (+https://aspirasilens.local)"}

    async with httpx.AsyncClient(timeout=FETCH_TIMEOUT_SECONDS, follow_redirects=False, headers=headers) as client:
        for _ in range(MAX_REDIRECTS + 1):
            async with client.stream("GET", current_url) as resp:
                if resp.status_code in (301, 302, 303, 307, 308):
                    location = resp.headers.get("location")
                    if not location:
                        raise UnsafeUrlError("Redirect tidak memiliki tujuan yang sah.")
                    current_url = validate_public_url(urljoin(current_url, location))
                    continue

                if resp.status_code >= 400:
                    raise ValueError(f"Gagal mengakses halaman sumber (HTTP {resp.status_code}).")

                content_type = resp.headers.get("content-type", "").lower()
                if "text/html" not in content_type and "text/plain" not in content_type:
                    raise ValueError("URL tidak mengembalikan dokumen HTML atau teks yang dapat diperiksa.")

                chunks: list[bytes] = []
                total = 0
                async for chunk in resp.aiter_bytes():
                    total += len(chunk)
                    if total > MAX_DOWNLOAD_BYTES:
                        break
                    chunks.append(chunk)

                raw_text = b"".join(chunks).decode(resp.encoding or "utf-8", errors="replace")
                return parse_html_article(current_url, raw_text)

    raise UnsafeUrlError("Terlalu banyak pengalihan (redirect) pada URL sumber.")
