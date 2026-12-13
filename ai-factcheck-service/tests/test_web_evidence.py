import asyncio
import httpx

from app.retrieval.web_evidence import (
    build_search_query,
    parse_google_news_rss,
    search_google_news_id,
    search_wikipedia_id,
)


def test_build_search_query_removes_question_noise():
    q = build_search_query("Apakah Amran jadi Wakil Presiden Indonesia?")
    assert "apakah" not in q.lower()
    assert "amran" in q.lower()
    assert "wakil" in q.lower()
    assert "presiden" in q.lower()


def test_parse_google_news_rss_extracts_articles_and_ranks_by_relevance():
    rss = """<?xml version="1.0" encoding="UTF-8"?>
    <rss version="2.0">
      <channel>
        <item>
          <title>Hasil Pertandingan Sepak Bola Liga Eropa - BolaNews</title>
          <link>https://news.google.com/rss/articles/bola123</link>
          <pubDate>Thu, 10 Dec 2026 07:00:00 GMT</pubDate>
          <source url="https://bolanews.example">BolaNews</source>
          <description>&lt;a href="https://bolanews.example"&gt;Pertandingan berakhir imbang.&lt;/a&gt;</description>
        </item>
        <item>
          <title>Jalan Rusak di Daerah Bandung Mulai Diperbaiki Dinas Bina Marga - Kompas.com</title>
          <link>https://news.google.com/rss/articles/bandung456</link>
          <pubDate>Fri, 11 Dec 2026 09:30:00 GMT</pubDate>
          <source url="https://kompas.com">Kompas.com</source>
          <description>&lt;p&gt;Sejumlah ruas jalan rusak di daerah Bandung mendapat penanganan perbaikan aspal.&lt;/p&gt;</description>
        </item>
      </channel>
    </rss>
    """
    items = parse_google_news_rss(rss, "kang dedi jalanan di daerah bandung rusak banyak", limit=4)
    assert len(items) == 1
    assert items[0].source_kind == "berita_web"
    assert items[0].publisher == "Kompas.com"
    assert items[0].url == "https://news.google.com/rss/articles/bandung456"
    assert "bandung" in items[0].excerpt.lower()


def test_search_wikipedia_id_parses_search_and_summary(monkeypatch):
    class FakeResp:
        def __init__(self, payload: dict):
            self.status_code = 200
            self._payload = payload

        def json(self):
            return self._payload

    async def fake_get(self, url, params=None, **kwargs):
        if params and params.get("list") == "search":
            return FakeResp(
                {
                    "query": {
                        "search": [
                            {"pageid": 101, "title": "Amran Sulaiman"},
                        ]
                    }
                }
            )
        return FakeResp(
            {
                "query": {
                    "pages": {
                        "101": {
                            "pageid": 101,
                            "title": "Amran Sulaiman",
                            "extract": "Andi Amran Sulaiman adalah Menteri Pertanian Republik Indonesia sejak 2023.",
                            "fullurl": "https://id.wikipedia.org/wiki/Amran_Sulaiman",
                        }
                    }
                }
            }
        )

    monkeypatch.setattr(httpx.AsyncClient, "get", fake_get)
    results = asyncio.run(search_wikipedia_id("apakah amran jadi wakil presiden", limit=3))
    assert len(results) == 1
    assert results[0].source_kind == "wikipedia_id"
    assert results[0].publisher == "Wikipedia Indonesia"
    assert results[0].url == "https://id.wikipedia.org/wiki/Amran_Sulaiman"
    assert "Menteri Pertanian" in results[0].excerpt


def test_web_evidence_handles_network_errors_gracefully(monkeypatch):
    async def broken_get(self, url, **kwargs):
        raise httpx.ConnectTimeout("timeout")

    monkeypatch.setattr(httpx.AsyncClient, "get", broken_get)
    assert asyncio.run(search_wikipedia_id("amran wakil presiden")) == []
    assert asyncio.run(search_google_news_id("jalan rusak bandung")) == []
