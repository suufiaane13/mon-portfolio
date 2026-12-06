import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { AuthProvider } from '@/hooks/AuthProvider'
import { initLocale, LanguageProvider } from '@/i18n/LanguageProvider'
import { initTheme, ThemeProvider } from '@/hooks/useTheme'
import { initSentry } from '@/lib/sentry'
import App from './App.tsx'
import './fonts.css'
import './index.css'

initSentry()
initTheme()
initLocale()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider>
      <LanguageProvider>
        <AuthProvider>
          <App />
        </AuthProvider>
      </LanguageProvider>
    </ThemeProvider>
  </StrictMode>,
)
