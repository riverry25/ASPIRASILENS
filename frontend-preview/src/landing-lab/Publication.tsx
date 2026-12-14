import type { AtlasRecord } from "./LivingAtlas";
import type { Article } from "../connected/api";
import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, ArrowLeft, MessageCircle } from "lucide-react";
import { articles, factCases, programs } from "../research/catalog";
import {
  counts,
  demoDate,
  formatDate,
} from "../community/data";
export const photoSource =
  "https://commons.wikimedia.org/wiki/File:Jakarta_Car_Free_Day.jpg";
export function Photo({
  bus = false,
  lazy = bus,
}: {
  bus?: boolean;
  lazy?: boolean;
}) {
  return (
    <figure className={"ll-photo " + (bus ? "ll-bus" : "")}>
      <img
        width={bus ? 987 : 1580}
        height={bus ? 1480 : 1184}
        src={"/living-atlas/" + (bus ? "perwira" : "minggu") + ".webp"}
        loading={lazy ? "lazy" : "eager"}
        alt={
          bus
            ? "Bus Transjakarta di Jalan Perwira, Jakarta Pusat"
            : "Warga beraktivitas di jalan Jakarta saat hari bebas kendaraan"
        }
      />
      <figcaption>
        {bus ? "Jalan Perwira, 2021." : "Hari bebas kendaraan, Jakarta, 2010."}{" "}
        Ilustrasi kehidupan kota.{" "}
        <a
          href={
            bus
              ? "https://commons.wikimedia.org/wiki/File:Sebuah_bis_Transjakarta_yang_sedang_melalui_Jalan_Perwira,_Jakarta_Pusat.jpg"
              : photoSource
          }
        >
          {bus ? "Atmawinanda" : "Gunawan Kartapranata"}
        </a>{" "}
        ·{" "}
        <a
          href={
            "https://creativecommons.org/licenses/by-sa/" +
            (bus ? "4.0" : "3.0") +
            "/"
          }
        >
          CC BY-SA {bus ? "4.0" : "3.0"}
        </a>
      </figcaption>
    </figure>
  );
}
export function Figures({ rows, live, programCount }: { rows?: AtlasRecord[]; live?: boolean; programCount?: number }) {
  return (
    <section className="ll-figures" aria-label={live ? "Cakupan data publik" : "Cakupan data simulasi"}>
      <p>
        Isi atlas <span>{live ? "Data publik terhubung" : "Publikasi simulasi · " + formatDate(demoDate)}</span>
      </p>
      <dl>
        {[
          [rows?.length ?? "—", "aspirasi publik"],
          [rows ? new Set(rows.map((r) => r.region)).size : "—", "wilayah tercatat"],
          ...(live ? [[programCount ?? "—", "program diterbitkan"]] : [[programs.length, "program contoh"], [factCases.length, "kasus FactCheck"]]),
        ].map(([v, k]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
const stamp = new Intl.DateTimeFormat("id-ID", {
  day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta",
});

export function reportTime(value?: string) {
  if (!value || Number.isNaN(Date.parse(value))) return "Waktu belum tersedia";
  return stamp.format(new Date(value)) + " WIB";
}

export function ReportImage({ report, eager = false }: { report: AtlasRecord; eager?: boolean }) {
  if (!/\b(jalan|aspal|lubang)\b/i.test(report.title + " " + report.body)) {
    return <Photo bus={report.category === "Infrastruktur"} lazy={!eager} />;
  }
  return (
    <figure className="ll-photo">
      <img src="/living-atlas/jalan.webp" alt="Ilustrasi jalan berlubang"
        loading={eager ? "eager" : "lazy"} />
      <figcaption>Ilustrasi AI · Bukan foto dari pelapor</figcaption>
    </figure>
  );
}

export function ReportPage({ brand, report, status, retry }: {
  brand: ReactNode;
  report?: AtlasRecord;
  status?: ReactNode;
  retry?: () => void;
}) {
  useEffect(() => {
    document.title = (report?.title || "Detail laporan") + " · AspirasiLens";
    window.scrollTo(0, 0);
    document.getElementById("report-heading")?.focus({ preventScroll: true });
  }, [report]);
  return (
    <div className="ll ll-report-page">
      <header>{brand}<Link className="ll-cta" to="/aspirasi/baru">Sampaikan aspirasi <ArrowUpRight size={16} /></Link></header>
      <main>
        <Link className="ll-report-back" to="/#pulse"><ArrowLeft size={18} /> Kembali ke laporan</Link>
        {status || (!report && <h1>Laporan tidak ditemukan di arsip publik.</h1>)}
        {retry && <button onClick={retry}>Muat ulang</button>}
        {report && <article>
          <ReportImage report={report} eager />
          <section>
            <small>{report.category} · {report.region}</small>
            <h1 id="report-heading" tabIndex={-1}>{report.title}</h1>
            <p>{report.body}</p>
          </section>
          <aside>
            <h2>Detail laporan</h2>
            <dl>
              <dt>Status</dt><dd><strong>{report.status}</strong></dd>
              <dt>Waktu laporan</dt><dd>{reportTime(report.createdAt)}</dd>
              <dt>Wilayah</dt><dd>{report.region}</dd>
              <dt>Kategori</dt><dd>{report.category}</dd>
              <dt>Kode laporan</dt><dd>{report.id}</dd>
            </dl>
            <Link to={"/aspirasi?id=" + encodeURIComponent(report.id)}>Buka di Aspirasi Publik ↗</Link>
          </aside>
          <section className="ll-history">
            <h2>Riwayat laporan</h2>
            <ol>
              {[...(report.responses ?? [])].reverse().map((event, i) => (
                <li key={i}>
                  <strong>Instansi · {event.kind}</strong>
                  <time dateTime={event.date}>{reportTime(event.date)}</time>
                  <p>{event.note}</p>
                </li>
              ))}
              <li><strong>Disetujui untuk publikasi</strong></li>
              <li><strong>Sistem · Laporan masuk</strong><time dateTime={report.createdAt}>{reportTime(report.createdAt)}</time></li>
            </ol>
            {!report.responses?.length && <p>Belum ada tanggapan instansi yang dipublikasikan.</p>}
          </section>
        </article>}
      </main>
    </div>
  );
}

function ReportGrid({ rows }: { rows: AtlasRecord[] }) {
  const [limit, setLimit] = useState(9);
  useEffect(() => {
    if (window.location.hash === "#pulse") document.getElementById("pulse")?.scrollIntoView();
  }, []);
  return (
    <>
      <div className="ll-report-grid">
        {rows.slice(0, limit).map(row => (
          <article key={row.id}>
            <ReportImage report={row} />
            <small>{row.region} · {row.category}</small>
            <h3><Link to={"/laporan/" + encodeURIComponent(row.id)}>{row.title}</Link></h3>
            <time dateTime={row.createdAt}>{reportTime(row.createdAt)}</time>
            <p>{row.body}</p>
            {row.responses?.length ? (
              <blockquote>
                <strong>Instansi</strong> · {row.responses.at(-1)?.note}
              </blockquote>
            ) : null}
            <footer>
              <strong>{row.status}</strong>
              <span><MessageCircle size={15} /> {row.responses?.length || 0} tanggapan</span>
              <ArrowUpRight size={18} />
            </footer>
          </article>
        ))}
      </div>
      {limit < rows.length && (
        <button className="ll-cta" onClick={() => setLimit(limit + 9)}>Tampilkan lebih banyak</button>
      )}
    </>
  );
}

export function Pulse({
  rows,
  city,
  pick,
  photo = false,
  archive = false,
  live = false,
}: {
  rows: AtlasRecord[];
  city: string;
  pick: (s: string) => void;
  photo?: boolean;
  archive?: boolean;
  live?: boolean;
}) {
  const [cat, filter] = useState("");
  const filtered = rows.filter(
    (r) => (!city || city === r.region) && (!cat || r.category === cat),
  );
  const first = filtered[0];
  const base = live ? "/aspirasi" : "/demo/aspirasi";
  const query = new URLSearchParams();
  if (city) query.set("wilayah", city);
  if (cat) query.set("kategori", cat);
  return (
    <section id={live ? undefined : "pulse"} className="ll-pulse">
      <div className="ll-sect-head">
        <div>
          <div className="ll-kicker">Aspirasi publik{live ? "" : " · simulasi"}</div>
          <h2>
            Suara dari <em>{city || "daerah"}.</em>
          </h2>
        </div>
        <div className="ll-filters">
          <label>
            Wilayah
            <select
              aria-label="Wilayah"
              value={city}
              onChange={(e) => pick(e.target.value)}
            >
              <option value="">Semua wilayah</option>
              {counts(rows, "region").map((x) => (
                <option key={x.name}>{x.name}</option>
              ))}
            </select>
          </label>
          <label>
            Kategori
            <select
              aria-label="Kategori"
              value={cat}
              onChange={(e) => filter(e.target.value)}
            >
              <option value="">Semua kategori</option>
              {counts(rows, "category").map((x) => (
                <option key={x.name}>{x.name}</option>
              ))}
            </select>
          </label>
          <button
            onClick={() => {
              pick("");
              filter("");
            }}
          >
            Reset
          </button>
        </div>
      </div>
      <p className="ll-count" aria-live="polite">
        {filtered.length} dari {rows.length} laporan pada {live ? "arsip publik" : "arsip simulasi"}
      </p>
      {live && first ? <ReportGrid key={JSON.stringify([city, cat])} rows={filtered} /> : first ? (
        <div className={"ll-stories " + (photo ? "with-photo" : "")}>
          {photo && <Photo bus />}
          <article>
            <small>
              {first.region} · {first.category}
            </small>
            <h3>
              <Link to={base + "?id=" + first.id}>{first.title}</Link>
            </h3>
            <blockquote>“{first.body}”</blockquote>
            <p>
              {first.status} · {formatDate(first.date)}
            </p>
            <Link to={base + "?id=" + first.id}>
              Baca rekaman <ArrowUpRight size={15} />
            </Link>
          </article>
          <ul>
            {filtered
              .filter((r) => r.title !== first.title)
              .slice(0, 3)
              .map((r) => (
                <li key={r.id}>
                  <small>
                    {r.region} · {r.category}
                  </small>
                  <Link to={base + "?id=" + r.id}>{r.title} ↗</Link>
                </li>
              ))}
          </ul>
        </div>
      ) : (
        <p role="status">
          Belum ada laporan yang cocok. Gunakan Reset untuk membuka seluruh
          arsip.
        </p>
      )}
      {archive && filtered.length > 0 && (
        <div className="ll-archive-link">
          <Link to={{ pathname: base, search: query.toString() }}>
            Buka daftar lengkap · {filtered.length} laporan{" "}
            <ArrowUpRight size={16} />
          </Link>
        </div>
      )}
    </section>
  );
}
export function Evidence({ featured = false }: { featured?: boolean }) {
  const [caseId, setCaseId] = useState(factCases[0].id);
  const p = programs[0],
    f = factCases.find((item) => item.id === caseId) ?? factCases[0],
    a = articles[0];
  const journal = (
    <article className="ll-journal">
      <small>Jurnal publik · {a.minutes} menit</small>
      {featured && <Photo lazy />}
      <h3>{a.title}</h3>
      <p>{a.summary}</p>
      {featured && (
        <small>
          {a.date} · {a.reference}
        </small>
      )}
      <Link to={"/demo/informasi?id=" + a.id}>Baca jurnal ↗</Link>
    </article>
  );
  return (
    <section id="evidence" className="ll-evidence">
      <div className="ll-kicker">Bacaan dan sumber · katalog simulasi</div>
      <h2>
        Membaca <em>bukti.</em>
      </h2>
      <div
        className={
          "ll-evidence-grid" + (featured ? " ll-evidence-feature" : "")
        }
      >
        {featured && journal}
        <article className="ll-verification">
          <small>Pemeriksaan klaim</small>
          {featured && (
            <label className="ll-case-select">
              Pilih kasus
              <select
                value={caseId}
                aria-label="Pilih kasus"
                onChange={(event) => setCaseId(event.target.value)}
              >
                {factCases.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.title}
                  </option>
                ))}
              </select>
            </label>
          )}
          <blockquote>“{f.claim}”</blockquote>
          <details key={f.id}>
            <summary>{f.verdict} · lihat kutipan</summary>
            {(featured ? f.evidence : f.evidence.slice(0, 1)).map((item) => (
              <div className="ll-citation" key={item.source}>
                <p>“{item.quote}”</p>
                <small>
                  {item.source} · {item.date} · {item.scope}
                </small>
              </div>
            ))}
            <p>{f.reason}</p>
          </details>
          <Link to={"/demo/factcheck?contoh=" + f.id}>Periksa kasus ↗</Link>
        </article>
        <article className="ll-register">
          <small>Register program</small>
          <h3>{p.title}</h3>
          {featured && <p>{p.description}</p>}
          <strong>
            {p.realized}
            <i>
              {" "}
              / {p.target} {p.unit}
            </i>
          </strong>
          <progress
            aria-label={"Capaian " + p.title}
            max={p.target}
            value={p.realized}
          />
          <p>
            {p.period} · tersisa {p.target - p.realized} {p.unit}
          </p>
          {featured && (
            <p className="ll-register-note">
              {p.region} · {p.followUp}
            </p>
          )}
          <Link to={"/demo/program?id=" + p.id}>Buka indikator ↗</Link>
        </article>
        {!featured && journal}
      </div>
    </section>
  );
}
export function Sources({ rows, live }: { rows?: AtlasRecord[]; live?: boolean }) {
  const dates = (rows ?? []).map((r) => r.date).sort();
  return (
    <section
      id="trust"
      className="ll-sources"
      aria-labelledby="ll-source-title"
    >
      <div>
        <div className="ll-kicker">Sumber dan metode</div>
        <h2 id="ll-source-title">
          Apa yang tercatat <em>di atlas?</em>
        </h2>
        <p>
          Setiap titik merangkum laporan di satu kota. Banyaknya kiriman
          bergantung pada siapa yang berpartisipasi. Wilayah dengan sedikit
          laporan tetap bisa memiliki kebutuhan besar.
        </p>
        <Link to="/transparansi">
          Baca metodologi ruang terhubung ↗
        </Link>
      </div>
      <dl>
        <div>
          <dt>Arsip yang dibaca</dt>
          <dd>
            {rows ? rows.length + (live ? " laporan disetujui untuk publikasi." : " laporan simulasi berstatus publik.") : "Jumlah laporan belum tersedia."}{" "}
            {dates.length > 0 && (
              <>
                Tanggal laporan {formatDate(dates[0])} hingga{" "}
                {formatDate(dates[dates.length - 1])}.
              </>
            )}
          </dd>
        </div>
        <div>
          <dt>Lokasi di peta</dt>
          <dd>
            Kolom ditempatkan di pusat kota. Tingginya menunjukkan jumlah
            laporan. Alamat pelapor tidak ditampilkan.
          </dd>
        </div>
        <div>
          <dt>Siapa yang meninjau?</dt>
          <dd>
            AspirasiLens dikelola secara independen. Kiriman warga masuk ke
            peninjauan moderator sebelum dapat dibaca publik.
          </dd>
        </div>
      </dl>
    </section>
  );
}
export function End({ edition = false, live = false }: { edition?: boolean; live?: boolean }) {
  return (
    <footer id={edition ? "faq" : "trust"} className="ll-end">
      <div>
        {edition ? (
          <div className="ll-footer-brand">
            <img src="/lens.svg" width="32" height="32" alt="" />
            AspirasiLens
          </div>
        ) : (
          <div className="ll-kicker">Tentang AspirasiLens</div>
        )}
        <h2>
          Perubahan dimulai dari <em>suara Anda.</em>
        </h2>
        <p>
          Platform partisipasi independen. Dari suara masyarakat menjadi
          informasi, bukti, dan perbaikan.
        </p>
        <Link className="ll-cta" to="/aspirasi/baru">
          Sampaikan aspirasi ↗
        </Link>
      </div>
      <div>
        <details>
          <summary>Apakah ini kanal resmi pemerintah?</summary>
          <p>
            AspirasiLens adalah platform independen. Partisipasi instansi
            bergantung pada penugasan yang sah.
          </p>
        </details>
        <details>
          <summary>Data apa yang saya lihat?</summary>
          <p>
            {live ? "Atlas menampilkan laporan yang telah disetujui untuk publikasi oleh moderator."
              : "Preview membaca rekaman publik simulasi. Publikasi nyata memerlukan tinjauan moderator."}
          </p>
        </details>
        <details>
          <summary>Bagaimana analisisnya bekerja?</summary>
          <p>
            Demonstrasi memakai aturan kata kunci dan kemunculan bersama. Input
            percobaan hanya berada di memori halaman.
          </p>
        </details>
        <nav>
          <Link to="/transparansi">Transparansi</Link>
          <Link to="/kebutuhan">Analisis terhubung</Link>
          {live ? <Link to="/dashboard">Dashboard</Link> : <>
            <Link to="/demo/dashboard">Dashboard demo</Link>
            <Link to="/demo/panduan">Panduan demo</Link>
          </>}
        </nav>
      </div>
    </footer>
  );
}

export function PublishedEvidence({ articles, programs, error }: {
  articles?: Article[]; programs?: Article[]; error: string;
}) {
  const article = articles?.[0];
  const program = programs?.[0];
  return (
    <section id="evidence" className="ll-evidence">
      <div className="ll-kicker">Informasi publik</div>
      <h2>Membaca <em>bukti.</em></h2>
      {error && <p role="alert">{error}</p>}
      <div className="ll-evidence-grid ll-evidence-feature">
        <article className="ll-journal">
          <Photo lazy />
          <h3>{article?.title ?? "Jurnal publik"}</h3>
          {article ? <p>{article.body.slice(0, 220)}</p> : articles && <p>Belum ada artikel terbit.</p>}
          {!articles && !error && <p role="status">Memuat artikel…</p>}
          <Link to={article ? "/informasi?id=" + article.id : "/informasi"}>Buka informasi publik ↗</Link>
        </article>
        <article className="ll-verification">
          <h3>Pemeriksaan klaim</h3>
          <Link to="/factcheck">Lihat simulasi FactCheck · Demo ↗</Link>
        </article>
        <article className="ll-register">
          <h3>{program?.title ?? "Register program"}</h3>
          {program?.target != null && program.realized != null && <p>{program.realized} / {program.target} {program.unit} · {program.period}. Dilaporkan administrator.</p>}
          {!program && programs && <p>Belum ada program terbit.</p>}
          {!programs && !error && <p role="status">Memuat program…</p>}
          <Link to={program ? "/program?id=" + program.id : "/program"}>Buka program ↗</Link>
        </article>
      </div>
    </section>
  );
}
