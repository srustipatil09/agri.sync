# README.md

## KrishiMitra
24-hour hackathon, four teammates. Agricultural Supply-Demand Mismatch & Price Volatility Prediction Engine. A responsive FPO-assisted website for historical market intelligence, seven-day price/arrival forecasts, risk and mismatch detection, feedback-aware collective allocation, a recommendation-induced saturation simulator and consolidated advisory.

## Scope
Tomato; Bengaluru, Mysuru and Hubballi subject to genuine data availability. One anonymous session; no login, database or backend. Storage is supporting; Kannada optional. No external AI API. Simulation is not proof of actual price stabilisation or income gains.

## Local setup (planned; repository not yet inspected)
1. Open the project folder in VS Code; read all nine Markdown files and retain the original Stitch archive separately as design reference.
2. Inspect the existing GitHub repository, manifest, lockfile, runtime and package manager. If absent, agree on compatible versions and initialise a React + Vite + TypeScript project with Tailwind CSS. Exact versions and package manager are TBD; do not install unapproved dependencies.
3. Install only approved manifest dependencies using the confirmed package manager. Bundle verified historical CSV/JSON with provenance; mock fixtures must be labelled and isolated.
4. Run the configured development script; open the URL printed by Vite. No credentials or Supabase setup needed.
5. Run configured build and preview scripts; verify all five screens and TESTING.md before deployment.

| Command purpose | Conditional command (if npm and matching scripts are approved) |
|---|---|
| Install | `npm install` (or `npm ci` with compatible lockfile) |
| Development | `npm run dev` |
| Production build | `npm run build` |
| Local production preview | `npm run preview` |
| Type checking/testing | TBD after manifest inspection; no test runner assumed |

## Documentation map
PRD.md is immutable source of truth. DESIGN_SYSTEM.md locks Stitch visuals; TECH_STACK.md lists approved stack; ARCHITECTURE.md defines client logic; AGENTS.md sets agent rules; TASKS.md assigns work; TESTING.md defines gates; DEPLOYMENT.md covers hosting. See the audit in AGENTS.md before implementation.

## Demo
Open Market Intelligence → Prediction and Risk → Collective Allocation → Impact Simulator → Advisory Summary. Show real historical provenance and calculated forecasts, then explicitly simulated allocation and impact. Reset before each rehearsal. See TESTING.md for timings.

## Judge & Reviewer Quickstart

### Farmer problem
KrishiMitra helps FPO representatives compare mock tomato market prices and arrivals, understand potential supply-demand mismatches, coordinate anonymous group selling commitments, compare simulated selling scenarios, and review an advisory.

### Five-screen architecture
1. **Market Intelligence** — market comparison and mock historical trends.
2. **Prediction & Risk** — deterministic seven-day mock forecasts, freshness, risk, and demand override.
3. **Collective Allocation** — shared commitment, revision, cancellation, split, and capacity state.
4. **Impact Simulator** — conventional, highest-price, and coordinated simulated comparisons.
5. **Advisory Summary** — current group recommendations and unresolved produce.

### Provenance and limitations
The current build uses clearly labelled mock fixtures. `Historical`, `Forecast`, `Manual`, and `Simulated` labels are preserved throughout the interface. It contains no verified historical dataset, no production model accuracy metrics, no external API, and no database. Simulator results and impact estimates are illustrative only; they do not prove price stabilisation or farmer income gains.

### Windows local commands
```powershell
npm.cmd install
npm.cmd run dev
npm.cmd test
npm.cmd run build
npm.cmd run preview
```

Open the URL printed by Vite. Use **Reset Demo State** before a rehearsal. Refreshing or closing the browser may discard the anonymous React session.

### Reviewer checklist
- Follow **Market Intelligence → Prediction & Risk → Collective Allocation → Impact Simulator → Advisory Summary**.
- Confirm that every demo number is labelled as mock or simulated.
- Run the unit suite and production build before reviewing.
- Use [DEPLOYMENT.md](DEPLOYMENT.md) for the static Vercel checklist. Deployment remains intentionally unexecuted until separate production approval.

## Supabase persistence

The application uses Supabase Anonymous Auth and PostgreSQL for persistent session data. Browser configuration is provided by `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `.env.local`; never add a service-role key to browser or Vite variables.

Apply the SQL migrations under [supabase/migrations/](supabase/migrations/) in the Supabase SQL Editor. The frontend remains usable with the explicitly labelled mock fallback when configuration or seed data is unavailable.

Persistent domains include market periods, historical observations, forecasts, demand estimates, farmer groups, commitments, allocation recommendations, advisory outputs, and simulator runs. Row Level Security keeps session-owned records isolated. Commitment confirmation and cancellation use PostgreSQL RPC functions to enforce capacity and prevent double counting.

The approved backend architecture supplement is documented in [PRD_SUPABASE_BACKEND_AMENDMENT.md](PRD_SUPABASE_BACKEND_AMENDMENT.md). [PRD.md](PRD.md) remains unchanged and immutable.
