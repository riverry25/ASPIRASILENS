import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { MotionConfig } from 'motion/react'
import '@fontsource-variable/inter/wght.css'
import './style.css'
import { PreviewProvider } from './state'
import App from './App'
createRoot(document.getElementById('root')!).render(
  <BrowserRouter>
    <MotionConfig reducedMotion="user">
      <PreviewProvider>
        <App />
      </PreviewProvider>
    </MotionConfig>
  </BrowserRouter>,
)
