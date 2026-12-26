import { useCallback, useState } from 'react'
import { Opening, playOnEntry } from './components/Opening'
import { Route, Routes, Navigate } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import { Shell } from './components/Shell'
import { About, Contact, PublicHome } from './pages/Public'
import { Media } from './pages/Media'
import { Dashboard, Matches } from './pages/Matches'
import { Ops } from './pages/Ops'
import { Squad, RecordRoom } from './pages/Squad'

export function App() {
  const { signedIn } = useAuth()
  const [opening, setOpening] = useState(playOnEntry)
  const done = useCallback(() => setOpening(false), [])
  return (
    <>
      {opening && <Opening done={done} />}
      <Shell opening={opening}>
        <Routes>
          <Route path="/" element={signedIn ? <Dashboard /> : <PublicHome />} />
          <Route path="/matches" element={signedIn ? <Matches /> : <PublicHome />} />
          <Route path="/squad" element={signedIn ? <Squad /> : <PublicHome />} />
          <Route path="/records" element={signedIn ? <RecordRoom /> : <PublicHome />} />
          <Route path="/club-ops" element={signedIn ? <Ops /> : <PublicHome />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/media" element={signedIn ? <Media /> : <PublicHome />} />
          <Route path="*" element={<Navigate replace to="/" />} />
        </Routes>
      </Shell>
    </>
  )
}
