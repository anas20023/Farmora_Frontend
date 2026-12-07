# Development & Review Process (`process.md`)

Standard engineering workflow for building, reviewing, auditing, and shipping changes in **Farmora Frontend**.

---

## 1. Local Setup & Branching

1. **Sync `master` and create a topic branch:**
   - `feat/<short-name>` — new features or pages
   - `fix/<short-name>` — bug fixes
   - `refactor/<short-name>` — structural or cleanup work
   - `docs/<short-name>` — documentation and rules
2. **Configure environment:** Copy `.env.sample` to `.env` and populate `DB_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `NEXT_PUBLIC_API_BASE_URL`, and optional OAuth/SMTP keys.
3. **Install & run:**
   ```bash
   npm install
   npm run dev
   ```
   *(Note: `npm run dev` runs `next dev --webpack` as configured in `package.json`.)*

---

## 2. Implementation Workflow

1. **Map before editing:**
   - Check `AGENTS.md` and `devrules.md` for architecture, auth, and styling constraints.
   - If working with Next.js routing, caching, or proxy behavior, check `node_modules/next/dist/docs/`.
   - Search `src/lib/`, `src/components/`, and `src/types/` for existing helpers and patterns before adding new files.
2. **Build in vertical slices:**
   - Prefer Server Components for data fetching and metadata, paired with focused `*Client.tsx` components for interactivity.
   - Keep diffs minimal and localized. Avoid unrelated refactors inside feature PRs.
   - Record any intentional temporary ceiling with `// shortcut: <limit>, <when to upgrade>`.

---

## 3. Pre-PR Verification Gates

Run these checks locally after your final edit and before opening a pull request:

```bash
npm run lint
npx tsc --noEmit
npm run build
```

Manually verify affected routes in the browser across:
- **Light & dark themes** (toggled via `Navbar` or `DashboardThemeToggle`)
- **Responsive breakpoints** (mobile navigation + desktop layout)
- **Auth & role states** (signed out, `user`, `farmer`, `buyer`, `admin`, as applicable)

---

## 4. Code Review & Audit Workflow

### Per-Change Review (Every PR / Commit)
Run a structured review before merging:
- **Ponytail Review (`/ponytail-review`):** Checks correctness, security/data-loss risks, load/scale assumptions, missing checks on risky paths, speed, and unnecessary bloat across the diff and its callers.
- **Code Review (`code-review` / `code-review-and-quality`):** Evaluates TypeScript safety, edge cases, maintainability, and adherence to project conventions.
- **Next.js & React Check (`next-best-practices`, `vercel-react-best-practices`):** Verifies RSC boundaries, async request APIs, bundle hygiene, and rendering performance.

### Milestone / Periodic Audits
Run whole-repo audits before major demos, releases, or after large merges:
- **Whole-Repo Quality & Bloat Audit (`/ponytail-audit`):** Scans end-to-end flows (`src/proxy.ts`, `src/lib/auth.ts`, `src/lib/api/`, dashboards, marketplace) for bugs, security gaps, duplication, and dead code.
- **Shortcut Debt Ledger (`/ponytail-debt`):** Lists all `shortcut:` comments and flags any missing an upgrade trigger.
- **Auth & Security Audit (`better-auth-security-best-practices`, `security-and-hardening`):** Audits Better Auth plugins, session validation, OAuth state handling, SQL parameterization, Server Actions, and env exposure.
- **UI, Performance & Accessibility Audit (`web-design-guidelines`, `web-quality-audit`, `accessibility`, `design-taste-frontend`):** Audits Core Web Vitals risks, WCAG compliance, keyboard navigation, semantic markup, and visual consistency with `.taste-skill/direction.json`.

---

## 5. Changelog & Release Hygiene

1. Add user-facing and architectural changes under `## [Unreleased]` in `Changelog.md` using Keep a Changelog categories (`Added`, `Changed`, `Fixed`, `Removed`).
2. When cutting a milestone or release tag, move `[Unreleased]` entries under a dated version heading (`## [x.y.z] - YYYY-MM-DD`).
3. Ensure `.env.sample` reflects any newly added environment variables.

---

## 6. Pull Request Checklist

- [ ] Scope is focused; no unrelated files or speculative abstractions added
- [ ] `npm run lint`, `npx tsc --noEmit`, and `npm run build` pass after the final edit
- [ ] No secrets or server-only credentials exposed to client bundles
- [ ] New UI supports both light and dark modes using `globals.css` tokens
- [ ] `Changelog.md` updated when the change affects features, auth, APIs, or configuration
- [ ] Review findings from `/ponytail-review` (and relevant domain audits) resolved or explicitly tracked
