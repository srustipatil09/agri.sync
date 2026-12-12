# AGENTS.md

## Mandatory agent protocol
1. Read all nine Markdown files and the original five Stitch HTML references before coding. PRD.md is immutable; report conflicts rather than editing it. DESIGN_SYSTEM.md locks visuals, not prototype data or algorithms.
2. Inspect repository, manifest, lockfile and environment. Report missing information as TBD. Present a phase plan and wait for team approval before implementing. Do not install unapproved packages or add backend/auth/API services.
3. Work only on assigned TASKS.md phase. Build UI with explicitly labelled mock fixtures first, then wire verified static data and TypeScript engines; no APIs are required. Never present mock observations or metrics as genuine.
4. Preserve exact Stitch palette, typography, spacing, radii, controls and five-screen shell. Do not add screens or silently invent missing controls; seek approval for gaps below.
5. Keep logic modular and shared; avoid unsafe HTML injection, secrets, private data and scope creep. No hardcoded calculated outputs, no external AI API, no fabricated data, no causal impact claims.
6. Verify each completed task against PRD and TESTING.md; report actual commands, results, failures and unexecuted tests. Stop at phase boundary, summarize changes and wait for approval. No production deployment without team approval.

## Documentation consistency audit (separate from unchanged PRD)
| Check | Result |
|---|---|
| PRD integrity | Uploaded PRD and Stitch-embedded PRD are byte-identical; copied unchanged as PRD.md |
| Stack | All docs use approved seven technologies; Supabase unused; package versions TBD |
| Feature scope | FR01–12 mapped; storage supporting, Kannada optional; no extra screens |
| Database/API | Neither required; no schema or API contracts invented |
| Authentication | Direct dashboard, no login; matches Stitch shell |
| UI | All five screen names match; functional and visual gaps below remain unresolved |
| Team | Four proposed owners match PRD; names/skills TBD |
| Deployment | GitHub/Vercel static build only; no additional hosting |

### Critical unresolved conflicts and missing information — obtain approval before affected implementation
| ID | Finding | Proposed action (not approved amendment) |
|---|---|---|
| C01 | Stitch Market Intelligence hardcodes 14 observations per market, claims 730 daily observations, zero missing, AGMARKNET/data.gov.in provenance and Dec 2026 dates; ZIP contains no real dataset | Verify genuine price/arrival sources by hour 2; replace all claims with measured data; label mocks |
| C02 | Prediction screen hardcodes FC_DATA, MAE/RMSE, directional accuracy, baseline, dates and SVG; no actual model or daily arrival chart | Bind genuine forecasts/evaluation and seek approval for missing daily arrival display; no fabricated accuracy |
| C03 | Allocation prototype has name/quantity/preference only; no edit/remove, dates, accessibility, cost/external supply inputs or partial commitment revision; fixed capacities and market ranking; confirmed partial groups can lose unallocated remainder | Approve required controls within existing layout; implement PRD logic, stable order and dynamic constraints |
| C04 | Simulator only edits total supply; fixed capacities/prices/costs and highest-price destination; conventional rounding can violate conservation; fixed denominator 100; static badges | Approve missing scenario controls and group distribution rule; compute all metrics and badges dynamically, handle zero capacity |
| C05 | Advisory uses independent static rows, dates, risks and totals; no live shared commitment state/status column; Kannada toggle present despite optional priority | Bind shared state; approve status placement; defer Kannada unless core complete |
| C06 | Standalone HTML pages have local state/reset handlers; not a shared React session | Implement common React state and reset as PRD requires; keep simulator reset separate |
| C07 | Design prose says 1280px canvas and 12px vertical table padding; actual markup max-w-6xl (1152px default) and 8px table padding; referenced components/ sticker sheets absent | Confirm which source takes precedence; no invented components |
| C08 | Export references Tailwind CDN plugins, Google Fonts and Material Symbols; exact package versions/assets not supplied | Approve asset delivery and any essential dependencies before use; no CDN prototype scripts in production |
| C09 | Forecast and mismatch sample periods differ from allocation scenario; actual selling dates and mapping from daily forecasts to planning-period price/supply not specified | Agree period mapping and label operational simulation separately |
| C10 | Dataset IDs, market/grade, date coverage, minimum samples, model selection, risk combination, demand/external supply source, tie-break and team names remain TBD | Resolve in setup/contracts/evaluation gates; disclose unresolved data limitations |
| C11 | Stitch contains a Live view-state label despite historical/stale data policy; source labels and advisory claims are static | Approve truthful state wording and bind provenance; no claim of live data |

No PRD amendment has been applied. Proposed amendments, if needed, require explicit approval; no claim of 100% resolved design/functional consistency until C01–C11 are addressed. Historical data is the critical blocker. Prototype arithmetic and PRD default revenue figures agree (₹24,20,000 / ₹10,00,000 / ₹25,52,500). No application code, tests or deployment were executed during documentation creation.

## Supabase implementation update

The MVP may now use Supabase PostgreSQL and Anonymous Auth. Supabase is persistent application infrastructure, not a UI redesign or new screen.

- Mock fixtures remain explicitly simulated and must not be presented as verified market observations.
- Browser code uses only `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
- Service-role credentials are prohibited in browser/Vite configuration.
- RLS isolates session-owned demand, groups, commitments, recommendations, advisory, and simulator records.
- Commitment writes use the database RPC functions and remain subject to row locks and capacity checks.
