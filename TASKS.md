# TASKS.md

## Four parallel owners (proposed; confirm names at hour 0)
A — Member 1: Frontend/UI, dashboard and visualization. B — Member 2: Data/AI forecasting (client-side, no backend/DB). C — Member 3: Risk, mismatch, allocation and simulator logic. D — Member 4: FPO/advisory UI, integration, testing and deployment. All share PRD and Stitch reference; no extra backend track.

| Hours | Track A | Track B | Track C | Track D | Integration gate |
|---|---|---|---|---|---|
| 0–2 | [ ] Inspect Stitch, resolve visual gaps, plan shell | [ ] Verify genuine price/arrival sources and units | [ ] Review formulas, constraints, fixture | [ ] Inspect repo/runtime/manifest, confirm owners, approve dependencies and setup GitHub/Vite | Data verified or escalate; environment agreed; no code before approval |
| 2–5 | [ ] Shared shell, tabs, mock dashboard | [ ] Clean static dataset, provenance, shared contracts | [ ] Define demand/group/commitment contracts and test fixtures | [ ] Shared session/reset plan, mock FPO/advisory | Agree typed contracts; clean data; mock labels |
| 5–9 | [ ] Wire historical and forecast displays | [ ] Implement/evaluate seven-day price/arrival models | [ ] Implement risk and mismatch calculations | [ ] Integrate forecast states and validate forms | Real forecasts, baseline and held-out metrics |
| 9–12 | [ ] Risk/mismatch screen | [ ] Verify forecast leakage/freshness and data errors | [ ] Finish risk/mismatch and boundary tests | [ ] Demand inputs and integration | FR01–05 working |
| 12–16 | [ ] Allocation UI using Stitch patterns | [ ] Support forecast/period mapping | [ ] Greedy allocation, confirmation/cancel/revision | [ ] FPO group controls and shared state | 40→25→5 T feedback; quantity conservation |
| 16–19 | [ ] Simulator UI and comparison | [ ] Verify data/model display | [ ] Dynamic simulator and edge cases | [ ] Advisory binding, reset and end-to-end integration | All five screens complete |
| 19–21 | [ ] Responsive/keyboard/error states | [ ] Forecast validation and performance | [ ] Calculation and invariant tests | [ ] Execute mandatory TESTING.md cases, production build | Mandatory tests executed; defects tracked |
| 21–22 | [ ] Polish only | [ ] Fix critical defects | [ ] Optional storage only if core passes | [ ] Optional Kannada only if core passes; freeze | Feature freeze at 22 |
| 22–23 | [ ] Visual smoke check | [ ] Data smoke check | [ ] Logic smoke check | [ ] Verify Vercel deployment after approval | Production URL and local backup verified |
| 23–24 | [ ] Rehearse UI | [ ] Explain real data and model | [ ] Rehearse WOW and feedback | [ ] Time demo, record test results | Three-minute rehearsal |

## Gates and handoffs
- [ ] Hour 2: resolve AGENTS.md critical decisions; if genuine data unavailable, select alternative Karnataka markets with valid data or report mandatory blocker; never fabricate.
- [ ] Hour 5: freeze shared data contracts and ownership; integrate via GitHub with review, avoid overlapping edits.
- [ ] Hour 9: working forecasts; hour 12: risk/mismatch; hour 16: allocation; hour 19: full journey.
- [ ] Hour 21: mandatory test results; hour 22: freeze; hour 23: deployment; hour 24: demo.

Each owner reports completed checklist items, evidence, failures and blockers. Optional work cannot displace mandatory tasks. Actual branch names, package scripts and team identities TBD.

## Supabase persistence track

- [ ] Apply initial migration and seed migration in the target Supabase project.
- [ ] Complete market, forecast, demand, group, commitment, advisory, and simulator persistence wiring.
- [ ] Execute RLS, duplicate, capacity, concurrent-overbooking, reset, and browser smoke tests.
- [ ] Update Vercel environment variables only after local approval.
- [ ] Do not deploy until the complete local verification gate passes.
