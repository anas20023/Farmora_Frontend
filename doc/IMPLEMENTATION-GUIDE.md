# Frontend implementation guide — existing Next.js + HeroUI app

Do not scaffold a replacement app. Inspect actual repository, supplied manifest and lockfile. Use Next.js App Router, TypeScript, HeroUI, Tailwind v4, lucide/react-icons, react-hot-toast, Better Auth, Kysely/pg, Nodemailer. No shadcn, mandatory query library or ML pages.

## Step 0 — Foundation

1. Run `npm ci` if lockfile exists (otherwise `npm install`), `npm run dev`, `npm run lint`, `npx tsc --noEmit`, `npm run build`. Record failures. Versions supplied by user; resolve any actual incompatibilities without arbitrary upgrades.
2. Inspect `src/app`, root layout, global stylesheet and existing HeroUI setup. Use existing conventions; configure HeroUI styles following installed version; create responsive public and dashboard layouts, status, skeleton, empty/error components.
3. Implement Better Auth server config and handler, Kysely/pg identity tables, email recovery and session checks. Read [AUTH-INTEGRATION.md](../shared/AUTH-INTEGRATION.md). Add `jose` frontend dependency only for proposed BFF signing; keep server-only imports.
4. Set private `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `BACKEND_API_URL`, `INTERNAL_JWT_SECRET`, issuer/audience and SMTP settings. Never use `NEXT_PUBLIC_` for secrets. Verify local session/logout and backend connection.
5. Build BFF route handler with allowlisted domain paths/methods, session validation and signed token; typed client calls same-origin BFF. Use `fetch` with no-store for private data; refetch after writes; use abortable hooks for dynamic lists. No direct browser DB calls.
6. Organize feature UI, hooks, api, types, schemas and tests in `src/features/<feature>/`; use role layouts under `src/app/{farmer,customer,admin}`. Shared UI in `src/components`, server-only auth/BFF in `src/lib/server`. Add test runner/Playwright only by team agreement; no assumed scripts.

**Gate:** existing app builds, session and enrollment work, role route protection and direct API denial verified, HeroUI shell works on mobile.

## Step 1 — Core web platform (SRS phase 1)

Implement in order, each link is the complete feature spec:

1. [Auth and accounts](features/01-auth-users.md): register/login, recovery, role navigation, own account, verification banner. Test redirects and 401/403.
2. [Farms and plots](features/02-farms-plots.md): profile, registration, plot CRUD and image upload. Test owner/nonowner flows.
3. [Crop cultivation](features/03-crops-cultivation.md): catalog selection, crop cycle forms, seven-stage tracking, images and harvest confirmation.
4. [Admin minimum](features/14-administration.md): user, farmer/farm verification, listing moderation and safe admin routes; coordinate backend before publishing listings.
5. [Marketplace](features/04-marketplace.md): public search/filter, product detail, farmer listing create/submit and comparison. Use harvested listing first; preorder later.
6. [Cart & checkout](features/05-cart-checkout.md), [orders](features/06-orders-fulfillment.md): cart quantities, quote, address, simulated pay, order detail/fulfillment/history. Implement minimum address/payment/delivery status from [payments](features/07-payments-commission.md) and [delivery](features/08-delivery.md) in this phase so order E2E works. Treat checkout + orders as one integration milestone.
7. [Reviews](features/10-reviews.md): delivered order eligibility, star rating, public reviews, moderation. Complete admin order oversight and dispute workflow.

**Gate:** farmer registers → admin verifies → farm/plot/crop → harvest → listing approval → customer finds product → checkout simulated → farmer fulfills → admin delivers → customer review. No fake backend success; verify order status and quantities via API.

## Step 2 — Advanced web features (SRS phase 2)

1. Enable preorder listing and purchase in marketplace/cart; show expected harvest, reservation and shortage state. Extend farmer fulfillment to distinguish harvested vs upcoming crop.
2. Finish [payment and commission](features/07-payments-commission.md): receipt, refund and revenue breakdown; settings. Finish [delivery](features/08-delivery.md): saved address, partner assignment and status tracking.
3. [Notifications](features/09-notifications.md): bell, list, read state, REST polling and refetch on focus.
4. [Analytics and sustainability](features/11-analytics-sustainability.md): farmer/customer/admin metrics, date filters, charts and accessible tables; labeled missing metrics. Add actual yield history when available.
5. Polish cultivation progress and cancellation/dispute states, responsive layouts and browser support.

**Gate:** preorder through harvest works; repeat checkout cannot duplicate order; cancellation displays refund/release; metrics reconcile; notifications recover after disconnect.

## Step 3 — Gemini RAG and recommendations

Implement [feature 13](features/13-agriai-recommendations.md): chat/history, source cards, advisory disclaimer, preferences, recommendations and admin AI metrics/knowledge approval. Use BFF; no Gemini key or provider calls in browser. Test missing evidence, unauthorized sources, provider error and cancellation. No forecast screens.

**Gate:** each role receives scoped grounded responses and correct live listing facts; checkout independent of Gemini.

## Step 4 — Integration, QA and release

1. Replace dev mocks with real backend API, verify typed contract alignment and verify all routes. Test Better Auth session expiry, trusted origin, session expiration, role access, server-side errors and public/private media.
2. Run component tests for forms/status components, integration tests with API mocks, E2E with real test DB for workflows. Include concurrent checkout from two users, failed payment, cancellation, review and cross-role navigation. See `../shared/TEST-PLAN.md`.
3. Test responsive widths (320, 768, 1280 px proposed), keyboard, accessible tables, browser set from SRS. Run lint, typecheck, unit/E2E and production build. Report failures rather than marking incomplete steps done.
4. Verify production env, no secrets in JS bundle, CSP/security headers as appropriate, HTTPS and allowed origins; configure health/error reporting. Run smoke tests after deploy using demo accounts; do not use real payments.

## Frontend completion checklist

- [ ] All 13 feature specs linked and all FRs traced to UI or backend-only responsibilities.
- [ ] Routes accessible to correct role, no private data in public HTML/cache.
- [ ] Every request uses agreed typed API; error/loading/empty states present.
- [ ] No local-only stock/order/payment success or invented AI data.
- [ ] All mandatory user journeys verified with backend, tests and recorded evidence.
