from __future__ import annotations

import re
import unicodedata

PREPROCESS_VERSION = "id-clean-v1"

NEGATION_WORDS = frozenset({"tidak", "bukan", "belum", "jangan", "kurang", "tanpa", "nihil", "batal"})

SLANG_MAP: dict[str, str] = {
    "yg": "yang",
    "gk": "tidak",
    "gak": "tidak",
    "ga": "tidak",
    "nggak": "tidak",
    "ngga": "tidak",
    "tdk": "tidak",
    "tak": "tidak",
    "blm": "belum",
    "bkn": "bukan",
    "jgn": "jangan",
    "udh": "sudah",
    "udah": "sudah",
    "sdh": "sudah",
    "dgn": "dengan",
    "dg": "dengan",
    "utk": "untuk",
    "krn": "karena",
    "tp": "tapi",
    "bgt": "sangat",
    "smua": "semua",
    "org": "orang",
    "pemerintahh": "pemerintah",
    "infox": "info",
    "virall": "viral",
}

EMAIL_RE = re.compile(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b")
NIK_RE = re.compile(r"\b\d{16}\b")
PHONE_RE = re.compile(r"(?<!\d)(?:\+62|62|0)8\d{1,3}[\s.-]?\d{3,4}[\s.-]?\d{3,5}(?!\d)")
URL_RE = re.compile(r"https?://\S+")
MULTI_SPACE_RE = re.compile(r"\s+")
CLAUSE_SPLIT_RE = re.compile(r"(?:[.!?;\n]+|,\s+(?:dan|tetapi|namun|sedangkan|melainkan|serta)\s+)", re.IGNORECASE)


def redact_pii(text: str) -> tuple[str, list[str]]:
    """Samarkan email, NIK 16 digit, dan nomor HP Indonesia sebelum pemrosesan/penyimpanan."""
    redacted = unicodedata.normalize("NFKC", text or "")
    found: list[str] = []

    if EMAIL_RE.search(redacted):
        redacted = EMAIL_RE.sub("[EMAIL_DISAMARKAN]", redacted)
        found.append("email")
    if NIK_RE.search(redacted):
        redacted = NIK_RE.sub("[NIK_DISAMARKAN]", redacted)
        found.append("nik")
    if PHONE_RE.search(redacted):
        redacted = PHONE_RE.sub("[TELEPON_DISAMARKAN]", redacted)
        found.append("phone")

    return MULTI_SPACE_RE.sub(" ", redacted).strip(), found


def normalize_id(text: str) -> str:
    """Normalisasi teks bahasa Indonesia untuk fitur klasik sambil melindungi kata negasi."""
    cleaned = unicodedata.normalize("NFKC", text or "").lower()
    cleaned = URL_RE.sub(" token_url ", cleaned)
    # Pertahankan tanda seru/tanya sebagai indikator gaya bahasa sensasional/pertanyaan
    has_exclaim = "!" in cleaned
    has_question = "?" in cleaned
    cleaned = re.sub(r"[^a-z0-9\s]", " ", cleaned)
    tokens = []
    for tok in cleaned.split():
        mapped = SLANG_MAP.get(tok, tok)
        tokens.append(mapped)
    if has_exclaim:
        tokens.append("token_seru")
    if has_question:
        tokens.append("token_tanya")
    return " ".join(tokens)


def segment_claims(text: str, max_segments: int = 6) -> list[str]:
    """Pecah teks menjadi segmen klaim/klausa pendek yang dapat dibaca dan diverifikasi."""
    cleaned = MULTI_SPACE_RE.sub(" ", (text or "").strip())
    if not cleaned:
        return []
    parts = [p.strip(" ,;:-") for p in CLAUSE_SPLIT_RE.split(cleaned)]
    segments = [p for p in parts if len(p) >= 8]
    if not segments:
        return [cleaned]
    return segments[:max_segments]


def lexicon_claim_type_predict(text: str) -> str:
    """Baseline rule-based/lexicon jujur untuk perbandingan model pada split yang sama."""
    low = (text or "").lower()
    if "?" in low or any(w in low for w in ("apakah", "benarkah", "katanya", "kabarnya", "sepertinya", "dengar-dengar", "mohon konfirmasi")):
        return "ambiguous"
    if any(w in low for w in ("menurut saya", "menurut pendapat", "saya berharap", "sebaiknya", "saran saya", "terima kasih", "saya merasa", "saya kecewa", "semoga", "patut diapresiasi", "alangkah baiknya")):
        return "opinion"
    return "factual_claim"


def lexicon_hoax_risk_predict(text: str) -> str:
    """Baseline rule-based/lexicon untuk mendeteksi pola bahasa clickbait/pesan berantai."""
    low = (text or "").lower()
    triggers = (
        "viral",
        "sebarkan",
        "viralkan",
        "bagikan sebelum dihapus",
        "orang dalam",
        "1000 persen",
        "klik link",
        "teruskan pesan",
        "wajib share",
        "geger",
        "heboh",
        "terbongkar",
        "buruan klaim",
    )
    score = sum(1 for t in triggers if t in low)
    if score >= 1 or (text.count("!") >= 2 and any(w in low for w in ("gratis", "resmi", "darurat", "awas"))):
        return "misinfo_pattern"
    return "neutral_claim"


def lexicon_complaint_predict(text: str) -> str:
    """Baseline rule-based/lexicon untuk membedakan keluhan layanan warga dari sapaan/noise YouTube."""
    low = (text or "").lower()
    complaint_terms = (
        "rusak", "berlubang", "banjir", "mampet", "tersumbat", "mati", "padam", "retak",
        "bocor", "ambruk", "sampah", "macet", "pungli", "pungutan liar", "parkir liar",
        "antrean", "antre", "belum cair", "belum diperbaiki", "mangkrak", "limbah", "keruh",
        "tolong cek", "tolong perbaiki", "mohon perhatian", "keluhan", "jalan", "pdam",
        "puskesmas", "bansos", "jembatan", "drainase", "tanggul", "lampu", "sekolah", "pupuk",
    )
    if any(t in low for t in complaint_terms):
        return "citizen_complaint"
    return "non_complaint_noise"


TOPIC_KEYWORDS: list[tuple[str, tuple[str, ...]]] = [
    ("Infrastruktur", ("jalan", "jembatan", "trotoar", "lampu", "gorong", "aspal", "tanggul", "irigasi", "lubang", "tol")),
    ("Kesehatan", ("puskesmas", "rumah sakit", "rsud", "bpjs", "obat", "bidan", "dokter", "klinik", "vaksin")),
    ("Pendidikan", ("sekolah", "sd", "smp", "guru", "kelas", "beasiswa", "seragam", "murid", "belajar")),
    ("Lingkungan", ("sampah", "banjir", "drainase", "limbah", "sungai", "polusi", "pohon", "asap", "tps")),
    ("Pelayanan Publik", ("ktp", "pdam", "listrik", "air bersih", "antrean", "loket", "pungli", "parkir", "pengaduan", "desa", "kelurahan")),
    ("Sosial & Bantuan", ("bansos", "bantuan", "sembako", "beras", "bedah rumah", "longsor", "lansia")),
    ("Ekonomi & Pangan", ("pupuk", "petani", "umkm", "pedagang", "pasar", "harga", "minyak", "panen")),
]


def infer_topic_hint(text: str) -> str | None:
    """Berikan saran kategori topik layanan publik dari teks keluhan warga."""
    low = (text or "").lower()
    best_topic: str | None = None
    best_hits = 0
    for topic, kws in TOPIC_KEYWORDS:
        hits = sum(1 for kw in kws if kw in low)
        if hits > best_hits:
            best_hits = hits
            best_topic = topic
    return best_topic if best_hits > 0 else None

