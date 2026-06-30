import { useState } from 'react'
import { colors } from './theme'
import { Sidebar } from './components/Sidebar'
import { TopBar, type PersonaView } from './components/TopBar'
import { PDPane } from './panes/PDPane'
import { AMPane } from './panes/AMPane'
import { AMLanding } from './panes/AMLanding'
import { DemoControls } from './components/DemoControls'
import { Toast } from './components/Toast'
import { PricebookProvider } from './state/store'

type AmScreen = 'reference' | 'quote'

export default function App() {
  return (
    <PricebookProvider>
      <AppShell />
    </PricebookProvider>
  )
}

function AppShell() {
  const [view, setView] = useState<PersonaView>('pd')
  const [amScreen, setAmScreen] = useState<AmScreen>('reference')

  // Switching to the AM persona lands on the reference surface (not the quote).
  const changeView = (v: PersonaView) => {
    if (v === 'am') setAmScreen('reference')
    setView(v)
  }

  return (
    <div
      style={{
        display: 'flex',
        height: '100vh',
        width: '100vw',
        overflow: 'hidden',
        background: colors.appBg,
      }}
    >
      <Sidebar />

      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', height: '100%' }}>
        <TopBar context="PriceBook" view={view} onViewChange={changeView} />

        <main style={{ flex: 1, minHeight: 0, overflowY: 'auto', background: colors.appBg }}>
          {/* Generous, near-full-bleed content — capped only to stay sane on ultrawide */}
          <div style={{ maxWidth: 1440, margin: '0 auto', padding: '28px 36px 56px' }}>
            {view === 'pd' ? (
              <PDPane />
            ) : amScreen === 'reference' ? (
              <AMLanding onBuildQuote={() => setAmScreen('quote')} />
            ) : (
              <AMPane onBack={() => setAmScreen('reference')} />
            )}
          </div>
        </main>
      </div>

      <DemoControls />
      <Toast />
    </div>
  )
}
