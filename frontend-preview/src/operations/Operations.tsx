import { useLocation } from 'react-router-dom'
import { usePreview } from '../state'
import Account from './Account'
import Admin from './Admin'
import Auth, { type AuthPath } from './Auth'
import Laboratory from './Lab'
import Listening from './Listening'
import './operations.css'

export default function Operations() {
  const { pathname } = useLocation(),
    { role } = usePreview()
  if (['/demo/login', '/demo/registrasi', '/demo/lupa-sandi', '/demo/reset-sandi'].includes(pathname)) return <Auth key={pathname} path={pathname as AuthPath} />
  switch (pathname) {
    case '/demo/laboratorium':
      return <Laboratory />
    case '/demo/social-listening':
      return <Listening />
    case '/demo/admin':
      return <Admin />
    case '/demo/profil':
    case '/demo/pengaturan':
      return <Account key={pathname + role} settings={pathname === '/demo/pengaturan'} />
    default:
      return null
  }
}
