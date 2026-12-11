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
    case '/demo/factcheck':
      return <Factcheck />
    case '/demo/assistant':
      return <Assistant />
    case '/demo/program':
      return <Programs />
    case '/demo/informasi':
      return <News />
    default:
      return <Transparency />
  }
}
