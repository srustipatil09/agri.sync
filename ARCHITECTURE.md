# ARCHITECTURE.md

## Approved architecture
Static verified historical CSV/JSON → TypeScript validation → price/arrival forecasting and volatility → mismatch with demand inputs → collective allocation with external supply, groups, costs and commitments → simulator and advisory. Commitment changes feed back into allocation. React owns session state above all five screens; simulation uses isolated inputs and reset. Refresh/closure may discard state. No dedicated backend.

## Database, authentication and API contracts
| Area | MVP decision |
|---|---|
| Database schema / migrations / RLS | Not applicable: no persistent database |
| Supabase PostgreSQL / Auth | Approved but unused; separate approval needed for persistence |
| Authentication / demo account | None; direct dashboard access, anonymous groups |
| HTTP API endpoints | None required; static dataset loading only |
| API keys / secrets | None required; never expose credentials |

Do not invent database tables, API routes or auth flows. Exact static asset paths and module interfaces TBD after repository inspection.

## Logical entities (PRD §13; not database tables)
Market; HistoricalObservation; Forecast; ModelEvaluation; DemandEstimate; ExternalSupplyEstimate; FarmerGroup; AllocationRecommendation; SellingCommitment; SimulationScenario; Advisory. Exact fields/types/interfaces TBD at hour 2–5. Agree on market/commodity/grade/date or planning period, ₹/kg and tonnes, provenance, missing-value representation and confirmed vs pending state. No private identifiers. Keep simulated operational inputs separate from historical data.

## Engine contracts — conceptual, not API endpoints
| Module | Inputs | Outputs / constraints |
|---|---|---|
| Historical validation FR01 | Source observations, units, dates, grade | Valid normalized records, rejected/missing/duplicate flags, provenance; no fabricated rows |
| Forecast FR02–03 | Chronological valid observations | Seven daily price and nonnegative arrival forecasts, cumulative arrivals, actual dates, method, evaluation, uncertainty if supported |
| Risk FR04 | Positive latest price, forecast, historical changes | Max decline/increase, historical standard deviation, Low/Moderate/High/Unavailable; default threshold 20%, moderate ≥10%; explanatory arrival/mismatch indicators |
| Mismatch FR05 | Same-period expected supply and estimated demand | Gap = supply − demand; surplus=max(0,gap); shortage=max(0,−gap); missing demand unavailable |
| Group management FR06 | Anonymous quantities, dates, accessible markets, costs | Valid group state; confirmed and uncommitted quantities |
| Allocation FR07 | Groups, market prices, demand D, external supply S, commitments C | Remaining=max(0,D−S−C); feasible splits, unallocated, estimated returns, explanations |
| Simulator FR08 | Identical initial scenario inputs for all three strategies | Dynamic market supply, surplus/shortage, fulfilment, oversaturation, unsold/unallocated, net revenue |
| Advisory FR09 | Current allocation and risk state | Group-wise quantities, dates, prices, costs, returns, status, rationale, unresolved produce and limitations |

## Forecasting and evaluation
Implement candidate moving average/lightweight regression directly in TypeScript; compare price against last-observed baseline. Use chronological training, validation and held-out testing, select on validation and report held-out metrics. Multi-step forecasts must not consume future actual observations. MAE/RMSE/directional accuracy for price, MAE for arrivals; precision/recall only with enough events. Final method, minimum samples, split sizes and combined risk rules TBD. Forecast dates follow actual latest observation; stale data is not live. Do not equate arrivals with demand.

## Allocation and feedback
Use stable group order and deterministic greedy ranking by forecast price minus transport and other selling cost per kg. Allocate only to accessible markets within matching period and remaining capacity; decrement temporary capacity across pending groups. Exact tie-break TBD. Confirmed commitments deduct group availability and market capacity; cancel restores; revision revalidates. Flag commitments above revised demand; never silently delete. Pending recommendations are not commitments. Preserve unallocated quantities, including partial confirmations. External supply must be separately estimated; total arrival forecasts may include participating groups. Greedy is not globally optimal.

## Simulator
Conventional follows group preferences; prediction-only chooses highest-price accessible market; coordinated uses allocation engine. Total supply = external + sent. Saleable participating quantity = min(sent, initial remaining demand); unsold sent = sent − saleable; unallocated = available − sent. Net revenue = saleable tonnes × 1000 × price − costs for all sent tonnes × 1000. Fulfilment = total saleable / total initial remaining demand × 100, unavailable if zero. Preserve quantity conservation for fractional inputs; no hardcoded denominator or ranking. Prices held constant; no causal price-response model. Reset to original zero commitments independently of advisory state. Use PRD §9 fixture; treatment of additional supply when total changes TBD for group distribution.

## UI integration
Market Intelligence → Prediction and Risk → Collective Allocation → Impact Simulator → Advisory Summary. Shared session state and global reset; simulator reset isolated. Use DESIGN_SYSTEM.md. Historical/forecast/manual/estimated/simulated labels must remain visible. Optional storage and Kannada only after mandatory tests. Exact component/file structure TBD; no new screens or external services.

## Open architecture decisions
See AGENTS.md audit: missing real dataset, model choices, planning-period mapping, design gaps and dependencies. No implementation before relevant decisions are approved.

## Supabase persistence update

The browser uses `@supabase/supabase-js` with anonymous authentication. PostgreSQL persists planning periods, market periods, historical observations, forecasts, demand estimates, farmer groups, commitments, allocation recommendations, advisory outputs, and simulator runs. RLS limits session-owned writes; public reference data is read-only for authenticated sessions.

Commitment confirmation/cancellation is performed through `confirm_commitment` and `cancel_commitment` RPC functions that validate accessibility, supply, duplicate splits, and remaining market capacity within row locks. The existing deterministic TypeScript engines remain authoritative for UI calculations; Supabase stores inputs and results and enforces database integrity.
