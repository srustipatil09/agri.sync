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
