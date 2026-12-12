# KrishiMitra — Product Requirements Document

Version 1.0 | 24-hour hackathon | Team of four

## 1. Product overview

**Official problem statement:** Agricultural Supply-Demand Mismatch & Price Volatility Prediction Engine.

KrishiMitra is a responsive agricultural market intelligence website that forecasts prices and market arrivals, detects potential supply-demand mismatches and volatility risks, and coordinates selling recommendations based on remaining market demand and confirmed commitments.

**Unique value proposition:** Predict market imbalances and account for additional imbalances that could arise when multiple farmers follow the same recommendations. Commercial uniqueness is not established.

## 2. Problem statement

Seasonal production, uncertain demand, weather variability and perishability contribute to agricultural supply-demand imbalances and price fluctuations. Farmers may struggle to anticipate market conditions, potentially resulting in distress selling, unsold produce and unstable incomes. Similar selling decisions may further concentrate supply in particular markets; the severity of this effect requires validation.

## 3. Product objectives

- Display genuine historical prices and arrivals with provenance.
- Generate seven-day price and arrival forecasts and evaluate historical accuracy.
- Identify volatility risks, expected surpluses and shortages.
- Coordinate selling quantities across markets and update recommendations after commitments.
- Demonstrate recommendation-induced saturation through dynamic scenario comparisons.
- Provide a consolidated actionable advisory within a three-minute demo.

## 4. Target audience

Primary users: FPO representatives and agricultural cooperatives. Primary beneficiaries: farmers, particularly small and marginal farmers. Secondary users: mandi operators, traders and wholesalers.

FPO-assisted access is a product assumption, not a validated user preference. No primary interviews or surveys have been conducted. Reliable demand data, local pain-point severity and adoption require validation.

## 5. User stories

| ID | As an FPO representative, I want to… | Priority |
|---|---|---|
| US01 | Compare historical prices and arrivals to understand market trends | Mandatory |
| US02 | View seven-day price and arrival forecasts to plan sales | Mandatory |
| US03 | Identify price volatility and crash risks | Mandatory |
| US04 | Enter demand estimates and identify surplus or shortage | Mandatory |
| US05 | Enter farmer group quantities, dates, accessible markets and costs | Mandatory |
| US06 | Receive capacity-constrained collective allocations | Mandatory |
| US07 | Confirm, revise or cancel commitments and see updated recommendations | Mandatory |
| US08 | Compare independent and coordinated selling scenarios | Mandatory |
| US09 | Identify unallocated produce and review a consolidated advisory | Mandatory |
| US10 | Understand data sources, forecast accuracy and assumptions | Mandatory |
| US11 | Evaluate conditional storage alternatives | Supporting |
| US12 | View a Kannada advisory | Optional |

## 6. Functional requirements

### FR01 — Historical market intelligence

Load verified historical tomato prices and arrivals for three Karnataka markets, preferably Bengaluru, Mysuru and Hubballi. Candidate sources: AGMARKNET and data.gov.in; exact datasets and coverage are TBD. Prefer 2–3 years of observations. Show historical charts, comparison tables, source, observation dates and freshness. Normalize prices to ₹/kg and quantities to tonnes. Reject invalid negative values, handle duplicates consistently, preserve commodity grade/variety and distinguish missing values from zero. Do not fabricate observations.

### FR02 — Price forecasting

Generate seven daily predictions per market directly in TypeScript from real historical observations. Candidate methods: moving average and lightweight regression using lagged prices, arrivals and seasonal indicators. Compare against last-observed-price baseline. Use chronological training, validation and held-out testing; avoid future-data leakage. Report MAE, RMSE and directional accuracy where available. Select the method using validation performance and report held-out results. Show actual forecast dates, historical versus forecast values, method and uncertainty estimates when supported by errors. If data is stale, do not call forecasts live. Insufficient data must produce an unavailable state. Final algorithm and minimum sample size are TBD.

### FR03 — Arrival forecasting

Generate seven daily non-negative arrival predictions from genuine historical arrivals, using moving averages or lightweight regression in TypeScript. Display daily and cumulative tonnes, unusual arrival patterns and historical evaluation MAE. Arrivals represent supply reaching a market, not demand or total production. Missing arrival data must not be fabricated.

### FR04 — Volatility and early warnings

Calculate daily percentage price changes and their standard deviation. Calculate maximum predicted decline and increase relative to the latest observed positive price. Default significant-change threshold: 20% (proposed configuration, not an industry standard). High risk: movement reaches threshold; Moderate: at least half threshold; Low: below half; Unavailable: insufficient data. Show historical volatility, arrival anomalies and mismatch as explanatory indicators. Combined risk rules are TBD. Evaluate warning precision and recall if enough historical events exist. Do not present rule-based risk as a calibrated probability.

