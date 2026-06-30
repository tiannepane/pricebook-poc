import type { ProductFloor, ImportRow } from '../state/store'
import type { HistPoint, SoldPoint } from './priceHistory'

// Portfolio ↔ CSV. Values in ¢ (no symbol) so they round-trip cleanly. Import
// matches rows to products by batch ref and reads floor + recommended.

export function portfolioToCsv(products: ProductFloor[]): string {
  const header = ['Product', 'Producer', 'Batch', 'Cost Basis', 'Floor', 'Recommended']
  const rows = products.map((p) => [
    p.product,
    p.producer,
    p.batchRef,
    p.batchCost,
    p.floor,
    p.recommended,
  ])
  return [header, ...rows].map((r) => r.join(',')).join('\n')
}

export function downloadCsv(filename: string, csv: string): void {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

// Serialize filtered price history (rec + floor lines + sold transactions) to CSV.
// The arrays passed in may already be range-filtered; the function does no
// additional filtering. Columns: Date, Recommended, Floor, Sold, Customer.
export function buildHistoryCsv(
  productName: string,
  batchRef: string,
  rec: HistPoint[],
  flr: HistPoint[],
  sold: SoldPoint[],
): string {
  const title = `${productName},${batchRef}`
  const flrMap = new Map(flr.map((p) => [p.t, p.v]))
  const lineRows = rec.map((p) => [p.t, p.v, flrMap.get(p.t) ?? '', '', ''])
  const soldRows = sold.map((s) => [s.t, '', '', s.v, s.customer])
  const all = [...lineRows, ...soldRows].sort((a, b) =>
    String(a[0]).localeCompare(String(b[0])),
  )
  const cols = ['Date', 'Recommended (c/lb)', 'Floor (c/lb)', 'Sold (c/lb)', 'Customer']
  return [title, '', cols.join(','), ...all.map((r) => r.join(','))].join('\n')
}

export function parsePortfolioCsv(text: string): ImportRow[] {
  const lines = text.trim().split(/\r?\n/).filter(Boolean)
  if (lines.length < 2) return []

  const header = lines[0].split(',').map((s) => s.trim().toLowerCase())
  const batchIdx = header.findIndex((h) => h.includes('batch'))
  const floorIdx = header.findIndex((h) => h === 'floor')
  const recIdx = header.findIndex((h) => h.startsWith('recommend') || h === 'rec')
  if (batchIdx < 0 || floorIdx < 0 || recIdx < 0) return []

  const out: ImportRow[] = []
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(',')
    const batch = (cols[batchIdx] ?? '').trim()
    const floor = parseFloat(cols[floorIdx])
    const recommended = parseFloat(cols[recIdx])
    if (batch && !Number.isNaN(floor) && !Number.isNaN(recommended)) {
      out.push({ batch, floor, recommended })
    }
  }
  return out
}
