# PriceBook POC — Build Spec (Source of Truth)

**Purpose:** Single source of truth for building the PriceBook v1 POC. Every value, date, name, and design pattern below is locked. Build against this — do not improvise.

**The core framing:** PriceBook is **not a standalone app**. It is a **module inside Pipeline**, Vailent's deal-execution workspace. The prototype must look and feel like it was built by Vailent's own team, using Vailent's existing design system. When the panel opens it, they should see their own product — with a pricing surface added. That *is* the "zero new tool, lives inside Pipeline" thesis, made visible.

**Honesty policy (state once to the panel):** Product grades (HDPE, PP) and all market data (WTI, Henry Hub, PPI) are **real**. All company and customer names are **illustrative/fictional**.

---

## 0\. Global anchors

| Thing | Value | Notes |
| :---- | :---- | :---- |
| **Demo "today"** | **Thursday, 25 June 2026** | HARD-CODE. Never compute off real current date or relative stamps drift. |
| **Distributor running PriceBook** | **Polaris Polymers** (fictional) | The company whose PDs/AMs/quotes we model |
| **Resin rate unit** | **¢/lb** | US Gulf Coast convention. NEVER use $/tonne in PriceBook lines. |
| **Line totals / deal values** | **$** (USD) | rate × qty \= extended line total |
| **Freshness dates** | **Relative** ("6 days ago") | floor/recommendation "last updated" — makes staleness visceral |
| **Record dates** | **Absolute** ("19 Jun 2026") | order history \+ audit trail (ledgers) |

**Note on units:** Vailent's real screens show **MT / €** (European elastomer deals, e.g. "20 MT · €2,840/MT"). PriceBook models a **US Gulf Coast polymer distributor**, so we use **¢/lb · $**. Correct and intentional — different region, different convention. Match their *visual patterns*, not their units.

---

## 1\. VISUAL LANGUAGE (match Vailent's actual UI)

Derived from real Vailent product screenshots (Today dashboard, Customers/Deals, PO extraction, Review-extraction). **Match these patterns precisely — they are the difference between "looks like Vailent" and "generic SaaS."**

### 1.1 Palette

| Token | Value (approx) | Use |
| :---- | :---- | :---- |
| App background | warm near-white `#FAFAF8`–`#F5F4F1` | page canvas |
| Card / surface | white `#FFFFFF` | every card, panel, row |
| Primary text | near-black `#1A1A1A` | headings, key numbers |
| Secondary text | muted grey `#6B6B6B` | labels, captions, meta |
| **Brand accent** | **warm orange→amber gradient** `#F5A04A → #F4C26B` | "Ask Vailent" block, AI/recommendation moments, highlights |
| Button primary | **black** `#1A1A1A` (white text) | "Create offer", "Apply & create offer", primary CTAs |
| Button secondary | white \+ grey border | "Keep as-is", "Export", secondary CTAs |
| **Success / verified** | **green** `#2E9E5B` (green ● check) | cross-checks passed, high confidence, "within band" |
| **Needs review / warning** | **amber** `#E8902A` | low confidence, **staleness flag**, "needs review" |
| Alert / negative | soft red `#E5544B` | margin slipping, below-floor breach, downward sparkline |
| Borders / dividers | very light grey `#ECEAE6` | hairline separators, card outlines |

Vailent is **warm-neutral, not cold-blue.** Light canvas, white cards, black buttons, **orange \= AI/recommendation**, green \= verified, amber \= needs-review. Do NOT default to a blue SaaS theme.

### 1.2 Typography

- Clean **geometric sans-serif** (Inter / similar). Headings semi-bold, large, near-black.  
- Key metric numbers **large and bold** (€42.8M, 11.6%, 38.4h). PriceBook's floor / recommended / line total / margin get the same large-bold treatment.  
- Labels **small, uppercase, letter-spaced, muted grey** (CUSTOMER, PRODUCT, QUANTITY, PRICE/MT, CROSS-CHECKS). Use this exact label style on PriceBook fields.

### 1.3 Component patterns to REUSE (the gold)

**(a) Confidence-badge / field-card** — from the PO extraction card. White row: small uppercase label \+ bold value, **colored status chip right-aligned** (green ✓ \+ % good; amber needs-review). → **Reuse:** each quote line's floor / recommended / last-paid render as these rows. **Staleness flag \= amber "needs review"**; current numbers \= green ✓.

**(b) "Source-attributed · every value links back to the PDF"** — extraction footer. Vailent already does **provenance**. → **Reuse:** this IS `floorBasis`/`recommendedBasis`. Render as "set by Maya Chen · 19 Jun · batch GS-HDPE-2241". Same footer-style treatment \= "cannot conceal the complexity" in their own language.

