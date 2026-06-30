import { useEffect, useState } from 'react'
import { colors, radius } from '../theme'
import { usePricebook } from '../state/store'
import { PriceReference } from './PriceReference'
import { CustomerReference } from './CustomerReference'

type Tab = 'market' | 'customers'

// AM landing — two parallel reference surfaces (Market price reference and
// Customer reference), switched by a tab. Upstream of the lightweight quote.
export function AMLanding({
  onBuildQuote,
  defaultTab,
}: {
  onBuildQuote: () => void
  defaultTab?: Tab
}) {
  const { state } = usePricebook()
  const [tab, setTab] = useState<Tab>(defaultTab ?? 'market')

  // Sync when the caller requests a specific tab (e.g. after offer Done).
  useEffect(() => {
    if (defaultTab) setTab(defaultTab)
  }, [defaultTab])
  const hasLines = state.quote.lines.length > 0

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 40 }}>
        <div style={{ display: 'flex', gap: 20 }}>
          <TabButton active={tab === 'market'} onClick={() => setTab('market')}>
            Market
          </TabButton>
          <TabButton active={tab === 'customers'} onClick={() => setTab('customers')}>
            Customers
          </TabButton>
        </div>

        {/* Market: building a quote is the entry action. Customers: the primary
            entry is per-customer (Create quote on the detail); only offer a quiet
            way to resume an in-progress quote here. One primary per screen. */}
        {tab === 'market' ? (
          <BuildQuoteButton onClick={onBuildQuote}>
            {hasLines ? 'Open quote' : 'Build quote'} →
          </BuildQuoteButton>
        ) : (
          hasLines && <ResumeLink onClick={onBuildQuote}>Resume current quote →</ResumeLink>
        )}
      </div>

      {tab === 'market' ? <PriceReference /> : <CustomerReference onCreateQuote={onBuildQuote} />}
    </div>
  )
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  const [hover, setHover] = useState(false)
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        fontSize: 14,
        fontWeight: active ? 700 : 600,
        color: active ? colors.text : hover ? colors.text : colors.textMuted,
        background: 'transparent',
        padding: '6px 1px 9px',
        borderBottom: `2px solid ${active ? colors.text : 'transparent'}`,
        transition: 'color 120ms ease',
      }}
    >
      {children}
    </button>
  )
}

function ResumeLink({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  const [hover, setHover] = useState(false)
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        fontSize: 12.5,
        fontWeight: 600,
        color: colors.textMuted,
        background: 'transparent',
        border: 'none',
        padding: 0,
        whiteSpace: 'nowrap',
        textDecoration: hover ? 'underline' : 'none',
      }}
    >
      {children}
    </button>
  )
}

function BuildQuoteButton({
  children,
  onClick,
}: {
  children: React.ReactNode
  onClick: () => void
}) {
  const [hover, setHover] = useState(false)
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        fontSize: 13,
        fontWeight: 600,
        color: '#fff',
        background: hover ? '#000' : colors.buttonPrimary,
        borderRadius: radius.field,
        padding: '10px 18px',
        whiteSpace: 'nowrap',
        transition: 'background 120ms ease',
      }}
    >
      {children}
    </button>
  )
}
