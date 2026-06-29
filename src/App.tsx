import { colors } from './theme'
import { TopBar } from './components/TopBar'
import { SplitScreen } from './panes/SplitScreen'
import { DemoControls } from './components/DemoControls'
import { PricebookProvider } from './state/store'

export default function App() {
  return (
    <PricebookProvider>
      {/* No sidebar — the two-persona split-screen is the whole focus. */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          height: '100vh',
          width: '100vw',
          overflow: 'hidden',
          background: colors.appBg,
        }}
      >
        <TopBar context="PriceBook" />

        {/* Main canvas — Beat 0 resting state: two-persona split-screen */}
        <main
          style={{
            flex: 1,
            minHeight: 0,
            overflow: 'hidden',
            background: colors.appBg,
          }}
        >
          <SplitScreen />
        </main>

        <DemoControls />
      </div>
    </PricebookProvider>
  )
}