**(c) "Vailent recommends → \[Apply recommendation\] \[Keep as-is\]"** — review-extraction CTA. Recommended value \+ primary accept \+ secondary deviate. → **Reuse:** recommended-price \+ override flow echoes this exactly. "PriceBook recommends 78¢" → \[Use recommended\] / \[Override\]. Applying their interaction to pricing, not inventing one.

**(d) "Needs attention" ranked list \+ colored sparklines** — Customers view. Status dots, mini sparklines (green up / red down), "NEEDS ATTENTION · 4" header. → **Reuse:** PD product list \+ audit trail use this ranked-row \+ sparkline pattern. Signal-strip sparklines follow their thin, color=direction style.

**(e) Left nav module list** — TradePass, Catalog, Signal, Canopy, Analytics. → **Reuse:** prototype sits inside this chrome. PriceBook \= a nav item under "VAILENT PLATFORM" (or surfaces inside a Deal). Keep the orange "Ask Vailent" block bottom-left.

**(f) "Vailent insights · Live" cards** — right rail (Margin slipping, Reorder window, Tariff watch). → **Reuse:** staleness / market-move alert appears as one of these live cards ("PP floor stale · crude moved $10 since last update").

### 1.4 Shape & spacing

- **Rounded corners** (cards \~12–16px, chips/pills fully rounded). Soft, not sharp.  
- **Soft shadows**, generous white space, hairline dividers. Airy but data-capable.  
- Status \= **pills/chips** (rounded, tinted bg \+ colored text): green "Accepted", grey "Draft", amber "Extracting"/"needs review".  
- Confidence/percent badges **right-aligned** in field rows.

### 1.5 Where PriceBook physically lives

- **AM surface** \= structurally the **"Review extraction" screen**: a deal-context view with fields, recommendations, confidence, source-attribution, Apply/Keep actions — but for **pricing a quote**. Follow this model most closely.  
- **PD surface** \= portfolio/management view using the Customers-list \+ insights-card patterns.  
- Both inside Pipeline chrome (left nav; top bar with breadcrumb \+ ⌘K search \+ black primary CTA \+ avatar).

---

## 2\. People

| Role | Name | Owns / Covers |
| :---- | :---- | :---- |
| Account Manager (demo protagonist) | **Sam Rivera** | Northwind Packaging (+ Tagg, etc.) |
| Product Director — Polyethylene | **Maya Chen** | HDPE \+ other PE grades |
| Product Director — Polypropylene | **David Okafor** | PP grades |
| AM (audit trail only) | Priya Anand | Crestline, Vanta |
| AM (audit trail only) | Marcus Lee | Beacon |

## 3\. Producers (fictional, plausible)

| Producer | Supplies |
| :---- | :---- |
| **Gulfstone Polymers** | HDPE (hero line) |
| **Meridian Petrochem** | PP (second line) |

---

## 4\. The hero quote — Northwind Packaging

One quote, **two line items**, **two PD portfolios** — multi-PD reconciliation made literal, rendered as a Pipeline deal.

### Customer record

| Field | Value |
| :---- | :---- |
| Customer | **Northwind Packaging** (fictional — rigid \+ flexible packaging) |
| Tier | **B** |
| Account owner (AM) | **Sam Rivera** |
| Relationship | \~3 years, steady repeat buyer |
| Quote total @ recommended | **\~$49,200** |

### Line 1 — HDPE (hero · CURRENT · renders green/verified)

| Field | Value |
| :---- | :---- |
| Product | **HDPE**, blow-molding grade |
| Producer | Gulfstone Polymers |
| Owning PD | **Maya Chen** |
| Quantity | **40,000 lb** |
| Batch cost basis | **62¢/lb** |
| **Floor** | **68¢/lb** (\~9% floor margin) |
| **Recommended** | **78¢/lb** |
| Customer last paid | **76¢/lb** |
| Last order | **21 May 2026** (40,000 lb) |
| Line total @ recommended | 78¢ × 40,000 \= **$31,200** |
| Feedstock driver | **WTI crude** |
| Floor \+ Rec last set | **19 Jun 2026** → "6 days ago" (**CURRENT** → green ✓) |
| **floorBasis** | `{ batchCost: 62, impliedMargin: "~9%", setBy: "Maya Chen", setDate: "19 Jun 2026", batchRef: "GS-HDPE-2241" }` |
| **recommendedBasis** | `{ setBy: "Maya Chen", setDate: "19 Jun 2026", rationale: "Crude elevated, holding above last-paid" }` |

