from __future__ import annotations

import re
from typing import Any

import httpx
from pydantic import BaseModel

STOPWORDS_ID = frozenset(
    {
        "yang", "dan", "untuk", "dengan", "dari", "pada", "atau", "ini", "itu",
        "adalah", "dalam", "oleh", "akan", "sudah", "telah", "bahwa", "di", "ke",
        "sebagai", "agar", "juga", "bisa", "dapat", "para", "saat", "tahun", "bulan",
    }
)


class EvidenceItem(BaseModel):
    source_kind: str
    source_ref_id: str | None = None
    title: str
    publisher: str
    url: str | None = None
    published_at: str | None = None
    excerpt: str
    relation: str = "Tidak memadai"
    relevance_score: float = 0.0
    scope_note: str = ""
    external_rating: str | None = None


def _meaningful_tokens(text: str) -> set[str]:
    words = re.findall(r"[a-z0-9]+", (text or "").lower())
    return {w for w in words if len(w) >= 3 and w not in STOPWORDS_ID}


def _lexical_overlap(query: str, candidate: str) -> float:
    q_toks = _meaningful_tokens(query)
    c_toks = _meaningful_tokens(candidate)
    if not q_toks or not c_toks:
        return 0.0
    inter = q_toks & c_toks
    return round(min(1.0, len(inter) / max(1, min(len(q_toks), 8))), 4)


def _internal_route_for_kind(source_kind: str) -> str:
    if source_kind == "program":
        return "/program"
    if source_kind == "artikel":
        return "/informasi"
    return "/aspirasi"


class SupabaseCorpusClient:
    """Membaca korpus publik terotorisasi dan menyimpan riwayat FactCheck ke Supabase via RPC."""

    def __init__(self, url: str | None, publishable_key: str | None):
        self.url = (url or "").strip().rstrip("/")
        self.key = (publishable_key or "").strip()

    @property
    def configured(self) -> bool:
        return bool(self.url.startswith("https://") and self.key.startswith("sb_publishable_"))

    def _headers(self, auth_header: str | None = None) -> dict[str, str]:
        headers = {
            "apikey": self.key,
            "Content-Type": "application/json",
        }
        if auth_header and auth_header.lower().startswith("bearer "):
            headers["Authorization"] = auth_header
        return headers

    async def search_internal_corpus(
        self,
        query: str,
        limit: int = 6,
        auth_header: str | None = None,
    ) -> tuple[list[EvidenceItem], str | None]:
        if not self.configured:
            return [], "Konfigurasi Supabase pada backend belum diisi."

        async with httpx.AsyncClient(timeout=8.0) as client:
            resp = await client.post(
                f"{self.url}/rest/v1/rpc/al_factcheck_search_corpus",
                headers=self._headers(auth_header),
                json={"p_query": query, "p_limit": limit},
            )

            if resp.status_code == 200:
                rows = resp.json() or []
                items: list[EvidenceItem] = []
                for row in rows:
                    raw_rank = float(row.get("rank") or 0.0)
                    overlap = _lexical_overlap(query, f"{row.get('title', '')} {row.get('excerpt', '')}")
                    score = round(min(1.0, max(overlap, raw_rank * 2.0)), 4)
                    items.append(
                        EvidenceItem(
                            source_kind=row.get("source_kind", "artikel"),
                            source_ref_id=row.get("source_ref_id"),
                            title=row.get("title", "Dokumen Internal"),
                            publisher=row.get("publisher", "AspirasiLens"),
                            url=_internal_route_for_kind(row.get("source_kind", "artikel")),
                            published_at=row.get("published_at"),
                            excerpt=row.get("excerpt", ""),
                            relevance_score=score,
                            scope_note=row.get("scope_note", ""),
                        )
                    )
                return items, None

            # Fallback baca-saja ke RPC 001_integrasi.sql bila 002_factcheck.sql belum diterapkan
            if resp.status_code == 404:
                return await self._fallback_search_v1(client, query, limit, auth_header)

            return [], f"Pencarian korpus internal gagal (HTTP {resp.status_code})."

    async def _fallback_search_v1(
        self,
        client: httpx.AsyncClient,
        query: str,
        limit: int,
        auth_header: str | None,
    ) -> tuple[list[EvidenceItem], str | None]:
        headers = self._headers(auth_header)
        candidates: list[EvidenceItem] = []

        for kind, publisher, scope in (
            ("program", "Register Program AspirasiLens", "Indikator program pemerintah terpublikasi."),
            ("artikel", "Jurnal Informasi Publik AspirasiLens", "Artikel informasi publik terpublikasi."),
        ):
            r = await client.post(
                f"{self.url}/rest/v1/rpc/al_content",
                headers=headers,
                json={"p_kind": kind, "p_page": 0},
            )
            if r.status_code == 200:
                for row in r.json() or []:
                    body = str(row.get("body") or "").strip()
                    if kind == "program" and row.get("target") is not None:
                        excerpt = (
                            f"{body} (Target: {row.get('target')} {row.get('unit') or ''}, "
                            f"Realisasi: {row.get('realized')} {row.get('unit') or ''}, "
                            f"Periode: {row.get('period') or '-'})"
                        )[:600]
                    else:
                        excerpt = body[:600]
                    score = _lexical_overlap(query, f"{row.get('title', '')} {excerpt}")
                    if score >= 0.14:
                        candidates.append(
                            EvidenceItem(
                                source_kind=kind,
                                source_ref_id=row.get("id"),
                                title=row.get("title", "Dokumen"),
                                publisher=publisher,
                                url=_internal_route_for_kind(kind),
                                published_at=row.get("updated_at"),
                                excerpt=excerpt,
                                relevance_score=score,
                                scope_note=scope,
                            )
                        )

        r_pub = await client.post(
            f"{self.url}/rest/v1/rpc/al_list",
            headers=headers,
            json={"p_scope": "publik", "p_page": 0},
        )
        if r_pub.status_code == 200:
            for row in r_pub.json() or []:
                history = row.get("history") or []
                latest_reply = f" — Tanggapan ({history[-1].get('kind')}): {history[-1].get('note')}" if history else ""
                excerpt = f"{row.get('body', '')}{latest_reply}"[:600]
                score = _lexical_overlap(query, f"{row.get('title', '')} {excerpt} {row.get('region', '')}")
                if score >= 0.16:
                    candidates.append(
                        EvidenceItem(
                            source_kind="aspirasi_publik",
                            source_ref_id=row.get("id"),
                            title=row.get("title", "Aspirasi Publik"),
                            publisher=f"Aspirasi Publik Wilayah {row.get('region', '-')}",
                            url="/aspirasi",
                            published_at=row.get("created_at"),
                            excerpt=excerpt,
                            relevance_score=score,
                            scope_note=f"Aspirasi lolos moderasi (tahap: {row.get('stage', '-')}).",
                        )
                    )

        candidates.sort(key=lambda item: item.relevance_score, reverse=True)
        return candidates[:limit], "Menggunakan mode baca v1 (terapkan 002_factcheck.sql untuk indeks FTS & riwayat persisten)."

    async def save_run(
        self,
        payload: dict[str, Any],
        auth_header: str | None = None,
    ) -> tuple[bool, str | None]:
        if not self.configured:
            return False, "Supabase belum dikonfigurasi pada backend."

        async with httpx.AsyncClient(timeout=8.0) as client:
            resp = await client.post(
                f"{self.url}/rest/v1/rpc/al_factcheck_save",
                headers=self._headers(auth_header),
                json=payload,
            )
            if resp.status_code in (200, 201):
                return True, None
            if resp.status_code == 404:
                return False, "Riwayat belum tersimpan karena skrip 002_factcheck.sql belum diterapkan di Supabase."
            return False, f"Gagal menyimpan riwayat pemeriksaan (HTTP {resp.status_code})."


