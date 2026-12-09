// Local vector basemap derived from Natural Earth public-domain polygons via world-atlas.
import fs from 'node:fs'
import { feature } from 'topojson-client'
const source = JSON.parse(fs.readFileSync('node_modules/world-atlas/countries-50m.json', 'utf8'))
const features = feature(source, source.objects.countries).features
const x = (lon) => (lon - 93) * 14.4,
  y = (lat) => (11 - lat) * 14.8 + 30
const paths = []
for (const country of features) {
  const polys = country.geometry.type === 'MultiPolygon' ? country.geometry.coordinates : [country.geometry.coordinates]
  for (const poly of polys) {
    const ring = poly[0]
    if (!ring.some(([lon, lat]) => lon > 90 && lon < 146 && lat > -13 && lat < 14)) continue
    const d = ring.map(([lon, lat], i) => (i ? 'L' : 'M') + x(lon).toFixed(1) + ' ' + y(lat).toFixed(1)).join('') + 'Z'
    paths.push('<path d="' + d + '" class="' + (country.id === '360' ? 'island' : 'neighbor') + '"/>')
  }
}
fs.writeFileSync(
  'public/atlas.svg',
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 440"><defs><pattern id="grain" width="5" height="5" patternUnits="userSpaceOnUse"><path d="M0 4 4 0" stroke="#74aa96" stroke-opacity=".19" stroke-width=".7"/></pattern></defs><style>.island{fill:#3b7567;stroke:#89bca2;stroke-width:.7}.neighbor{fill:#244e50;stroke:#45746c;stroke-width:.7}</style>' +
    paths.join('') +
    '<g fill="url(#grain)" opacity=".7">' +
    paths
      .filter((p) => p.includes('island'))
      .map((p) => p.replace('class="island"', ''))
      .join('') +
    '</g></svg>',
)
fs.copyFileSync('node_modules/world-atlas/LICENSE', 'public/atlas-LICENSE.txt')
