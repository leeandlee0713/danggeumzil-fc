import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import '@fontsource/barlow-condensed/latin-600.css'
import '@fontsource/barlow-condensed/latin-700.css'
import '@fontsource/barlow-condensed/latin-800.css'
import '@fontsource/barlow-condensed/latin-900.css'
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css'
import './styles.css'
import { ClubProvider } from './context/ClubContext'
import { AuthProvider } from './context/AuthContext'
import { App } from './App'
import './locker.css'
import './motion.css'
import './club.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HashRouter>
      <ClubProvider>
        <AuthProvider>
          <App />
        </AuthProvider>
      </ClubProvider>
    </HashRouter>
  </StrictMode>,
)
