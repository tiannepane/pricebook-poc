import { colors } from './theme'
import { Sidebar } from './components/Sidebar'
import { TopBar } from './components/TopBar'

export default function App() {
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
      <Sidebar active="Pipeline" />

      <div
        style={{
          flex: 1,
          minWidth: 0,
          display: 'flex',
          flexDirection: 'column',
          height: '100%',
        }}
      >
        <TopBar breadcrumb="Pipeline" />

        {/* Main canvas — intentionally empty for now. Content lands here next. */}
        <main
          style={{
            flex: 1,
            minHeight: 0,
            overflow: 'auto',
            background: colors.appBg,
          }}
        />
      </div>
    </div>
  )
}
