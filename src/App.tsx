import { useMemo, useState } from 'react'
import { mockFixtureNote, mockGroups, mockMarkets, type FarmerGroup, type MarketName } from './data/mockFixtures'

type ScreenId = 'market' | 'prediction' | 'allocation' | 'simulator' | 'advisory'

const navItems: { id: ScreenId; label: string; icon: string }[] = [
  { id: 'market', label: 'Market Intelligence', icon: 'M3 3h18v18H3zM7 16l3-4 3 2 4-6' },
  { id: 'prediction', label: 'Prediction & Risk', icon: 'M4 18V8m5 10V5m5 13v-7m5 7V3' },
  { id: 'allocation', label: 'Collective Allocation', icon: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm13 10v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75' },
  { id: 'simulator', label: 'Impact Simulator', icon: 'M3 3h18v18H3zM8 16V9m4 7V5m4 11v-4' },
  { id: 'advisory', label: 'Advisory Summary', icon: 'M14 2H6a2 2 0 0 0-2 2v16h16V8zm0 0v6h6M8 13h8M8 17h8' },
]

function Icon({ path, size = 20 }: { path: string; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={path} /></svg>
}

function PriceChart({ values, forecast = false }: { values: number[]; forecast?: boolean }) {
  const min = Math.min(...values) - 1
  const max = Math.max(...values) + 1
  const points = values.map((value, index) => `${index * (280 / Math.max(1, values.length - 1)) + 10},${110 - ((value - min) / (max - min)) * 92}`).join(' ')
  return (
    <svg className="w-full h-32" viewBox="0 0 300 120" role="img" aria-label={forecast ? 'Seven-day mock forecast chart' : 'Historical mock price chart'}>
      <line x1="10" y1="110" x2="290" y2="110" stroke="#BFCABA" />
      <polyline points={points} fill="none" stroke={forecast ? '#4E342E' : '#2E7D32'} strokeWidth="3" strokeDasharray={forecast ? '7 5' : undefined} />
    </svg>
  )
}

function Header({ title, subtitle, onMenu }: { title: string; subtitle: string; onMenu: () => void }) {
  return (
    <header className="bg-white border-b border-light-outline-variant px-4 py-2 lg:hidden sticky top-0 z-30 flex items-center gap-3">
      <button className="icon-button" onClick={onMenu} aria-label="Open navigation"><Icon path="M4 6h16M4 12h16M4 18h16" /></button>
      <div><h1 className="font-heading text-base font-bold">{title}</h1><p className="text-xs text-light-outline">{subtitle}</p></div>
    </header>
  )
}

function ScreenLabel({ children }: { children: React.ReactNode }) {
  return <span className="inline-flex rounded-full px-2 py-1 text-xs font-semibold bg-light-surface-high text-light-on-surface border border-light-outline-variant">{children}</span>
}

export default function App() {
  const [active, setActive] = useState<ScreenId>('market')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [selectedMarket, setSelectedMarket] = useState<MarketName>('Bengaluru')
  const [groups, setGroups] = useState<FarmerGroup[]>(mockGroups.map((group) => ({ ...group })))
  const [demand, setDemand] = useState(100)
  const [supply, setSupply] = useState(100)
  const [notice, setNotice] = useState('')

  const market = mockMarkets.find((item) => item.name === selectedMarket)!
  const marketRemaining = market.demand - market.externalSupply

  const allocations = useMemo(() => {
    const capacity = Object.fromEntries(mockMarkets.map((item) => [item.name, item.demand - item.externalSupply])) as Record<MarketName, number>
    return groups.map((group) => {
      if (group.status === 'Confirmed' && group.confirmedMarket) {
        capacity[group.confirmedMarket] = Math.max(0, capacity[group.confirmedMarket] - (group.confirmedQuantity ?? 0))
        return { group, market: group.confirmedMarket, quantity: group.confirmedQuantity ?? 0, confirmed: true }
      }
      const choices = mockMarkets.filter((item) => ['Bengaluru', 'Mysuru', 'Hubballi'].includes(item.name))
        .sort((a, b) => (b.price - b.transportCost) - (a.price - a.transportCost))
      let assigned: MarketName = choices.find((item) => capacity[item.name] > 0)?.name ?? choices[0].name
      const quantity = Math.min(group.quantity, capacity[assigned])
      capacity[assigned] -= quantity
      return { group, market: assigned, quantity, confirmed: false }
    })
  }, [groups])

  function resetGlobal() {
    setGroups(mockGroups.map((group) => ({ ...group })))
    setDemand(100)
    setSupply(100)
    setSelectedMarket('Bengaluru')
    setNotice('Mock demo state reset.')
  }

  function confirmGroup(id: string) {
    const allocation = allocations.find((item) => item.group.id === id)
    if (!allocation || allocation.quantity <= 0) return
    setGroups((current) => current.map((group) => group.id === id ? { ...group, status: 'Confirmed', confirmedMarket: allocation.market, confirmedQuantity: allocation.quantity } : group))
    setNotice(`${allocation.group.name} confirmed for ${allocation.quantity} T in ${allocation.market}.`)
  }

  function cancelGroup(id: string) {
    setGroups((current) => current.map((group) => group.id === id ? { ...group, status: 'Pending', confirmedMarket: undefined, confirmedQuantity: undefined } : group))
    setNotice(`Commitment cancelled for ${id}; capacity recalculated.`)
  }

  const navigate = (id: ScreenId) => {
    setActive(id)
    setDrawerOpen(false)
  }

  const gap = demand - (market.externalSupply + market.arrival)
  const mismatch = gap > 0 ? 'Shortage' : gap < 0 ? 'Surplus' : 'Balanced'
  const unallocated = Math.max(0, supply - 100)
  const coordinatedUnsold = Math.max(0, supply - 100)
  const conventionalUnsold = 5

  return (
    <div className="min-h-screen bg-cream text-light-on-surface font-sans">
      {drawerOpen && <button className="fixed inset-0 bg-black/30 z-40 lg:hidden" aria-label="Close navigation" onClick={() => setDrawerOpen(false)} />}
      <aside className={`fixed inset-y-0 left-0 z-50 w-64 bg-light-surface-low border-r border-light-outline-variant p-4 flex flex-col transition-transform duration-200 ${drawerOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0 lg:min-h-[1024px]`}>
        <div className="flex items-center justify-between px-2 pb-6">
          <div className="flex items-center gap-3"><div className="h-10 w-10 rounded-lg bg-forest-green text-white grid place-items-center font-heading font-bold">KM</div><div><p className="font-heading font-bold">KrishiMitra</p><p className="text-xs text-light-outline">FPO Decision Desk</p></div></div>
          <button className="icon-button lg:hidden" onClick={() => setDrawerOpen(false)} aria-label="Close navigation">×</button>
        </div>
        <nav className="space-y-1" aria-label="Primary">
          {navItems.map((item) => <button key={item.id} className={`nav-item ${active === item.id ? 'nav-item-active' : ''}`} onClick={() => navigate(item.id)}><Icon path={item.icon} /><span>{item.label}</span></button>)}
        </nav>
        <div className="mt-auto">
          <button className="secondary-button w-full" onClick={resetGlobal}>Reset Demo State</button>
          <p className="mt-3 text-xs text-light-outline leading-relaxed">Mock session. Refresh or close may discard changes.</p>
        </div>
      </aside>

      <main className="lg:ml-64 p-4 lg:p-8">
        <Header title={navItems.find((item) => item.id === active)!.label} subtitle="Mock data session" onMenu={() => setDrawerOpen(true)} />
        <div className="max-w-[1152px] mx-auto flex flex-col gap-6">
          <div className="hidden lg:flex items-end justify-between">
            <div><p className="text-sm text-light-outline">Mock operational session</p><h1 className="font-heading text-3xl font-bold">{navItems.find((item) => item.id === active)!.label}</h1></div>
            <ScreenLabel>Mock fixture</ScreenLabel>
          </div>
          {notice && <div className="alert-banner" role="status">{notice}</div>}

          {active === 'market' && (
            <>
              <div className="market-tabs">{mockMarkets.map((item) => <button key={item.name} className={`market-tab ${selectedMarket === item.name ? 'market-tab-active' : ''}`} onClick={() => setSelectedMarket(item.name)}>{item.name}</button>)}</div>
              <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <article className="metric-card"><p>Latest mock price</p><strong>₹{market.price.toFixed(2)}<small>/kg</small></strong><span>Illustrative · tomato</span></article>
                <article className="metric-card"><p>Mock arrivals</p><strong>{market.arrival} T</strong><span>Operational fixture</span></article>
                <article className="metric-card"><p>Available remaining demand</p><strong>{marketRemaining} T</strong><span>After mock external supply</span></article>
              </section>
              <section className="panel">
                <div className="section-heading"><div><ScreenLabel>Historical</ScreenLabel><h2>14-day trend comparison</h2></div><span className="text-sm text-light-outline">Mock source label</span></div>
                <PriceChart values={market.history} />
                <p className="mt-2 text-sm text-light-outline">Mock historical line; no verified source or live claim.</p>
              </section>
              <section className="panel overflow-x-auto">
                <h2>Mandi comparison</h2>
                <table className="data-table"><thead><tr><th>Market</th><th>Mock price</th><th>Mock arrivals</th><th>Remaining demand</th></tr></thead><tbody>{mockMarkets.map((item) => <tr key={item.name}><td>{item.name}</td><td>₹{item.price.toFixed(2)} /kg</td><td>{item.arrival} T</td><td>{item.demand - item.externalSupply} T</td></tr>)}</tbody></table>
              </section>
            </>
          )}

          {active === 'prediction' && (
            <>
              <div className="market-tabs">{mockMarkets.map((item) => <button key={item.name} className={`market-tab ${selectedMarket === item.name ? 'market-tab-active' : ''}`} onClick={() => setSelectedMarket(item.name)}>{item.name}</button>)}</div>
              <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
                <section className="panel xl:col-span-2"><div className="section-heading"><div><ScreenLabel>Forecast</ScreenLabel><h2>Seven-day mock price range</h2></div><strong className="font-mono">₹{market.forecast[0].toFixed(2)}–₹{market.forecast[6].toFixed(2)}</strong></div><PriceChart values={market.forecast} forecast /></section>
                <section className="panel"><ScreenLabel>Risk</ScreenLabel><h2 className="mt-3">Moderate mock risk</h2><p className="mt-2 text-sm text-light-outline">Illustrative rule: 10–20% movement threshold. Not calibrated.</p></section>
              </div>
              <section className="panel">
                <div className="section-heading"><div><ScreenLabel>Manual estimate</ScreenLabel><h2>Supply-demand mismatch</h2></div></div>
                <label className="form-label">Estimated demand (tonnes)<input className="text-input mt-2" type="number" min="0" value={demand} onChange={(event) => setDemand(Math.max(0, Number(event.target.value)))} /></label>
                <div className={`mismatch mt-4 ${mismatch === 'Surplus' ? 'mismatch-surplus' : mismatch === 'Shortage' ? 'mismatch-shortage' : ''}`}><span>{mismatch}</span><strong>{mismatch === 'Balanced' ? '0 T' : `${Math.abs(gap)} T`}</strong></div>
                <p className="mt-3 text-sm text-light-outline">Mock gap uses market external supply and fixture arrivals. Arrivals are not verified demand.</p>
              </section>
            </>
          )}

          {active === 'allocation' && (
            <>
              <section className="grid grid-cols-1 md:grid-cols-3 gap-4">{mockMarkets.map((item) => <article className="metric-card" key={item.name}><p>{item.name} capacity</p><strong>{item.demand - item.externalSupply} T</strong><span>Mock remaining capacity</span></article>)}</section>
              <section className="panel overflow-x-auto">
                <div className="section-heading"><div><ScreenLabel>Simulated allocation</ScreenLabel><h2>Farmer group commitments</h2></div><strong className="font-mono text-sm">100 T participating</strong></div>
                <table className="data-table"><thead><tr><th>Group</th><th>Quantity</th><th>Preference</th><th>Recommendation</th><th>Status</th><th>Action</th></tr></thead><tbody>{allocations.map(({ group, market: marketName, quantity, confirmed }) => <tr key={group.id}><td>{group.name}</td><td>{group.quantity} T</td><td>{group.preferredMarket}</td><td>{quantity} T → {marketName}</td><td><span className={confirmed ? 'status-confirmed' : 'status-pending'}>{confirmed ? 'Confirmed' : 'Pending'}</span></td><td>{confirmed ? <button className="cancel-button" onClick={() => cancelGroup(group.id)}>Cancel</button> : <button className="confirm-button" disabled={quantity <= 0} onClick={() => confirmGroup(group.id)}>Confirm</button>}</td></tr>)}</tbody></table>
              </section>
            </>
          )}

          {active === 'simulator' && (
            <>
              <section className="panel"><div className="section-heading"><div><ScreenLabel>Simulated only</ScreenLabel><h2>Participating supply</h2></div><button className="secondary-button" onClick={() => setSupply(100)}>Reset Supply</button></div><label className="form-label">Available supply (tonnes)<input className="text-input mt-2" type="range" min="0" max="150" value={supply} onChange={(event) => setSupply(Number(event.target.value))} /><strong className="font-mono block mt-2">{supply} T</strong></label></section>
              <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <article className="scenario-card"><h2>Conventional</h2><strong>₹24,20,000</strong><p>Mock net revenue</p><div>Unsold: 5 T</div></article>
                <article className="scenario-card"><h2>Highest price</h2><strong>₹10,00,000</strong><p>Mock net revenue</p><div>Unsold: 60 T</div></article>
                <article className="scenario-card scenario-coordinated"><h2>KrishiMitra</h2><strong>₹25,52,500</strong><p>Mock net revenue at 100 T</p><div>Unallocated: {unallocated} T</div></article>
              </section>
              <section className="panel overflow-x-auto"><h2>Dynamic comparison</h2><table className="data-table"><thead><tr><th>Scenario</th><th>Mock supply</th><th>Mock unallocated / unsold</th><th>Badged result</th></tr></thead><tbody><tr><td>Conventional</td><td>{supply} T</td><td>{conventionalUnsold} T unsold</td><td>Static demonstration</td></tr><tr><td>Highest price</td><td>{supply} T</td><td>60 T unsold</td><td>Static demonstration</td></tr><tr><td>KrishiMitra</td><td>{supply} T</td><td>{coordinatedUnsold} T unallocated</td><td>{coordinatedUnsold === 0 ? 'Balanced' : 'Excess supply'}</td></tr></tbody></table></section>
              <div className="alert-banner">Simulation only. No fixed market prices imply actual stabilisation or income gains.</div>
            </>
          )}

          {active === 'advisory' && (
            <>
              <section className="grid grid-cols-1 md:grid-cols-3 gap-4"><article className="metric-card"><p>Coordinated produce</p><strong>100 T</strong><span>Mock participating supply</span></article><article className="metric-card"><p>Mock coordinated revenue</p><strong>₹25,52,500</strong><span>Illustrative estimate</span></article><article className="metric-card"><p>Unresolved produce</p><strong>{groups.filter((group) => group.status === 'Pending').reduce((sum, group) => sum + group.quantity, 0)} T</strong><span>Pending commitment</span></article></section>
              <section className="panel overflow-x-auto"><div className="section-heading"><div><ScreenLabel>Advisory</ScreenLabel><h2>Group recommendation summary</h2></div><span className="text-xs text-light-outline">English template</span></div><table className="data-table"><thead><tr><th>Group</th><th>Commodity</th><th>Quantity</th><th>Market</th><th>Mock price</th><th>Status</th><th>Rationale</th></tr></thead><tbody>{allocations.map(({ group, market: marketName, quantity, confirmed }) => { const item = mockMarkets.find((marketItem) => marketItem.name === marketName)!; return <tr key={group.id}><td>{group.name}</td><td>Tomato</td><td>{quantity} T</td><td>{marketName}</td><td>₹{item.price.toFixed(2)} /kg</td><td><span className={confirmed ? 'status-confirmed' : 'status-pending'}>{confirmed ? 'Confirmed' : 'Pending'}</span></td><td>Mock net-return ranking</td></tr> })}</tbody></table></section>
            </>
          )}

          <footer className="py-4 text-xs text-light-outline border-t border-light-outline-variant">{mockFixtureNote}</footer>
        </div>
      </main>
    </div>
  )
}
