# KrishiMitra Supabase Backend Amendment

Status: Approved backend architecture supplement to PRD.md  
PRD.md: Retained unchanged and immutable.

## Architecture amendment

The implemented MVP remains a static React/Vite/Tailwind frontend. Supabase PostgreSQL now provides persistent application storage and Supabase Anonymous Auth provides one isolated browser session.

No UI screen is added or redesigned. Persistent data is used by the existing five-screen shell and existing TypeScript calculation engines.

## Persistent entities

- Markets
- Planning periods
- Market periods
- Historical observations
- Forecast runs
- Forecast points
- Demand estimates
- Farmer groups
- Group accessible markets
- Commitments
- Commitment splits
- Allocation recommendations
- Advisory outputs
- Simulator runs
- Simulator metrics

## Security and integrity

- Browser configuration uses only `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
- Service-role credentials are prohibited from browser/Vite configuration.
- Row Level Security isolates session-owned data.
- Public market, planning-period, observation, and forecast reads remain authenticated-read-only.
- Commitment confirmation/cancellation are database RPC operations.
- Market-period row locks and confirmed split sums prevent concurrent overbooking.
- Duplicate observation, demand, split, recommendation, and advisory records are prevented where applicable.
- Seed data is explicitly `Simulated` and must not be presented as genuine agricultural observations.

## Provenance

`Historical`, `Forecast`, `Manual`, and `Simulated` provenance remains visible in the UI and database. Supabase mock seed records do not establish real market provenance.

## Reset behavior

The existing global reset restores baseline UI state. Persistent session-owned records may be reset by deleting or restoring them through owner-scoped application operations. Refresh and browser-session behavior remains subject to Supabase Anonymous Auth session persistence.

## Deployment

Vercel deployment remains unchanged in framework and output. Supabase environment variables must be configured in Vercel before database-backed production operation. Live deployment requires separate approval.
