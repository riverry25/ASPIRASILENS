import asyncio
import pytest

from app.extractors.url_safe import UnsafeUrlError, validate_public_url, parse_html_article
from app.extractors.youtube import extract_youtube_video_id, extract_youtube_claim, fetch_youtube_preview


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


def test_fetch_youtube_preview_filters_only_citizen_complaints_and_redacts_pii(monkeypatch):
    import httpx
    from pydantic import BaseModel

    class FakeSignal(BaseModel):
        is_complaint: bool
        complaint_score: float
        label: str
        topic_hint: str | None = None

    def fake_classifier(text: str) -> FakeSignal:
        low = text.lower()
        is_c = "jalan" in low or "rusak" in low
        return FakeSignal(
            is_complaint=is_c,
            complaint_score=0.92 if is_c else 0.08,
            label="citizen_complaint" if is_c else "non_complaint_noise",
            topic_hint="Infrastruktur" if is_c else None,
        )

    class FakeResp:
        def __init__(self, status_code: int, payload: dict):
            self.status_code = status_code
            self._payload = payload

        def json(self):
            return self._payload

    async def fake_get(self, url, params=None, **kwargs):
        if "videos" in url:
            return FakeResp(
                200,
                {
                    "items": [
                        {
                            "snippet": {
                                "title": "Kang Dedi Cek Jalan di Jawa Barat",
                                "channelTitle": "Kanal Resmi",
                                "description": "Kunjungan lapangan infrastruktur daerah.",
                                "publishedAt": "2026-12-10T08:00:00Z",
                            }
                        }
                    ]
                },
            )
        return FakeResp(
            200,
            {
                "items": [
                    {
                        "id": "c1",
                        "snippet": {
                            "topLevelComment": {
                                "snippet": {
                                    "authorDisplayName": "Budi Santoso",
                                    "textDisplay": "Kang Dedi jalanan di daerah Bandung rusak banyak hubungi 0812-3456-7890",
                                    "publishedAt": "2026-12-11T09:00:00Z",
                                    "likeCount": 42,
                                }
                            }
                        },
                    },
                    {
                        "id": "c2",
                        "snippet": {
                            "topLevelComment": {
                                "snippet": {
                                    "authorDisplayName": "Ani",
                                    "textDisplay": "Hadir pak sehat selalu kang!",
                                    "publishedAt": "2026-12-11T09:05:00Z",
                                    "likeCount": 120,
                                }
                            }
                        },
                    },
                    {
                        "id": "c3",
                        "snippet": {
                            "topLevelComment": {
                                "snippet": {
                                    "authorDisplayName": "Bot",
                                    "textDisplay": "Pertamax gan subrek balik!",
                                    "publishedAt": "2026-12-11T09:10:00Z",
                                    "likeCount": 1,
                                }
                            }
                        },
                    },
                ]
            },
        )

    monkeypatch.setattr(httpx.AsyncClient, "get", fake_get)

    preview = asyncio.run(
        fetch_youtube_preview(
            "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
            api_key="fake-test-key",
            classifier=fake_classifier,
            only_complaints=True,
        )
    )
    assert preview.total_scanned_comments == 3
    assert preview.filtered_complaint_count == 1
    assert len(preview.comments) == 1
    assert preview.comments[0].is_complaint is True
    assert "0812" not in preview.comments[0].text
    assert "Budi Santoso" not in preview.comments[0].author_masked


def test_fetch_youtube_preview_falls_back_to_oembed_without_api_key(monkeypatch):
    import httpx

    class FakeResp:
        status_code = 200

        def json(self):
            return {"title": "Video Pelantikan Pejabat", "author_name": "Berita Resmi"}

    async def fake_get(self, url, params=None, **kwargs):
        assert "oembed" in url
        return FakeResp()

    monkeypatch.setattr(httpx.AsyncClient, "get", fake_get)

    preview = asyncio.run(fetch_youtube_preview("https://youtu.be/dQw4w9WgXcQ", api_key=None))
    assert preview.used_api_key is False
    assert preview.title == "Video Pelantikan Pejabat"
    assert preview.channel == "Berita Resmi"
    assert preview.comments == []
    assert preview.comments_note and "YOUTUBE_API_KEY" in preview.comments_note

