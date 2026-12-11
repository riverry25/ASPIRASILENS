import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import type { AtlasRecord } from "./LivingAtlas";
const points = [
  [19, 29],
  [51, 17],
  [81, 30],
  [66, 54],
  [84, 82],
  [43, 81],
  [14, 69],
  [36, 50],
];
const stop = new Set(
  "yang dan pada atau dari untuk dengan di ke saat warga perlu lebih satu agar".split(
    " ",
  ),
);
export default function WordGraph({
  rows,
  list = false,
  live = false,
}: {
  rows: AtlasRecord[];
  list?: boolean;
  live?: boolean;
}) {
  const graph = useMemo(() => {
    const sets = rows.map(
      (r) =>
        new Set(
          (
            r.title
              .toLowerCase()
              .split(/\sdi\s/)[0]
              .match(/\p{L}{3,}/gu) ?? []
          ).filter((w) => !stop.has(w)),
        ),
    );
    const freq = new Map<string, number>();
    for (const bag of sets)
      for (const word of bag) freq.set(word, (freq.get(word) ?? 0) + 1);
    const ranked = [...freq.keys()].sort((a, b) => freq.get(b)! - freq.get(a)!);
    const labels: string[] = [];
    for (const word of ranked) {
      if (labels.includes(word)) continue;
      const pair = ranked.find(
        (w) =>
          w !== word &&
          !labels.includes(w) &&
          sets.some((b) => b.has(w) && b.has(word)),
      );
      if (pair) labels.push(word, pair);
      if (labels.length >= 8) break;
    }
    const nodes = labels.map((word, i) => ({
      word,
      n: freq.get(word)!,
      p: points[i],
      examples: rows.filter((_, k) => sets[k].has(word)),
    }));
    const edges = nodes.flatMap((a, i) =>
      nodes
        .slice(i + 1)
        .map((b) => ({
          a,
          b,
          count: sets.filter((bag) => bag.has(a.word) && bag.has(b.word))
            .length,
        }))
        .filter((e) => e.count),
    );
    return { nodes, edges };
  }, [rows]);
  const [selected, select] = useState("");
  const [hover, preview] = useState("");
  const active =
    graph.nodes.find((n) => n.word === (hover || selected)) ?? graph.nodes[0];
  return (
    <section aria-label="Hubungan antarkata" className="ll-network">
      <div className="ll-network-intro">
        <div className="ll-kicker">Hubungan antarkata</div>
        <h2>
          Kata yang muncul <em>bersama.</em>
        </h2>
        <p>
          {rows.length} judul publik{live ? "" : " simulasi"}. Ukuran titik mengikuti jumlah
          judul. Garis lebih tebal berarti dua kata lebih sering muncul bersama.
        </p>
        <Link to={live ? "/kebutuhan?tampilan=jejaring" : "/demo/kebutuhan?tampilan=jejaring"}>
          Jelajahi jejaring lengkap ↗
        </Link>
      </div>
      {active ? (
        <div className="ll-graph-box">
          <div className="ll-graph-plot" onPointerLeave={() => preview("")}>
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              {graph.edges.map((e) => (
                <line
                  key={e.a.word + e.b.word}
                  x1={e.a.p[0]}
                  y1={e.a.p[1]}
                  x2={e.b.p[0]}
                  y2={e.b.p[1]}
                  stroke={
                    e.a === active || e.b === active ? "#e3bb78" : "#71948b"
                  }
                  strokeWidth={1 + (3 * e.count) / rows.length}
                  vectorEffect="non-scaling-stroke"
                />
              ))}
            </svg>
            {graph.nodes.map((n) => (
              <button
                key={n.word}
                aria-pressed={(selected || graph.nodes[0]?.word) === n.word}
                data-related={
                  active === n ||
                  graph.edges.some(
                    (edge) =>
                      (edge.a === active && edge.b === n) ||
                      (edge.b === active && edge.a === n),
                  )
                }
                onFocus={() => preview(n.word)}
                onBlur={() => preview("")}
                onPointerEnter={(e) => {
                  if (e.pointerType === "mouse") preview(n.word);
                }}
                style={{ left: n.p[0] + "%", top: n.p[1] + "%" }}
                onClick={() => select(n.word)}
              >
                <i
                  style={{
                    width: 10 + Math.sqrt(n.n) * 2,
                    height: 10 + Math.sqrt(n.n) * 2,
                  }}
                />
                {n.word}
              </button>
            ))}
          </div>
          <div className="ll-word-detail" aria-live="polite">
            <b>{active.word}</b> · {active.n} judul{" "}
            <Link to={(live ? "/aspirasi?id=" : "/demo/aspirasi?id=") + active.examples[0].id}>
              {active.examples[0].title} ↗
            </Link>
          </div>
          {list && (
            <details className="ll-word-list">
              <summary>Baca hubungan sebagai daftar</summary>
              <ul>
                {graph.edges.map(({ a, b, count }) => (
                  <li key={a.word + "-" + b.word}>
                    <span>
                      {a.word} · {b.word}
                    </span>
                    <span>{count} judul</span>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </div>
      ) : (
        <p>Belum ada pasangan kata pada cakupan ini.</p>
      )}
    </section>
  );
}
