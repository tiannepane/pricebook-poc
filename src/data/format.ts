// Unit formatters — locked to spec §0.
// Resin rates: ¢/lb (US Gulf Coast). Line totals / deal values: $ (USD).

export const cents = (n: number) => `${n}¢`
export const centsRate = (n: number) => `${n}¢/lb`
export const money = (n: number) => `$${n.toLocaleString('en-US')}`
export const lb = (n: number) => `${n.toLocaleString('en-US')} lb`
export const lineTotal = (rateCents: number, qtyLb: number) =>
  (rateCents / 100) * qtyLb // ¢/lb × lb = $

// Gross margin on revenue: (rate − cost) / rate. Goes negative once the rate
// falls below batch cost — which is what turns the chip red in Beat 3.
export const grossMarginPct = (rateCents: number, costCents: number) =>
  rateCents > 0 ? ((rateCents - costCents) / rateCents) * 100 : -100
