import { useLocation } from 'react-router-dom'
import Assistant from './Assistant'
import Factcheck from './Factcheck'
import News from './News'
import Programs from './Programs'
import Transparency from './Transparency'
import './research.css'
export default function Research() {
  const { pathname } = useLocation()
  switch (pathname.replace(/\/$/, '')) {
    case '/factcheck':
      return <Factcheck />
    case '/assistant':
      return <Assistant />
    case '/program':
      return <Programs />
    case '/informasi':
      return <News />
    default:
      return <Transparency />
  }
}
