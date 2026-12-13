import asyncio
import pytest

from app.extractors.url_safe import UnsafeUrlError, validate_public_url, parse_html_article
from app.extractors.youtube import extract_youtube_video_id, extract_youtube_claim


@pytest.mark.parametrize(
    "bad_url",
    [
        "http://127.0.0.1:5173/dashboard",
        "http://localhost:8000/health",
        "http://169.254.169.254/latest/meta-data/",
        "http://10.0.0.5/internal",
        "http://192.168.1.1/admin",
        "http://[::1]/secret",
        "file:///etc/passwd",
        "javascript:alert(1)",
    ],
)
def test_validate_public_url_blocks_ssrf_and_non_http(bad_url: str):
    with pytest.raises(UnsafeUrlError):
        validate_public_url(bad_url)


def test_parse_html_article_extracts_clean_text_and_metadata():
    html = """
    <html>
      <head>
        <title>Realisasi Jalur Rimbun Capai 8 Ruas - Media Kota</title>
        <meta property="og:site_name" content="Media Kota" />
        <meta property="article:published_time" content="2026-12-06T08:00:00Z" />
      </head>
      <body>
        <script>alert('xss')</script>
        <article>
          <h1>Realisasi Jalur Rimbun Capai 8 Ruas</h1>
          <p>Dinas Pekerjaan Umum mencatat delapan dari dua belas ruas Jalur Rimbun telah rampung pada semester kedua.</p>
          <p>Empat ruas tersisa dijadwalkan lanjut pada triwulan berikutnya.</p>
        </article>
      </body>
    </html>
    """
    parsed = parse_html_article("https://berita.contoh.go.id/jalur-rimbun", html)
    assert "Media Kota" in parsed.publisher
    assert "delapan dari dua belas ruas" in parsed.text.lower()
    assert "alert('xss')" not in parsed.text
    assert parsed.published_at == "2026-12-06T08:00:00Z"


@pytest.mark.parametrize(
    "url,expected",
    [
        ("https://www.youtube.com/watch?v=dQw4w9WgXcQ", "dQw4w9WgXcQ"),
        ("https://youtu.be/dQw4w9WgXcQ?t=12", "dQw4w9WgXcQ"),
        ("https://www.youtube.com/shorts/abcDEF12345", "abcDEF12345"),
        ("https://example.com/berita", None),
    ],
)
def test_extract_youtube_video_id(url: str, expected: str | None):
    assert extract_youtube_video_id(url) == expected


def test_extract_youtube_claim_requires_api_key_gracefully():
    with pytest.raises(ValueError, match="YOUTUBE_API_KEY"):
        asyncio.run(extract_youtube_claim("https://youtu.be/dQw4w9WgXcQ", api_key=None))