### FR05 — Supply-demand mismatch

Accept manually entered buyer/FPO demand estimates or explicitly labelled simulated demand. Compare quantities for the same market, commodity and period.

- Gap = expected supply − estimated demand.
- Surplus = max(0, gap).
- Shortage = max(0, −gap).
- Positive gap: surplus; negative: shortage; zero: balanced.

Recalculate when inputs change. Missing demand produces an unavailable state, not zero. Historical arrivals must never be presented as verified demand.

### FR06 — FPO produce management

Allow anonymous farmer groups to be added, edited and removed. Record available tonnes, selling date, accessible markets, estimated transportation and other selling costs, confirmed and uncommitted quantities. Validate dates and non-negative quantities. Prevent commitments exceeding group supply. Pre-fill demo groups; no individual farmer registration.

### FR07 — Collective allocation and feedback-aware recommendations

Remaining demand = max(0, D − S − C), where D is estimated total demand, S is expected external supply and C is confirmed participating supply. Total arrival forecasts may include participating produce; do not automatically treat them as external supply. Use separately entered external supply estimates and disclose assumptions.

Estimated net return per kg = forecast price − transportation cost − other selling costs.

Use deterministic capacity-constrained greedy allocation in TypeScript: rank feasible markets by estimated net return, allocate available produce within remaining capacity, decrement temporary capacity for subsequent groups and show unallocated quantities. Use a stable group order. Greedy allocation does not guarantee a global optimum. Confirmed commitments reduce group availability and market remaining demand; cancellation restores capacity. Recalculate uncommitted recommendations after changes. Flag commitments that exceed revised demand. Never double-count commitments or treat pending recommendations as confirmed. Respect accessible markets and matching selling periods. Explain each recommendation.

### FR08 — WOW feature: Recommendation-Induced Market Saturation Simulator

Compare conventional preferences, independent highest-price selling and KrishiMitra coordinated allocation using identical initial conditions. Dynamically calculate market supply, surplus, shortage, oversaturated markets, demand fulfilment, unallocated and estimated unsold produce, and net selling revenue. Allow input changes and reset.

Total supply = external supply + participating produce sent. Saleable participating quantity = min(quantity sent, initial remaining demand). Net revenue = saleable kg × forecast price − transportation and other selling costs for all produce sent. Remaining demand fulfilment = saleable participating quantity / initial remaining demand × 100; unavailable if denominator is zero. Unallocated produce is not the same as produce sent but unsold.

Prices remain constant across simulated scenarios. No causal price-response model is included; simulated mismatch reductions are not proof of actual price stabilisation or income gains.

### FR09 — Consolidated advisory dashboard

Show group, commodity, market, quantity, selling date, expected price, costs, estimated net return, risk, commitment status, recommendation rationale and unresolved produce. Include demand and forecast limitations. Update with current allocation state. Dashboard is the mandatory output; file export is deferred.

### FR10 — Conditional storage (supporting)

Only after mandatory features pass: accept storage capacity, cost, remaining shelf life and deterioration assumptions. Compare conditional future selling opportunities against immediate options. Do not exceed capacity or shelf life; no guaranteed availability or booking.

### FR11 — Kannada advisory (optional)

Use predefined Kannada templates with the same quantities, prices and warnings as the English advisory. Review translation accuracy. No external AI service.

### FR12 — Authentication and demo access

No authentication or registration for MVP. Open directly to dashboard with anonymous pre-filled demo data. Maintain session state across screens and provide reset. Inform users that refresh or closure may discard changes. No private farmer data. Supabase Auth and PostgreSQL are approved but not required; persistent multi-user functionality requires separate approval.

## 7. Non-functional requirements

| Area | Requirement |
|---|---|
| Performance | Target initial load under 3 seconds, forecasts under 5 seconds, allocation/simulation updates under 1 second; test before claiming compliance |
| Usability | Clear navigation, units, input errors and explanations; three-minute primary demo |
| Accessibility | Responsive desktop/mobile layout, readable contrast, keyboard access, labels and text-based risk indicators |
| Reliability | Deterministic calculations, quantity conservation, missing-data states and local demo backup |
| Privacy | Anonymous demo data, no exposed credentials or private information |
| Transparency | Distinguish historical, forecast, estimated, manual and simulated data; disclose provenance and limitations |
| Maintainability | Modular TypeScript logic, shared data contracts, reusable React components and GitHub version control |

## 8. Application screens

