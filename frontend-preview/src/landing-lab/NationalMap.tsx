import { useEffect, useMemo, useRef, useState } from "react";
import {
  Map as GLMap,
  Marker,
  NavigationControl,
  setWorkerUrl,
  type GeoJSONSource,
} from "maplibre-gl";
import worker from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import "maplibre-gl/dist/maplibre-gl.css";
import {
  aggregateCities,
  buildGeoSources,
  GRATICULE_GEO,
} from "../connected/geoSources";
import type { AtlasRecord } from "./LivingAtlas";
import { ArrowUpRight, RotateCcw } from "lucide-react";
setWorkerUrl(worker);
const bounds: [[number, number], [number, number]] = [
  [93, -11.8],
  [142.5, 7.3],
];
const islands: [string, number, number][] = [
  ["Sumatra", 101.8, -1.2],
  ["Kalimantan", 114.5, 0.9],
  ["Sulawesi", 122.1, 1.6],
  ["Papua", 136.8, -4.8],
  ["Laut Banda", 128, -6.2],
  ["Samudra Hindia", 98, -9],
];
type Props = {
  rows: AtlasRecord[];
  city: string;
  pick: (s: string) => void;
  hero?: boolean;
  live?: boolean;
};
export default function NationalMap({ rows, city, pick, hero = false, live = false }: Props) {
  const box = useRef<HTMLDivElement>(null),
    instance = useRef<GLMap | null>(null);
  const [mode, setMode] = useState(() =>
    matchMedia("(max-width:640px)").matches ? "2D" : "3D",
  );
  const [ready, setReady] = useState(false),
    [error, setError] = useState(false),
    [attempt, retry] = useState(0);
  const agg = useMemo(
    () =>
      aggregateCities(
        rows.map((r) => ({ ...r, stage: r.status, created_at: r.date, publication: "disetujui", history: [] })),
      ),
    [rows],
  );
  const sources = useMemo(
    () => buildGeoSources(agg, city, "Aspirasi"),
    [agg, city],
  );
  const click = useRef(pick);
  useEffect(() => {
    click.current = pick;
  }, [pick]);
  const initialPitch = useRef(mode === "3D" ? 35 : 0);
  useEffect(() => {
    let alive = true,
      map: GLMap | undefined;
    const controller = new AbortController();
    const dots: Marker[] = [];
    async function setup() {
      try {
        const res = await fetch("/indonesia-geo.json", {
          signal: controller.signal,
        });
        if (!res.ok) throw Error("atlas");
        const geo = await res.json();
        if (!alive || !box.current) return;
        map = new GLMap({
          container: box.current,
          renderWorldCopies: false,
          attributionControl: false,
          scrollZoom: false,
          canvasContextAttributes: { preserveDrawingBuffer: true },
          bounds,
          fitBoundsOptions: { padding: 18 },
          pitch: initialPitch.current,
          maxZoom: 9,
          minZoom: 1.6,
          style: {
            version: 8,
            sources: {
              land: { type: "geojson", data: geo },
              grid: { type: "geojson", data: GRATICULE_GEO },
              columns: {
                type: "geojson",
                data: { type: "FeatureCollection", features: [] },
              },
              points: {
                type: "geojson",
                data: { type: "FeatureCollection", features: [] },
              },
            },
            layers: [
              {
                id: "paper",
                type: "background",
                paint: { "background-color": "#e1ece6" },
              },
              {
                id: "land",
                type: "fill",
                source: "land",
                paint: {
                  "fill-color": [
                    "case",
                    ["==", ["get", "isIndonesia"], true],
                    "#92af94",
                    "#c9d7ca",
                  ],
                },
              },
              {
                id: "shore",
                type: "line",
                source: "land",
                paint: {
                  "line-color": "#5c7b64",
                  "line-width": 0.8,
                  "line-opacity": 0.75,
                },
              },
              {
                id: "grid",
                type: "line",
                source: "grid",
                paint: {
                  "line-color": "#758f83",
                  "line-width": 0.6,
                  "line-dasharray": [3, 5],
                  "line-opacity": 0.45,
                },
              },
              {
                id: "volume",
                type: "fill-extrusion",
                source: "columns",
                filter: [">", ["get", "count"], 0],
                paint: {
                  "fill-extrusion-color": [
                    "case",
                    ["boolean", ["get", "chosen"], false],
                    "#933c19",
                    "#286c59",
                  ],
                  "fill-extrusion-height": ["get", "height"],
                  "fill-extrusion-base": 0,
                  "fill-extrusion-opacity": 0.94,
                },
              },
              {
                id: "point",
                type: "circle",
                source: "points",
                filter: [">", ["get", "count"], 0],
                paint: {
                  "circle-radius": ["*", ["sqrt", ["get", "count"]], 1.9],
                  "circle-color": "#205949",
                  "circle-stroke-color": "#faf9ee",
                  "circle-stroke-width": 1.5,
                },
              },
            ],
          },
        });
        instance.current = map;
        map.addControl(
          new NavigationControl({ showCompass: false }),
          "bottom-right",
        );
        map.on("webglcontextlost", () => {
          if (alive) setError(true);
        });
        map.on("error", () => {
          if (alive) setError(true);
        });
        map.on("load", () => {
          if (!alive || !map) return;
          for (const [name, lon, lat] of islands) {
            const label = document.createElement("span");
            label.className = "ll-island";
            label.textContent = name;
            label.setAttribute("aria-hidden", "true");
            dots.push(
              new Marker({ element: label }).setLngLat([lon, lat]).addTo(map),
            );
          }
          for (const layer of ["volume", "point"]) {
            map.on("click", layer, (e) => {
              const region = e.features?.[0]?.properties.rawRegion;
              if (region) click.current(region);
            });
            map.on("mouseenter", layer, () => {
              if (map) map.getCanvas().style.cursor = "pointer";
            });
            map.on("mouseleave", layer, () => {
              if (map) map.getCanvas().style.cursor = "";
            });
          }
          setReady(true);
        });
      } catch {
        if (alive) setError(true);
      }
    }
    void setup();
    return () => {
      alive = false;
      controller.abort();
      dots.forEach((m) => m.remove());
      map?.remove();
      instance.current = null;
    };
  }, [attempt]);
  useEffect(() => {
    const map = instance.current;
    if (!ready || !map || error) return;
    const cols = {
      ...sources.columns,
      features: sources.columns.features.map((f) => ({
        ...f,
        properties: {
          ...f.properties,
          chosen: f.properties.rawRegion === city,
        },
      })),
    };
    map.getSource<GeoJSONSource>("columns")?.setData(cols);
    map.getSource<GeoJSONSource>("points")?.setData(sources.points);
    map.setLayoutProperty(
      "volume",
      "visibility",
      mode === "3D" ? "visible" : "none",
    );
    map.setLayoutProperty(
      "point",
      "visibility",
      mode === "2D" ? "visible" : "none",
    );
    const active = agg.cities.find((c) => c.label === city);
    const duration = matchMedia("(prefers-reduced-motion: reduce)").matches
      ? 0
      : 650;
    if (active)
      map.easeTo({
        center: [active.lon, active.lat],
        zoom: 5.1,
        pitch: mode === "3D" ? 39 : 0,
        duration,
      });
    else
      map.fitBounds(bounds, {
        padding: box.current && box.current.clientWidth < 500 ? 12 : 32,
        pitch: mode === "3D" ? 35 : 0,
        duration,
      });
    const markers: Marker[] = [];
    const candidates = agg.cities
      .filter((c) => c.count > 0)
      .sort(
        (a, b) =>
          Number(b.label === city) - Number(a.label === city) ||
          b.count - a.count,
      );
    for (const c of candidates) {
      const el = document.createElement("button");
      el.type = "button";
      el.className = "ll-map-label";
      el.textContent = c.label + " · " + c.count;
      el.title = c.count + " aspirasi publik";
      el.onclick = () => click.current(c.label);
      markers.push(
        new Marker({ element: el, anchor: "top", offset: [0, 6] })
          .setLngLat([c.lon, c.lat])
          .addTo(map),
      );
    }
    function align() {
      if (!map) return;
      const occupied: DOMRect[] = [];
      for (const m of markers) {
        const el = m.getElement();
        el.style.visibility = "visible";
        const b = el.getBoundingClientRect();
        if (
          occupied.some(
            (r) =>
              b.left < r.right + 3 &&
              b.right > r.left - 3 &&
              b.top < r.bottom + 2 &&
              b.bottom > r.top - 2,
          )
        )
          el.style.visibility = "hidden";
        else occupied.push(b);
      }
    }
    map.on("render", align);
    align();
    return () => {
      map.off("render", align);
      markers.forEach((m) => m.remove());
    };
  }, [ready, agg, city, sources, mode, error]);
  const scoped = city ? rows.filter((r) => r.region === city) : rows;
  const active = agg.cities.find((c) => c.label === city);
  const regionNames = [...new Set(rows.map((r) => r.region))].sort();
  return (
    <section
      id="atlas"
      className={"ll-atlas " + (hero ? "ll-atlas-hero" : "")}
      aria-label="Atlas Nusantara"
    >
      <div className="ll-map-title">
        <span>Atlas Nusantara</span>
        <div>
          {["2D", "3D"].map((m) => (
            <button
              key={m}
              disabled={error}
              aria-pressed={m === mode && !error}
              onClick={() => setMode(m)}
            >
              {m}
            </button>
          ))}
          <button
            aria-label="Reset kamera"
            onClick={() => {
              pick("");
              instance.current?.fitBounds(bounds, {
                padding: 18,
                duration: 0,
                pitch: mode === "3D" ? 35 : 0,
              });
            }}
          >
            <RotateCcw size={15} />
          </button>
        </div>
      </div>
      <div className="ll-map-space">
        <div
          ref={box}
          className="ll-map-canvas"
          aria-label="Peta volume aspirasi Indonesia"
        />
        {error ? (
          <div className="ll-fallback">
            <strong>Daftar wilayah tersedia.</strong>
            <p>
              Peta interaktif belum dapat dimuat. Pilih kota di bawah untuk
              membaca laporannya.
            </p>
            <button
              onClick={() => {
                setError(false);
                setReady(false);
                retry((x) => x + 1);
              }}
            >
              Muat ulang peta
            </button>
          </div>
        ) : !ready ? (
          <span className="ll-loading" role="status">
            Memuat garis pantai Indonesia…
          </span>
        ) : null}
      </div>
      <div className="ll-map-caption">
        <span>
          {mode === "3D" ? "Tinggi kolom" : "Luas lingkaran"} sebanding dengan
          jumlah laporan · maksimum{" "}
          {Math.max(0, ...agg.cities.map((c) => c.count))}
        </span>
        <span>{live ? "Data publik" : "Simulasi"} · Natural Earth · pusat kota</span>
      </div>
      <div className="ll-cities" aria-label="Pilih wilayah">
        {["", ...regionNames].map((n) => (
          <button key={n} aria-pressed={city === n} onClick={() => pick(n)}>
            {n || "Nusantara"}
          </button>
        ))}
      </div>
      <div className="ll-place" aria-live="polite">
        <div>
          <b>{city || "Seluruh wilayah"}</b>
          <span>
            {scoped.length} laporan publik
            {active
              ? " · " +
                active.topCategory +
                " · " +
                active.resolved +
                " selesai"
              : city
                ? " · lokasi belum terpetakan"
                : ""}
          </span>
        </div>
        <a href="#pulse">
          Baca laporan <ArrowUpRight size={16} />
        </a>
      </div>
    </section>
  );
}
