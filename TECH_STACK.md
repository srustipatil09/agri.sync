# TECH_STACK.md

## Approved stack (PRD §13)
| Technology | Package identity / exact version | Role |
|---|---|---|
| React | `react`, `react-dom`; versions TBD | UI and shared session state |
| Vite | `vite`; version TBD | Development/build |
| TypeScript | `typescript`; version TBD | Typed contracts and calculation engines |
| Tailwind CSS | `tailwindcss`; version TBD | Stitch tokens and responsive styles |
| Supabase PostgreSQL + Auth | `@supabase/supabase-js`; version TBD by compatible package update | Persistent database, anonymous auth, RLS, RPC |
| GitHub | Service, no application package | Version control |
| Vercel | Service, no application package required | Static website hosting |

Package names above identify the core technologies, not installed packages. No manifest or lockfile was supplied. Runtime, package manager, React/Vite integration, type declarations, Tailwind integration and exact compatible versions are TBD after inspection; obtain approval before adding dependencies. No charting, routing, testing, ML, backend or translation package is approved. Browser-native SVG and React state are sufficient in principle; implementation details TBD.

## Stitch export dependencies — not automatically approved
All five HTML files reference `https://cdn.tailwindcss.com?plugins=forms,container-queries`, Google Fonts (Plus Jakarta Sans 500/600/700, Instrument Sans 400/500/600/700, Red Hat Mono 500), and Material Symbols Outlined (weight 100–700, fill 0–1). These are source design references, not approved runtime dependencies. Confirm font/icon asset delivery and whether any Tailwind plugins are essential; do not copy CDN scripts or install plugins without approval. Use approved local Tailwind build. Exact font files/versions and offline availability TBD.

## Data and execution
Verified static CSV/JSON, TypeScript calculations in browser, React session state. No server, database, auth, API endpoints, credentials or external AI calls for MVP. Candidate data sources AGMARKNET/data.gov.in; exact datasets TBD. See ARCHITECTURE.md and AGENTS.md.
