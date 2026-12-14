import { memo } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { LiveEdition } from './LivingAtlas'
import AtlasHero, { type HeroProps } from './AtlasHero'
import { Newsroom, Story, chapters } from './AtlasStories'
const variants = {
  a: 'Editorial Atlas',
  b: 'Natural Earth',
  c: 'Civic Minimal',
  d: 'Living Indonesia',
  e: 'The Civic Newspaper',
  f: 'Indonesia in Motion',
}
const keys = <T extends object>(o: T) => Object.keys(o) as Array<keyof T>

const views = { Newsroom: memo(Newsroom), Story: memo(Story), chapters }

function DemoHero(props: HeroProps) {
  const { pathname } = useLocation()
  const variant = keys(variants).find((k) => pathname === '/demo/beranda/' + k) ?? 'a'
  const selector = (
    <>
      {' '}
      Demo{' '}
      {keys(variants).map((k) => (
        <Link
          title={variants[k]}
          key={k}
          to={'/demo/beranda/' + k}
          aria-current={k === variant ? 'page' : undefined}
        >
          {k.toUpperCase()}
        </Link>
      ))}
    </>
  )
  return <AtlasHero {...props} preview={{ ...views, variant, selector }} />
}
export default function AtlasDemo() {
  return <LiveEdition Hero={DemoHero} />
}