async def search_google_factcheck(query: str, api_key: str | None, limit: int = 4) -> list[EvidenceItem]:
    """Cari rujukan cek fakta eksternal resmi (Mafinda / CekFakta / TurnBackHoax / media terverifikasi)."""
    if not api_key or not api_key.strip():
        return []

    short_query = " ".join(query.split()[:18])
    params = {
        "query": short_query,
        "languageCode": "id",
        "pageSize": min(max(limit, 1), 6),
        "key": api_key.strip(),
    }
    try:
        async with httpx.AsyncClient(timeout=8.0) as client:
            resp = await client.get("https://factchecktools.googleapis.com/v1alpha1/claims:search", params=params)
        if resp.status_code != 200:
            return []
        data = resp.json()
    except Exception:
        return []

    results: list[EvidenceItem] = []
    for claim in data.get("claims") or []:
        claim_text = str(claim.get("text") or "").strip()
        for rev in (claim.get("claimReview") or [])[:1]:
            pub = (rev.get("publisher") or {}).get("name") or "Pemeriksa Fakta Eksternal"
            title = str(rev.get("title") or claim_text or "Laporan Cek Fakta").strip()[:260]
            rating = str(rev.get("textualRating") or "").strip()
            url = rev.get("url")
            excerpt = f"Klaim diperiksa: \"{claim_text}\". Penilaian {pub}: {rating or 'Tidak tercantum'}."
            score = max(0.45, _lexical_overlap(query, f"{claim_text} {title}"))
            results.append(
                EvidenceItem(
                    source_kind="factcheck_eksternal",
                    source_ref_id=None,
                    title=title,
                    publisher=pub,
                    url=url,
                    published_at=rev.get("reviewDate") or claim.get("claimDate"),
                    excerpt=excerpt[:600],
                    relevance_score=round(min(1.0, score), 4),
                    scope_note="Rujukan basis data Google Fact Check Tools (verifikator eksternal independen).",
                    external_rating=rating or None,
                )
            )
    return results[:limit]
