# DEPLOYMENT.md

## Approved hosting
GitHub repository and Vercel static Vite deployment. React/TypeScript/Tailwind build. Supabase PostgreSQL/Auth approved but unused; no database provisioning, API routes, server or credentials needed.

## Prerequisites
Confirm repository access, runtime/package manager, manifest/lockfile, compatible versions and build scripts (TBD until inspection). Resolve AGENTS.md blockers. Verify static historical assets and provenance, no private data or secrets. Obtain team approval before deployment.

## Local verification
1. Install approved dependencies using confirmed package manager.
2. Run configured development script and mandatory tests in TESTING.md.
3. Run configured production build (e.g. `npm run build` only if npm/script confirmed). Vite default output `dist` is expected but verify actual configuration.
4. Run configured preview script (e.g. `npm run preview` if present). Verify all five screens, static assets, shared state and reset. Record actual results.

## GitHub → Vercel
1. Commit reviewed source, unchanged PRD.md, eight docs, verified static data and approved manifest/lockfile to the team repository. Exclude secrets and private data.
2. In Vercel import the GitHub repository with authorised access; select the team-approved branch and project root (TBD).
3. Select Vite framework preset. Confirm install/build commands from manifest and output directory from actual Vite config (default `dist`). Runtime version TBD. No environment variables required for approved MVP.
4. Deploy after team approval; inspect build logs and resolve failures without adding unapproved dependencies.
5. Open deployment URL; verify direct dashboard access, static data, all navigation, forecasts, allocation feedback, simulator and advisory. If URL-based navigation is selected later, verify refresh/deep links and approve any necessary Vercel rewrite; no router assumed.
6. Record URL, commit, build result, test evidence and deployment owner (all TBD until executed). Do not claim deployment success before verification.

## Demo backup and recovery
Keep a verified local production build and run local preview on the demo device; ensure static data works without external APIs. Font/icon offline availability remains TBD (AGENTS.md C08). If deployment fails, use last verified build or local preview; revert to reviewed GitHub commit with team approval. Freeze features at hour 22, verify Vercel by hour 23, rehearse by hour 24.

## Post-deployment checks
No login; no Supabase requests; no exposed keys; real provenance; actual forecast dates; dynamic 100/120 T scenario; shared advisory; responsive layout; three-minute rehearsal. Deployment and tests have not yet been executed.

## Supabase configuration checklist

1. Apply all migrations under `supabase/migrations/` before enabling database-backed operation.
2. Enable Supabase Anonymous Sign-In.
3. Set browser-safe `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in local and Vercel environments.
4. Never configure or expose a Supabase service-role key in Vite or Vercel browser variables.
5. Re-run RLS, duplicate, and concurrent commitment tests after migration changes.
6. Verify seed observations and forecast points explicitly carry `Simulated` provenance before demo use.
