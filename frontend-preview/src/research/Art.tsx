import { useId } from 'react'
import type { Article } from './catalog'

/** Original screen-print diagrams for the fictional editorial series. */
export default function Art({ kind }: { kind: Article['art'] }) {
  const id = useId().replace(/:/g, '')
  return (
    <svg
      viewBox="0 0 480 240"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className={'r-art r-art-' + kind}
    >
      <defs>
        <pattern id={id} width="9" height="9" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1" fill="currentColor" opacity=".21" />
        </pattern>
      </defs>
      <path className="art-paper" d="M0 0h480v240H0z" />
      <path fill={'url(#' + id + ')'} d="M0 0h480v240H0z" />
      {kind === 'street' ? (
        <>
          <circle cx="360" cy="60" r="44" className="art-sun" />
          <g className="art-line">
            <path d="M0 148h480M15 148v-38h35v38m7 0V80h47v68m8 0V93h32v55m9 0V65h44v83m8 0V98h57v50m13 0V76h30v72m5 0V53h51v95m9 0V90h46v58m7 0v-39h35v39" />
          </g>
          <path className="art-hill" d="M0 170 160 141l76 13 94-17 150 7v96H0z" />
          <path className="art-road" d="m0 238 276-94 34-1-210 97z" />
          <path
            className="art-line"
            d="m179 240 137-97m-80 97 96-96m-37 96 54-96m35 96-18-96m-190 73 289 0m-222-23h197m-156-16h131m-98-13h82"
          />
          {[35, 94, 163, 395, 447].map((x, i) => (
            <g key={x} transform={'translate(' + x + ' ' + (i < 3 ? 130 - i * 8 : 116 + i * 2) + ')'}>
              <path
                className="art-tree"
                d="M-5 14c-26 0-29-22-16-31-7-20 21-33 28-13 21-3 28 25 11 30 3 9-10 16-23 14Z"
              />
              <path className="art-line" d="M0 35V-8m0 20-9-8m9 1 8-9" />
            </g>
          ))}
        </>
      ) : kind === 'map' ? (
        <>
          <path
            className="art-hill"
            d="m0 132 66 10 69-32 70 13 99-33 95 11 81-10v52l-85 17-87-14-93 33-72-7-71 29-72-8z"
          />
          <g className="art-line">
            <path d="m0 76 63 19 91-42 88 21 78-26 72 16 88-10M0 93l60 21 95-43 84 21 83-26 65 15 93-10M0 211l72 9 75-29 66 9 97-28 87 11 83-16m-300 73 97-240M79 0l104 240M408 0 304 240" />
            {[95, 220, 355].map((x, i) => (
              <g key={x}>
                <circle cx={x} cy={135 - i * 13} r="13" className="art-sun" />
                <circle cx={x} cy={135 - i * 13} r="4" className="art-tree" />
              </g>
            ))}
          </g>
        </>
      ) : (
        <>
          <path className="art-hill" d="m28 210 196-100 226 60-198 70H28z" />
          <path className="art-paper art-line" d="m49 158 152-70 42 10 46-39 133 38-168 93-45-6z" />
          <path className="art-road art-line" d="m44 146 154-70 45 14 42-43 138 39-171 93-44-7z" />
          <path
            className="art-line"
            d="m243 90-35 82m63-76 80-44m-87 61 101-55m-109 73 103-55M81 146l110-51m-86 55 97-44m-81 49 75-34"
          />
          <circle className="art-sun" cx="374" cy="39" r="17" />
        </>
      )}
    </svg>
  )
}
