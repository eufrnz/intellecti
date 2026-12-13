import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { MotionConfig } from 'motion/react'
import { Toaster } from 'sonner'
import './index.css'
import App from './App.tsx'
import { ConfirmHost } from './components/shared/ConfirmDialog'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      {/* reducedMotion="user": respeita "reduzir movimento" do sistema em todas as animações do motion. */}
      <MotionConfig reducedMotion="user">
        <App />
        {/* Modais de confirmação (substituem window.confirm) */}
        <ConfirmHost />
      </MotionConfig>
      {/* Mensagens de sucesso/erro (toast) de toda a aplicação */}
      <Toaster richColors closeButton position="top-right" />
    </BrowserRouter>
  </StrictMode>,
)