| Screen | Required components and actions |
|---|---|
| Market Intelligence | Market selector, historical price/arrival charts, latest observations, comparison table, source and freshness |
| Prediction and Risk | Seven-day forecasts, model evaluation, risk indicators, demand inputs and mismatch results |
| Collective Allocation | Group forms, accessibility/cost inputs, external supply, remaining demand, allocation results, confirm/cancel commitments |
| Impact Simulator | Editable scenario inputs, three scenario comparisons, surplus/shortage and revenue metrics, reset and simulation disclaimer |
| Advisory Summary | Group-wise recommendations, dates, quantities, prices, costs, risk, commitments and unresolved produce |

All screens must handle missing, invalid or unavailable data. Preserve active session state during navigation. No login or unrelated landing page.

## 9. Demo-ready user flows

Use real historical observations for forecasting and clearly separate the following simulated operational scenario. All quantities refer to one common planning period.

| Market | Illustrative price ₹/kg | External supply T | Demand T | Remaining demand T | Transport ₹/kg |
|---|---:|---:|---:|---:|---:|
| Bengaluru | 30 | 60 | 100 | 40 | 2 |
| Mysuru | 26 | 45 | 80 | 35 | 1.5 |
| Hubballi | 24 | 25 | 50 | 25 | 1 |

| Group | Available T | Preferred market |
|---|---:|---|
| A | 15 | Bengaluru |
| B | 20 | Bengaluru |
| C | 10 | Bengaluru |
| D | 30 | Mysuru |
| E | 25 | Hubballi |

All groups can access all three markets; other selling costs are assumed zero. Prices and costs are illustrative, not actual forecasts or verified rates.

### Feedback demonstration

Confirm A's 15 T in Bengaluru: capacity falls from 40 to 25 T. Confirm B's 20 T: capacity falls to 5 T. Group C has 10 T; allocate at most 5 T to Bengaluru and the remaining 5 T to another feasible market. Recalculate other pending recommendations.

### Simulator expected outputs

| Metric | Conventional | Prediction-only | KrishiMitra |
|---|---:|---:|---:|
| Bengaluru allocation T | 45 | 100 | 40 |
| Mysuru allocation T | 30 | 0 | 35 |
| Hubballi allocation T | 25 | 0 | 25 |
| Additional surplus T | 5 | 60 | 0 |
| Remaining shortage T | 5 | 60 | 0 |
| Remaining demand fulfilled | 95% | 40% | 100% |
| Oversaturated markets | 1 | 1 | 0 |
| Unallocated T | 0 | 0 | 0 |
| Estimated unsold T | 5 | 60 | 0 |
| Estimated net revenue | ₹24,20,000 | ₹10,00,000 | ₹25,52,500 |

Calculate outputs dynamically; do not hardcode results. Increasing available supply to 120 T with unchanged demand should leave 20 T unallocated in the coordinated scenario. Reset simulator to original zero-commitment inputs for fair comparison.

### Three-minute demonstration

| Time | Action |
|---|---|
| 0:00–0:25 | Open dashboard and show real data provenance |
| 0:25–0:55 | Show price and arrival forecasts and evaluation |
| 0:55–1:20 | Show volatility and mismatch |
| 1:20–1:45 | Load groups and generate allocations |
| 1:45–2:10 | Confirm commitments and show feedback |
| 2:10–2:50 | Compare scenarios and change available supply |
| 2:50–3:00 | Show consolidated advisory |

## 10. Acceptance criteria

| ID | Test | Expected outcome |
|---|---|---|
| AC01 | Load genuine historical data | Price/arrival trends and provenance visible |
| AC02 | Missing/invalid data | Clear error; no fabricated values |
| AC03 | Generate forecasts | Seven calculated daily price and non-negative arrival predictions |
| AC04 | Historical evaluation | Actual held-out metrics and baseline comparison |
| AC05 | Stale dataset | Actual forecast dates and warning |
| AC06 | Predicted 20% movement | High risk at default threshold |
| AC07 | Supply 120 T, demand 100 T | Surplus 20 T |
| AC08 | Supply 80 T, demand 100 T | Shortage 20 T |
| AC09 | Equal supply and demand | Balanced |
| AC10 | Missing demand | Unavailable |
| AC11 | Negative quantity | Validation error |
| AC12 | Allocate 100 T to capacities 40/35/25 T | All allocated without exceeding capacities |
| AC13 | Allocate 120 T to capacity 100 T | 20 T unallocated |
| AC14 | Confirm 15 T against 40 T | 25 T remaining |
| AC15 | Cancel commitment | Capacity restored |
| AC16 | Excess commitment or inaccessible market | Reject invalid allocation |
| AC17 | Demand reduced below commitments | Flag infeasible commitments |
| AC18 | Prediction-only scenario | 60 T surplus and 60 T shortage |
| AC19 | Coordinated default scenario | Zero surplus and shortage |
| AC20 | Change simulation inputs | Recalculate outputs |
| AC21 | Zero remaining demand | No additional allocation; fulfilment unavailable |
| AC22 | Open advisory | Current recommendations and status visible |
| AC23 | Reset demo | Initial state restored |
| AC24 | Open deployed site | No login required |
| AC25 | Desktop/mobile and keyboard tests | Essential workflow usable |
| AC26 | Security and performance checks | No exposed secrets; measured timings |
| AC27 | Three-minute rehearsal | Complete primary workflow |

