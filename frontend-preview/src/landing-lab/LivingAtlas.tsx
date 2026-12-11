import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowDown, ArrowUpRight, Menu, X, Compass } from "lucide-react";
import { usePreview } from "../state";
import {
  publicItems,
  formatDate,
  demoDate,
  type Aspiration,
} from "../community/data";
import { Figures, Pulse, Photo, Evidence, End, Sources } from "./Publication";
import Journey from "./Journey";
import "./living.css";
const MapView = lazy(() => import("./NationalMap"));
const Graph = lazy(() => import("./WordGraph"));
const concepts = {
  a: [
    "Atlas Nusantara",
    "Mulai dari wilayah",
    "Pilih sebuah kota untuk membuka laporan warganya.",
  ],
  b: [
    "Jurnal Warga",
    "Mulai dari kehidupan kota",
    "Baca pengalaman warga, lalu telusuri tempatnya.",
  ],
  c: [
    "Jejak Aspirasi",
    "Mulai dari satu kalimat",
    "Ikuti sebuah teks sejak disampaikan sampai tercatat.",
  ],
};
type Key = keyof typeof concepts;
const paths: Key[] = ["a", "b", "c"];
function Brand() {
  return (
    <Link className="ll-brand" to="/">
      <img src="/lens.svg" alt="" width="32" height="32" />
      AspirasiLens
    </Link>
  );
}
function Header({ kind }: { kind: Key }) {
  const [open, toggle] = useState(false),
    [active, setActive] = useState("start");
  useEffect(() => {
    const sections = Array.from(
      document.querySelectorAll("#start,#pulse,#journey,#trust"),
    );
    let frame = 0;
    function update() {
      frame = 0;
      const header = document.querySelector(".ll-head");
      const line = (header?.getBoundingClientRect().height ?? 64) + 24;
      const previous = sections.filter(
        (el) => el.getBoundingClientRect().top <= line,
      );
      setActive(previous.at(-1)?.id ?? "start");
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);
  return (
    <header
      onKeyDown={(e) => {
        if (open && e.key === "Escape") {
          toggle(false);
          e.currentTarget.querySelector("button")?.focus();
        }
      }}
      className={"ll-head head-" + kind}
    >
      <Brand />
      <button
        className="ll-menu"
        aria-label="Menu navigasi"
        aria-expanded={open}
        onClick={() => toggle(!open)}
      >
        {open ? <X /> : <Menu />}
      </button>
      <nav className={open ? "opened" : ""} aria-label={kind === "a" ? "Navigasi publik" : "Navigasi konsep"}>
        {[
          ["start", "Beranda"],
          ["pulse", "Jelajahi"],
          ["journey", "Cara kerja"],
          ["trust", "Transparansi"],
        ].map(([id, title]) => (
          <a
            key={id}
            href={"#" + id}
            aria-current={active === id ? "location" : undefined}
            onClick={() => toggle(false)}
          >
            {title}
          </a>
        ))}
        <Link to="/terhubung/dashboard">
          {kind === "a" ? "Dasbor terhubung" : "Dashboard"} ↗
        </Link>
        <Link to="/terhubung/akun">Masuk ↗</Link>
      </nav>
      {kind === "a" ? (
        <Link className="ll-cta ll-head-submit" to="/terhubung/baru" aria-label="Kirim aspirasi">
          <span>Kirim<span className="ll-submit-object"> aspirasi</span></span>
        </Link>
      ) : (
        <Link className="ll-all" to="/review/atlas">
          Tiga konsep ↗
        </Link>
      )}
    </header>
  );
}
function Hub() {
  return (
    <main className="ll ll-hub">
      <Brand />
      <div className="ll-hub-title">
        <div className="ll-kicker">Review desain · Desember 2026</div>
        <h1>
          Tiga cara membaca <em>suara warga.</em>
        </h1>
        <p>
          Pilih titik awal. Ketiganya menggunakan koleksi aspirasi simulasi yang
          sama.
        </p>
      </div>
      <div className="ll-proof">
        {paths.map((k) => (
          <Link to={"/review/atlas/" + k} key={k}>
            <img
              loading="lazy"
              src={"/living-atlas/cover-" + k + ".webp"}
              alt={"Tampilan konsep " + concepts[k][0]}
              width="600"
              height="375"
            />
            <small>
              {k === "a"
                ? "Pilihan pemilik · Edisi lengkap"
                : "Konsep " + k.toUpperCase() + " · " + concepts[k][1]}
            </small>
            <h2>{concepts[k][0]} ↗</h2>
            <p>{concepts[k][2]}</p>
          </Link>
        ))}
      </div>
      <div className="ll-review-links">
        {import.meta.env.DEV && (
          <a href="/review/living-atlas/index.html">
            Bandingkan tangkapan layar &amp; wireframe ↗
          </a>
        )}
        <Link to="/">Lihat beranda saat ini ↗</Link>
      </div>
    </main>
  );
}
function DeferredGraph({
  rows,
  list = false,
}: {
  rows: Aspiration[];
  list?: boolean;
}) {
  const container = useRef<HTMLDivElement>(null),
    [visible, setVisible] = useState(false);
  useEffect(() => {
    const node = container.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "450px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return (
    <div id="graph" ref={container} style={{ minHeight: 320 }}>
      {visible && (
        <Suspense fallback={<p role="status">Memuat hubungan kata…</p>}>
          <Graph rows={rows} list={list} />
        </Suspense>
      )}
    </div>
  );
}
function Edition({ kind }: { kind: Key }) {
  const { items } = usePreview(),
    rows = useMemo(() => publicItems(items), [items]);
  const [city, pick] = useState(""),
    [story, selectStory] = useState(0),
    [mapOpen, openMap] = useState(kind === "a");
  const choices = useMemo(
    () =>
      rows
        .filter(
          (r, i, a) => a.findIndex((n) => n.category === r.category) === i,
        )
        .slice(0, 3),
    [rows],
  );
  const lead = choices[story];
  useEffect(() => {
    document.title = concepts[kind][0] + (kind === "a" ? " · AspirasiLens" : " · Review AspirasiLens");
    if (!window.location.hash) window.scrollTo(0, 0);
  }, [kind]);
  const map = (
    <Suspense fallback={<p role="status">Memuat atlas…</p>}>
      <MapView rows={rows} city={city} pick={pick} hero={kind === "a"} />
    </Suspense>
  );
  const graph = <DeferredGraph rows={rows} list={kind === "a"} />;
  const openRegion = () => {
    pick(lead?.region ?? "");
    openMap(true);
    requestAnimationFrame(() =>
      document.getElementById("map-chapter")?.scrollIntoView(),
    );
  };
  const mapsub = (
    <section className="ll-map-chapter" id="map-chapter">
      <div>
        <div className="ll-kicker">Geografi laporan</div>
        <h2>
          Di mana suara itu <em>tercatat?</em>
        </h2>
        <button
          className="ll-cta"
          aria-expanded={mapOpen}
          onClick={() => openMap(!mapOpen)}
        >
          {mapOpen ? "Tutup atlas" : "Buka atlas wilayah"} <Compass size={16} />
        </button>
      </div>
      {mapOpen && map}
    </section>
  );
  const pulse = (
    <Pulse
      rows={rows}
      city={city}
      pick={pick}
      photo={kind !== "c"}
      archive={kind === "a"}
    />
  );
  return (
    <div className={"ll ll-" + kind}>
      <a className="ll-skip" href="#start">
        Lewati navigasi
      </a>
      {kind !== "b" && <Header kind={kind} />}
      <main id="start">
        {kind === "a" ? (
          <>
            <div className="ll-map-hero">
              <div className="ll-opening">
                <div>
                  <div className="ll-kicker">
                    <span className="ll-dash" />
                    Atlas partisipasi Indonesia · Simulasi
                  </div>
                  <h1>
                    Suara warga
                    <br />
                    <em>dalam satu peta.</em>
                  </h1>
                </div>
                <div className="ll-intro">
                  <p>
                    Telusuri kebutuhan warga, dari satu laporan di sebuah kota
                    hingga pola yang muncul di berbagai wilayah.
                  </p>
                  <Link className="ll-cta" to="/terhubung/baru">
                    Sampaikan aspirasi <ArrowUpRight size={16} />
                  </Link>{" "}
                  <a href="#atlas">
                    Jelajahi atlas <ArrowDown size={14} />
                  </a>
                </div>
              </div>
              {map}
            </div>
            <Figures rows={rows} />
            {pulse}
            {graph}
            <Journey rows={rows} />
            <Evidence featured />
            <Sources rows={rows} />
          </>
        ) : kind === "b" ? (
          <>
            <div className="ll-mast">
              <div className="ll-kicker">
                Publikasi AspirasiLens · Edisi simulasi
              </div>
              <h1>
                Jurnal <em>Warga</em>
              </h1>
              <div className="ll-mast-date">
                Arsip publik
                <br />
                {formatDate(demoDate)}
              </div>
            </div>
            <Header kind={kind} />
            <div className="ll-human">
              <Photo />
              <div className="ll-human-lead">
                <small>Suara pilihan · {lead?.region ?? "Arsip kosong"}</small>
                <h2>{lead?.title ?? "Belum ada aspirasi"}</h2>
                <blockquote>{lead && "“" + lead.body + "”"}</blockquote>
                <p>
                  {lead?.category} · {lead?.status}
                </p>
                {lead && (
                  <button className="ll-cta" onClick={openRegion}>
                    Jelajahi {lead.region} <ArrowUpRight size={17} />
                  </button>
                )}
                <div className="ll-story-index">
                  {choices.map((r, i) => (
                    <button
                      key={r.id}
                      aria-pressed={story === i}
                      onClick={() => selectStory(i)}
                    >
                      <small>{r.region}</small>
                      {r.title}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            {mapsub}
            {pulse}
            <Evidence />
            <Figures rows={rows} />
            {graph}
            <Journey rows={rows} />
          </>
        ) : (
          <>
            <div className="ll-essay">
              <aside className="ll-contents">
                <div className="ll-kicker">Esai interaktif</div>
                <h1>
                  Jejak
                  <br />
                  <em>aspirasi.</em>
                </h1>
                <p>Dari kalimat warga ke informasi yang dapat ditelusuri.</p>
                <nav>
                  {[
                    ["journey", "Naskah"],
                    ["graph", "Hubungan kata"],
                    ["map-chapter", "Wilayah"],
                    ["evidence", "Bukti"],
                  ].map(([id, l], i) => (
                    <a key={id} href={"#" + id}>
                      <small>0{i + 1}</small>
                      {l}
                    </a>
                  ))}
                </nav>
                <small>Arsip simulasi · {formatDate(demoDate)}</small>
              </aside>
              <Journey rows={rows} />
            </div>
            {graph}
            {mapsub}
            <Evidence />
            {pulse}
            <Figures rows={rows} />
          </>
        )}
      </main>
      <End edition={kind === "a"} />
      {kind !== "a" && (
        <div className="ll-review-links">
          <Link to="/review/atlas">Bandingkan desain</Link>
          {paths
            .filter((k) => k !== kind)
            .map((k) => (
              <Link key={k} to={"/review/atlas/" + k}>
                {concepts[k][0]} ↗
              </Link>
            ))}
        </div>
      )}
    </div>
  );
}
export default function LivingAtlas({ home = false }: { home?: boolean }) {
  const { concept } = useParams();
  if (home) return <Edition kind="a" />;
  return concept && paths.includes(concept as Key) ? (
    <Edition key={concept} kind={concept as Key} />
  ) : (
    <Hub />
  );
}
