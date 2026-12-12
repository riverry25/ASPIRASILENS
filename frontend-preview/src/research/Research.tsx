import { useLocation } from 'react-router-dom'
import Assistant from './Assistant'
import Factcheck from './Factcheck'
import News from './News'
import Programs from './Programs'
import Transparency from './Transparency'
import { usePreview } from '../state'
import './research.css'
export default function Research() {
  const { pathname } = useLocation()
  const preview = usePreview()
  switch (pathname.replace(/\/$/, '')) {
    case '/demo/factcheck':
      return <Factcheck store={preview} />
    case '/demo/assistant':
      return <Assistant store={preview} items={preview.items} />
    case '/demo/program':
      return <Programs />
    case '/demo/informasi':
      return <News />
    default:
      return <Transparency items={preview.items} />
  }
}
