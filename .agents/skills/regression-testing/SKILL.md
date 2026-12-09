---
name: regression-testing
description: "Memverifikasi perubahan fitur dengan tes terisolasi dan bukti yang dapat ditelusuri."
---

# regression-testing

Baca TESTING.md dan PROJECT_STATUS.md. Konfirmasi izin dan test harness; pastikan path DB bukan live, network mocked, fixture sintetis. Petakan diff ke requirement dan regression cases; uji positive/negative/edge, security, UI dan ML jika relevan. Catat command/exit code/pass/fail/skip, bukti dan environment. Jangan ubah tes untuk menyembunyikan kegagalan. Review diff, klasifikasikan blocker, update status hanya berdasarkan bukti; jangan deploy.

## Output
Laporkan tindakan, bukti, hasil tes atau NOT RUN, risiko, blocker, dan rekomendasi berikutnya. Patuhi AGENTS.md dan berhenti pada approval gate.
