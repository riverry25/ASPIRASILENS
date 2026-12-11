import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, CornerDownLeft } from "lucide-react";
import { suggestedCategory, type Aspiration } from "../community/data";
const stages = ["Sampaikan", "Lindungi", "Pahami", "Analisis", "Tindak lanjut"];
const titles = [
  "Apa yang warga lihat?",
  "Bagian mana yang perlu dilindungi?",
  "Kata apa yang membawa makna?",
  "Ke mana topik ini mengarah?",
  "Bagaimana catatan ditelusuri?",
];
const rules = [
  "Baca atau sunting contoh di bawah.",
  "Pola email dan telepon disamarkan secara lokal. Pemeriksaan manusia tetap diperlukan.",
  "Kata yang cukup panjang ditandai sebagai bahan penelusuran.",
  "Kategori kandidat dihitung dengan aturan kata kunci aplikasi.",
  "Jejak di bawah berasal dari rekaman simulasi pilihan.",
];
export default function Journey({ rows }: { rows: Aspiration[] }) {
  const options = rows
    .filter((r, i, a) => a.findIndex((n) => n.category === r.category) === i)
    .slice(0, 5);
  const [id, choose] = useState(options[0]?.id ?? ""),
    [draft, edit] = useState(""),
    [step, advance] = useState(0);
  const record = options.find((r) => r.id === id) ?? options[0];
  const [editing, setEditing] = useState(false);
  const content = editing ? draft : (record?.body ?? "");
  const redacted = content
    .replace(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi, "[email disamarkan]")
    .replace(/(?:\+62|08)[\d ()-]{7,}\d/g, "[telepon disamarkan]");
  const tokens = [
    ...new Set(
      redacted
        .replace(/\[(email|telepon) disamarkan\]/g, " ")
        .toLowerCase()
        .match(/\p{L}{4,}/gu) ?? [],
    ),
  ].slice(0, 8);
  const [scroll, setScroll] = useState(false);
  const rail = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!scroll || !rail.current) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries)
          if (e.isIntersecting)
            advance(Number((e.target as HTMLElement).dataset.step));
      },
      { rootMargin: "-15% 0px -45% 0px" },
    );
    rail.current.querySelectorAll("[data-step]").forEach((n) => io.observe(n));
    return () => io.disconnect();
  }, [scroll]);
  return (
    <section id="journey" className="ll-journey">
      <div className="ll-journey-content">
        <div className="ll-kicker">Demonstrasi bahasa · berbasis aturan</div>
        <h2>
          Perjalanan satu <em>aspirasi.</em>
        </h2>
        <div className="ll-journey-tabs" aria-label="Pilih tahap">
          {stages.map((s, i) => (
            <button
              key={s}
              aria-pressed={step === i}
              onClick={() => advance(i)}
            >
              <small>0{i + 1}</small>
              {s}
            </button>
          ))}
        </div>
        <div className="ll-manuscript" aria-live="polite">
          <div className="ll-kicker">Tahap 0{step + 1} / 05</div>
          <h3>{titles[step]}</h3>
          {step === 0 ? (
            editing ? (
              <textarea
                aria-label="Teks simulasi"
                maxLength={750}
                value={draft}
                onChange={(e) => edit(e.target.value)}
              />
            ) : (
              <blockquote>“{content}”</blockquote>
            )
          ) : step === 1 ? (
            <blockquote>{redacted || "Teks masih kosong."}</blockquote>
          ) : step === 2 ? (
            <div className="ll-tokens">
              {tokens.length
                ? tokens.map((t) => <mark key={t}>{t}</mark>)
                : "Belum ada kata yang dapat ditandai."}
            </div>
          ) : step === 3 ? (
            <dl>
              <dt>Kategori kandidat</dt>
              <dd>
                {content.trim()
                  ? suggestedCategory(redacted)
                  : "Belum ada teks"}
              </dd>
              <dt>Wilayah rekaman contoh</dt>
              <dd>{record?.region ?? "Belum tersedia"}</dd>
            </dl>
          ) : (
            <ol>
              {record?.history.map((e, i) => (
                <li key={i}>
                  {e.title} <small>{e.date}</small>
                </li>
              ))}
            </ol>
          )}
          <p>{rules[step]}</p>
          {step === 4 && (
            <a className="ll-method-link" href="#evidence">
              Lihat cara klaim diperiksa dengan sumber ↗
            </a>
          )}
          {step === 0 && (
            <button
              className="ll-textbtn"
              onClick={() => {
                edit(editing ? "" : content);
                setEditing(!editing);
              }}
            >
              {editing ? "Pulihkan kutipan" : "Sunting contoh"}{" "}
              <CornerDownLeft size={15} />
            </button>
          )}
        </div>
        <div className="ll-journey-controls">
          <label>
            Rekaman contoh
            <select
              value={id}
              onChange={(e) => {
                choose(e.target.value);
                setEditing(false);
                advance(0);
              }}
            >
              {options.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.region} · {r.category}
                </option>
              ))}
            </select>
          </label>
          <button
            disabled={!step}
            aria-label="Tahap sebelumnya"
            onClick={() => advance(step - 1)}
          >
            <ArrowLeft />
          </button>
          <button
            disabled={step === 4}
            aria-label="Tahap berikutnya"
            onClick={() => advance(step + 1)}
          >
            <ArrowRight />
          </button>
        </div>
        <label className="ll-scroll-choice">
          <input
            type="checkbox"
            checked={scroll}
            onChange={(e) => setScroll(e.target.checked)}
          />{" "}
          Ikuti tahap saat menggulir
        </label>
      </div>
      {scroll && (
        <div ref={rail} className="ll-scroll-steps">
          {stages.map((s, i) => (
            <article data-step={i} key={s}>
              <small>0{i + 1}</small>
              <h3>{s}</h3>
              <p>{rules[i]}</p>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