Definition of done: genuine data and calculated forecasts, functional risk/mismatch, allocation and feedback, dynamic simulator, advisory, executed mandatory tests, working deployment and rehearsed demo. Unexecuted tests must not be reported as passed.

## 11. MVP scope

Mandatory: real historical prices and arrivals, seven-day forecasting, volatility risk, mismatch detection, FPO group workflow, collective allocation, feedback-aware commitments, impact simulator, advisory, pre-filled demo and responsive website.

Supporting: conditional storage. Optional: Kannada advisory. One crop (tomato), three Karnataka markets subject to data availability, one FPO session, manual/simulated demand, no hardware, no authentication or persistent database.

## 12. Out-of-scope traps

IoT, satellite imagery, deep learning, nationwide/multi-crop coverage, cultivation planning, automated harvesting, warehouse booking, marketplace, payments, blockchain, voice chatbot, external AI APIs, native mobile app, complex authentication, multi-FPO live coordination, buyer transactions, complex exports and causal market price control. Do not guarantee selling prices, farmer profits or real-world impact.

## 13. Development constraints and architecture

| Approved technology | Responsibility |
|---|---|
| React | UI and session state |
| Vite | Development and build |
| TypeScript | Data validation, forecasting, risk, mismatch, allocation and simulation |
| Tailwind CSS | Responsive styling |
| Supabase PostgreSQL + Auth | Approved, unused unless persistence/authentication becomes necessary |
| GitHub | Version control |
| Vercel | Deployment |

No additional technologies or dependencies are assumed installed. Any required unapproved dependency is TBD and requires clarification. Exact versions TBD. No dedicated backend. Bundle cleaned static CSV/JSON historical data. Use React state for session data; isolate simulation inputs from historical records.

Architecture: historical data → validation → price/arrival forecasts and risk → mismatch (demand inputs) → collective allocation (groups, costs, external supply, commitments) → simulator and advisory. Commitment changes feed back into remaining demand and allocation.

Logical entities: Market, HistoricalObservation, Forecast, ModelEvaluation, DemandEstimate, ExternalSupplyEstimate, FarmerGroup, AllocationRecommendation, SellingCommitment, SimulationScenario, Advisory. Exact interfaces TBD.

### Team and milestones

| Member | Proposed responsibility |
|---|---|
| 1 | UI, dashboard and visualisation |
| 2 | Data collection, cleaning, forecasting and evaluation |
| 3 | Risk, mismatch, allocation and simulator |
| 4 | FPO workflow, advisory, integration, testing and deployment |

| Hours | Deliverable |
|---|---|
| 0–2 | Verify real price/arrival data, scope, repository and environment |
| 2–5 | Clean data, shared contracts, dashboard structure |
| 5–9 | Working forecasts and evaluation |
| 9–12 | Risk and mismatch |
| 12–16 | Allocation and commitments |
| 16–19 | Simulator and end-to-end integration |
| 19–21 | Mandatory testing and refinement |
| 21–22 | Optional features only if core is stable; feature freeze |
| 22–23 | Verify Vercel deployment |
| 23–24 | Rehearse demo and backup |

### Risks and unresolved decisions

| Risk / decision | Mitigation / status |
|---|---|
| Historical price and arrival availability | Critical; verify in first two hours; select alternative markets if necessary; never fabricate |
| Reliable demand and external supply | Unconfirmed; explicit manual or simulated estimates |
| Forecast performance | Compare baseline; chronological evaluation; disclose limitations |
| Double-counted supply | Separate external supply, confirmed commitments and pending allocations |
| Greedy allocation limitations | Test constraints; do not claim global optimality |
| Forecast price changes after allocation | Fixed-price simulation only; no causal claims |
| Scope and integration | Shared contracts, early integration, optional features deferred |
| User adoption and novelty | Unvalidated; avoid unsupported claims |
| Deployment | Early deployment and local backup |
| Dataset identifiers, grade, date range, minimum sample size | TBD after data verification |
| Final forecasting methods and combined risk rules | TBD after evaluation |
| Dependencies and package versions | TBD; no unapproved additions |
| Team assignments | Proposed; confirm based on skills |

**Feasibility:** A functional proof of concept is achievable in 24 hours only if genuine historical data is obtained early and the team keeps the forecasting and UI lightweight. Actual farmer income improvement, price stabilisation, demand accuracy and commercial uniqueness are not established. No production-ready or multi-user system is promised.