### Line 2 — PP (stale · NEEDS REVIEW · renders amber/flag)

| Field | Value |
| :---- | :---- |
| Product | **Polypropylene (PP)**, injection-molding grade |
| Producer | Meridian Petrochem |
| Owning PD | **David Okafor** |
| Quantity | **25,000 lb** |
| Batch cost basis | **58¢/lb** |
| **Floor** | **64¢/lb** (\~9% floor margin) |
| **Recommended** | **72¢/lb** |
| Customer last paid | **70¢/lb** |
| Last order | **7 May 2026** (25,000 lb) |
| Line total @ recommended | 72¢ × 25,000 \= **$18,000** |
| Feedstock driver | **WTI crude** (via propylene) |
| Floor \+ Rec last set | **6 Jun 2026** → "19 days ago" (**STALE** → amber "needs review") |
| **floorBasis** | `{ batchCost: 58, impliedMargin: "~9%", setBy: "David Okafor", setDate: "6 Jun 2026", batchRef: "MP-PP-1187" }` |
| **recommendedBasis** | `{ setBy: "David Okafor", setDate: "6 Jun 2026", rationale: "Set 6 Jun, pre-crude-correction — review" }` |

**Why PP is the dramatic line:** Okafor set it 6 Jun when WTI was \~$90s; WTI is **$78.94** now — \~$10+ of crude moved, untouched 19 days. Amber "needs review" (matching Vailent's 72%-confidence field styling) fires here. The recommendation's own rationale explains its own staleness on screen.

---

## 5\. Signal strip (PD surface) — three tiers at true v1 maturity

### Tier 1 — Structured (REAL, live, working core)

| Signal | FRED code | Value @ 25 Jun 2026 | Treatment |
| :---- | :---- | :---- | :---- |
| **WTI crude** | DCOILWTICO | **$78.94/bbl** | **STAR.** Prominent. Real sparkline (§7). Drives recommendations \+ staleness trigger. |
| Henry Hub nat gas | DHHNGSP | **$3.16/MMBtu** | Secondary chip, calm/flat, not animated |
| PPI: Synthetic Rubber / Ethylene-Propylene | WPU0711 | **302.943** (May 2026\) | Macro chip. **Label EXACTLY as FRED titles it** — not "polyethylene PPI" |
| PPI: Misc Rubber Products | WPU0713 | **268.192** (May 2026\) | Macro chip, same honest labeling |

Each shows value \+ move-since-floors-set \+ thin sparkline (color \= direction). WTI prominent; rest smaller chips. Henry Hub Jan-2026 \~$30 spike \= weather artifact, exclude.

### Tier 2 — Semi-structured (HONEST v2 PLACEHOLDER — not built)

- Panel **"Market News & Producer Announcements"**, visibly inactive/greyed, labeled **"v2 — ICIS / Plastics News feed"**.  
- 1–2 ghosted sample rows for legibility, clearly marked illustrative.

### Tier 3 — Relational (BUILT, real — the mic-drop)

- **"Log market intel"** button (working). PD enters a note (e.g. *"Gulfstone flagged ethylene supply tightness — call w/ rep"*) → **triggers a staleness review** on affected products.  
- Narrative: don't automate the supplier call; give the human one action to make their read travel.

Optionally surface staleness as a **"Vailent insights · Live"-style card** ("PP floor stale · crude moved $10 since last update").

---

## 6\. Audit trail seed (PD surface) — 6 entries, in system at demo start

Render as ranked rows (Vailent "needs attention" pattern); tier \= colored pill.

| When | AM | Customer | Tier | Product | Floor | Quoted | Gap | $ impact | Reason code |
| :---- | :---- | :---- | :---- | :---- | :---- | :---- | :---- | :---- | :---- |
| 24 Jun 2026, 3:38 PM | **Sam Rivera** | Tagg Industries | **C** | HDPE | 68¢ | 64¢ | **−4¢** | \~−$1,600\* | "Match competitor quote" |
| 23 Jun 2026, 4:12 PM | **Sam Rivera** | Tagg Industries | **C** | HDPE | 68¢ | 65¢ | **−3¢** | \~−$1,200\* | "Match competitor quote" |
| 20 Jun 2026, 11:03 AM | Priya Anand | Crestline Mfg | **A** | PP | 64¢ | 62¢ | −2¢ | defensible | "Strategic account retention" |
| 18 Jun 2026, 2:47 PM | **Sam Rivera** | Tagg Industries | **C** | PP | 64¢ | 61¢ | **−3¢** | \~−$900\* | "Match competitor quote" |
| 14 Jun 2026, 10:21 AM | Marcus Lee | Beacon Packaging | B | HDPE | 68¢ | 67¢ | −1¢ | minor | "Volume commitment — 80k lb" |
| 9 Jun 2026, 1:55 PM | Priya Anand | Vanta Goods | B | PP | 64¢ | 63¢ | −1¢ | minor | "Annual contract alignment" |

\*$ impacts illustrative; the point is the **pattern**, not exact figures.

**The pattern (the point):** Rivera × Tagg × C-tier, **three times, worsening** (−4/−3/−3¢) — leakage on a transactional price-shopper; a coaching signal no spreadsheet surfaces. A-tier "retention" \+ B-tier "contract/volume" rows are the **defensible contrast**. Rivera's live Beat-4 override (B-tier, real reason) lands in the *defensible* bucket — the contrast is the point.

---

## 7\. Real market data (sparklines — actual FRED values)

### WTI crude — spring spike \+ recent correction (the live story)

| Date | WTI $/bbl |  | Date | WTI $/bbl |
| :---- | :---- | :---- | :---- | :---- |
| 25 Feb 2026 | 65.30 |  | 8 Jun 2026 | 95.00 |
| 5 Mar 2026 | 80.88 |  | 12 Jun 2026 | 88.62 |
| 6 Mar 2026 | 90.77 |  | 16 Jun 2026 | 79.80 |
| 9 Mar 2026 | 94.65 |  | 18 Jun 2026 | 80.35 |
| 13 Mar 2026 | 98.48 |  | **22 Jun 2026** | **78.94** ← latest real |

Defensible facts (all real):

- Feb 25 → Mar 9: **\+45% in \~2 weeks** ($65.30 → $94.65); single-day $80.88→$90.77 Mar 5→6.  
- Jan low $55.44 → Apr peak $114.58 \= **\+107%** over the quarter.  
- Jun 8 → Jun 22: **$95.00 → $78.94** (\~−17% correction). ← why PP set 6 Jun is now stale.

### Henry Hub — calm

\~$3.16/MMBtu, flat. (Jan-2026 \~$30 spike \= weather artifact, exclude.)

### PPI — slow macro uptrend

WPU0711 \= 302.943; WPU0713 \= 268.192 (both May 2026).

---

## 8\. Demo flow (split-screen; what the data \+ UI must support)

Layout: **split-screen, both panes live & clickable** — PD surface (left) \+ AM Northwind quote (right), inside Pipeline chrome. Open on the pipe; make it move; close the loop. If propagation works cleanly in only one direction, prioritize **Beat 1 (PD→AM)** — the oh-moment.

| Beat | What happens | Data / pattern it relies on |
| :---- | :---- | :---- |
| **0 — Resting state** | Split view, same products both sides, Pipeline chrome | §4 both lines, §5 strip, §1.5 |
| **1 — Staleness fires (hero)** | Falling-crude story; HDPE current/green (Chen, 6d), PP stale/amber (Okafor, 19d) → PP "needs review" fires; ripples on AM pane | §4 dates, §5 WTI, §7, 1.3(a)(f) |
| **2 — AM builds quote** | Walk both lines: tier pill, last-paid, floor vs rec, two portfolios, ¢/lb rate \+ $ extension, provenance footer | §4, 1.3(a)(b) |
| **3 — Below floor → guardrail** | AM pushes a line below floor; inline margin ticks down (red); guardrail blocks; shows *why* via provenance | §4 floors \+ floorBasis, red/amber |
| **4 — Override w/ accountability** | Override \+ reason code (B-tier, real reason), echoing "Apply / Keep as-is" → appears on PD audit feed, tier-stamped | §6 (live row joins top), 1.3(c) |
| **5 — Relational catch (optional)** | PD logs supplier intel → triggers staleness review; may surface as a "Live insight" card | §5 Tier 3, 1.3(f) |

---

## 9\. Build notes

- **Shared state, no backend:** one in-memory state object; both panes read/write it; PD change → AM re-render, AM override → PD audit-feed update. No persistence needed.  
- **Pin "today" \= 25 Jun 2026** in code; derive all relative stamps from it. Never use the real current date.  
- **Build the demo path deep, everything else shallow.** The 6 beats must be flawless; non-path screens can be static.  
- **Match Vailent patterns over inventing UI:** confidence badges, source-attribution footer, Apply/Keep CTA, ranked rows \+ sparklines, warm palette, black primary buttons, orange \= AI/recommendation, green \= verified, amber \= needs-review.  
- **One-line disclaimer in the UI:** "Product grades & market data real; companies & customers illustrative."

