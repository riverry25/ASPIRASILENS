# AspirasiLens AI FactCheck Service — Production Container (Render Free, 512 MB RAM)
FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    FACTCHECK_ALLOW_AUTOTRAIN=false \
    PORT=8000

WORKDIR /app

# Create non-root user for production security
RUN useradd --create-home --shell /bin/bash appuser

COPY requirements-prod.txt ./
RUN pip install --no-cache-dir -r requirements-prod.txt

# Copy application code and pre-trained SHA-256 verified model artifacts
COPY app ./app
COPY models ./models

RUN chown -R appuser:appuser /app
USER appuser

EXPOSE 8000

# Single worker avoids duplicating ~150 MB Python/scikit-learn RSS in Render Free 512 MB RAM.
# --proxy-headers preserves client IP behind Render/Vercel proxies for rate limiting.
CMD ["sh", "-c", "exec uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000} --workers 1 --proxy-headers --forwarded-allow-ips='*' --timeout-keep-alive 30"]
