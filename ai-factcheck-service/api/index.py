from __future__ import annotations

import os
import sys
from pathlib import Path

SERVICE_ROOT = Path(__file__).resolve().parents[1]
if str(SERVICE_ROOT) not in sys.path:
    sys.path.insert(0, str(SERVICE_ROOT))

# Produksi serverless bersifat read-only: gunakan artefak terlatih & terverifikasi SHA-256 di models/
os.environ.setdefault("FACTCHECK_ALLOW_AUTOTRAIN", "false")

from app.main import app  # noqa: E402, F401
