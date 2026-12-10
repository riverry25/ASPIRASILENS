import { Activity, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ChartNoAxesColumn, Map, Network } from 'lucide-react'

const views = [
  { key: 'ringkasan', title: 'Ringkasan', Icon: ChartNoAxesColumn },
  { key: 'peta', title: 'Peta', Icon: Map },
  { key: 'jejaring', title: 'Jejaring', Icon: Network },
] as const

type View = (typeof views)[number]['key']

export function NeedsViews({ summary, map, network }: { summary: ReactNode; map: ReactNode; network: ReactNode }) {
  const [params] = useSearchParams()
  const view = views.find(({ key }) => key === params.get('tampilan'))?.key ?? 'ringkasan'
  const panels: Record<View, ReactNode> = { ringkasan: summary, peta: map, jejaring: network }

  return (
    <div className="needs-views">
      <nav className="needs-view-nav" aria-label="Tampilan analisis">
        {views.map(({ key, title, Icon }) => {
          const next = new URLSearchParams(params)
          if (key === 'ringkasan') next.delete('tampilan')
          else next.set('tampilan', key)
          return (
            <Link key={key} to={{ search: next.toString() }} aria-current={view === key ? 'page' : undefined}>
              <Icon size={17} aria-hidden="true" /> {title}
            </Link>
          )
        })}
      </nav>
      {views.map(({ key, title }) => (
        <Activity key={key} mode={view === key ? 'visible' : 'hidden'}>
          <section className="needs-view-panel" aria-label={title}>{panels[key]}</section>
        </Activity>
      ))}
    </div>
  )
}
