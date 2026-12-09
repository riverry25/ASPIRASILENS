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
  if (['/login', '/registrasi', '/lupa-sandi', '/reset-sandi'].includes(pathname)) return <Auth key={pathname} path={pathname as AuthPath} />
  switch (pathname) {
    case '/laboratorium':
      return <Laboratory />
    case '/social-listening':
      return <Listening />
    case '/admin':
      return <Admin />
    case '/profil':
    case '/pengaturan':
      return <Account key={pathname + role} settings={pathname === '/pengaturan'} />
    default:
      return null
  }
}
