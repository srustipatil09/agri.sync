# TESTING.md

## Test policy
All cases below are planned, not executed. Use browser manual tests and TypeScript calculation checks with approved tools; test runner TBD. Record input, expected, actual, pass/fail, owner and evidence. Use labelled fixtures for deterministic tests and genuine historical data for forecasting acceptance.

| PRD ID | Test steps | Expected |
|---|---|---|
| AC01 | Load verified dataset, switch markets | Real price/arrival trends, source and dates |
| AC02 | Supply missing, duplicate, negative or mismatched grade records | Clear validation; no fabricated data; consistent duplicate handling |
| AC03 | Generate forecasts per market | Seven daily calculated prices and nonnegative arrivals; cumulative sum correct |
| AC04 | Run chronological training/validation/held-out evaluation | Actual metrics, baseline comparison, no leakage; selection on validation |
| AC05 | Load stale observations | Actual forecast dates, warning; no live claim |
| AC06 | Test 20%, 10%, below 10% movement and missing data | High, Moderate, Low, Unavailable respectively |
| AC07 | Supply 120, demand 100 T | Surplus 20 T |
| AC08 | Supply 80, demand 100 T | Shortage 20 T |
| AC09 | Equal supply/demand | Balanced |
| AC10 | Clear demand | Unavailable, not zero |
| AC11 | Enter negative or invalid quantity/date | Reject; no crash |
| AC12 | Allocate default 100 T | 40/35/25 T; zero unallocated |
| AC13 | Increase available supply to 120 T | 20 T unallocated with same capacities |
| AC14 | Confirm A 15 T in Bengaluru | 25 T remaining; confirm B 20 T → 5 T; C gets at most 5 T there |
| AC15 | Cancel A commitment | Restore 15 T capacity; recalculate pending |
| AC16 | Attempt excess commitment/inaccessible market | Reject; no negative capacity |
| AC17 | Reduce demand below confirmed supply | Flag infeasible commitments; no new excess |
| AC18 | Run prediction-only default | 60 T surplus, 60 T shortage |
| AC19 | Run coordinated default | Zero surplus/shortage |
| AC20 | Change quantities, demand, costs and prices | Recalculate all scenario metrics, no fixed ranking/denominator |
| AC21 | Set remaining demand to zero | No additional allocation; fulfilment unavailable |
| AC22 | Confirm/cancel then open advisory | Current group rows, status, quantities, risk and unresolved produce |
| AC23 | Reset simulator then global demo | Simulator reset isolated; global reset restores all initial session inputs |
| AC24 | Open deployed URL | Dashboard directly, no login |
| AC25 | Test mobile/tablet/desktop and keyboard | Navigation, forms, tables and labels usable |
| AC26 | Inspect build/network and measure timings | No secrets; load <3s, forecast <5s, allocation/sim <1s targets measured |
| AC27 | Time full demo | Complete within 3 minutes |

## Additional invariants and integration
- Missing supply or demand is unavailable; reject NaN/infinite/negative values. Match commodity, period and units. Test fractional quantities and conservation (sent + unallocated = available; sold + unsold = sent).
- Confirm a partially allocated group; remainder stays uncommitted/unallocated. Test group editing/removal with commitments; reject invalid changes. Pending recommendations do not reduce confirmed capacity; temporary capacity prevents overbooking.
- Verify external supply is not double-counted with total arrivals. Compare simulator from same zero-commitment baseline; changes must not alter real history or advisory session.
- Default fixture: A/B/C/D/E = 15/20/10/30/25 T; market prices 30/26/24 ₹/kg; external supply 60/45/25 T; demand 100/80/50 T; transport 2/1.5/1 ₹/kg. All accessible; other costs zero. Simulated only.

| Expected default metric | Conventional | Prediction-only | Coordinated |
|---|---:|---:|---:|
| Market splits T | 45/30/25 | 100/0/0 | 40/35/25 |
| Surplus / shortage T | 5/5 | 60/60 | 0/0 |
| Fulfilment | 95% | 40% | 100% |
| Oversaturated markets | 1 | 1 | 0 |
| Unsold / unallocated T | 5/0 | 60/0 | 0/0 |
| Net revenue | ₹24,20,000 | ₹10,00,000 | ₹25,52,500 |

## API and security tests
No HTTP API, database or auth contracts exist for MVP; endpoint/auth/schema tests not applicable. Test static dataset asset load success, missing/corrupt file, offline/local backup and no external API calls or exposed secrets. Check no private farmer data and no unsafe HTML injection. Do not claim API tests passed when not applicable.

## Supabase verification additions

- Verify anonymous sign-in creates an authenticated session and restores it from browser storage.
- Verify unauthenticated reads and writes are denied by RLS.
- Verify demand-estimate writes are owner-scoped and duplicate owner-period-market rows are rejected.
- Verify direct commitment and commitment-split table writes are denied; confirmation/cancellation must use RPC functions.
- Verify 40/25/5 tonne capacity transitions and revision/cancellation restoration.
- Verify simultaneous 25-tonne commitments against one 40-tonne capacity allow exactly one confirmation.
- Verify seed observations and forecast points carry explicit `Simulated` provenance and do not present mock data as verified historical data.

## Responsive and design tests
At <768px, 768–1023px and ≥1024px check drawer/sidebar, chart readability, table overflow, focus, labels, text-based risk and reduced motion. Compare exact Stitch tokens and five layouts; visual conflicts C07/C08 require approval. Check loading/empty/error states and truthful historical vs simulated labels.

## Three-minute live demo test (PRD §9)
| Time | Action | Pass condition |
|---|---|---|
| 0:00–0:25 | Open dashboard; show real data provenance | No login; genuine dates/source |
| 0:25–0:55 | Show seven-day price/arrival forecast and evaluation | Calculated forecasts and actual metrics |
| 0:55–1:20 | Show volatility and mismatch | Correct warnings and gap |
| 1:20–1:45 | Load prefilled groups; allocate | 100 T distributed 40/35/25 |
| 1:45–2:10 | Confirm A then B; inspect C | 40→25→5 T capacity, C split |
| 2:10–2:50 | Compare three scenarios; change supply to 120 T | 60 T vs zero surplus baseline; 20 T unallocated after change |
| 2:50–3:00 | Open advisory | Current recommendations and limitations |

Reset before rehearsal. Optional storage: capacity/shelf-life/cost constraints; Kannada: numerical parity and reviewed translation, only if implemented. Definition of done: all mandatory tests executed successfully, deployed build and timed rehearsal; unexecuted tests never reported passed.
