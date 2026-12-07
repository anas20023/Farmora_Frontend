# Development Rules (`devrules`)

Project rules for human contributors and AI coding agents working in **Farmora Frontend**.

> **Next.js 16 Notice:** Read the relevant guides inside `node_modules/next/dist/docs/` before introducing or modifying Next.js APIs. Never delete the managed `<!-- BEGIN:nextjs-agent-rules -->` block in `AGENTS.md`.

---

## 1. Scope, Simplicity & Reuse (Ponytail Rules)

1. **Smallest complete change:** Implement only what the task requires. Do not add speculative options, wrapper layers, feature flags, or "for later" abstractions.
2. **Reuse before creating:** Check `src/lib/`, `src/components/`, `src/actions/`, and `src/types/` before writing new utilities or UI primitives.
3. **Platform & installed dependencies first:** Use Next.js App Router, React 19, `@heroui/react`, `lucide-react`, and existing utilities rather than adding new npm packages for small tasks.
4. **Track deliberate shortcuts:** Any intentional shortcut with a known ceiling must carry a comment in the form:
   `// shortcut: <limit or constraint>, <when to upgrade>`
5. **Never compromise essentials:** Never skip input validation at trust boundaries, error handling that prevents data loss, authentication/authorization checks, or accessibility.

---

## 2. Architecture & Directory Conventions

| Path | Responsibility |
| :--- | :--- |
| `src/app/(home)/` | Public marketing and catalog pages sharing the public layout |
| `src/app/(auth)/` | Authentication routes (`/login`, `/register`, `/reset-password`) |
| `src/app/dashboard/{admin,buyer,farmer}/` | Role-scoped dashboards wrapped by `DashboardShell` |
| `src/app/api/auth/[...all]/` | Better Auth HTTP handler and OAuth error redirect |
| `src/proxy.ts` | Request-level session cookie check, session validation, and role routing |
| `src/actions/` | Next.js Server Actions (`"use server"`) |
| `src/lib/api/` | Backend REST client (`client.ts`) and typed endpoint modules |
| `src/lib/*-data.ts` | Server-side data loaders for pages and sections |
| `src/components/` | Feature-grouped UI components (`common`, `home`, `marketplace`, `verified-farms`, `contact`, `dashboard`, `role-application`) |
| `src/config/dashboard.ts` | Role dashboard navigation definitions |
| `src/types/` | Shared TypeScript types and interfaces |

- **Server vs. Client Components:** Keep `page.tsx` and section wrappers as Server Components for data loading and metadata. Put interactive browser state, hooks, and event handlers in `*Client.tsx` files with `'use client'`.
- **Server-only isolation:** Never import `pg`, `kysely`, `nodemailer`, or `src/lib/auth.ts` into Client Components. Guard server-only helpers with `import 'server-only'` when appropriate.
- **Imports:** Use the `@/*` alias (`./src/*`) instead of deep relative imports.

---

## 3. Authentication, Authorization & Data Flow

- **Session & Route Protection (`src/proxy.ts`):** Do not rely on cookie presence alone for authorization. Keep server-side `/api/auth/get-session` validation intact for `/profile` and `/dashboard/*` routes and role checks (`admin`, `farmer`, `buyer`, `user`).
- **Backend API Requests (`src/lib/api/client.ts`):** Route client-side backend API calls through `apiRequest` so `Accept`, `Content-Type`, `credentials: 'include'`, and the Better Auth JWT (`authClient.token()`) `Authorization: Bearer` header are applied consistently.
- **Database Queries (`src/lib/admin-user-query.ts`):** Always use parameterized SQL placeholders (`$1`, `$2`, ...) with `pg` — never interpolate user input into SQL strings.
- **Environment Variables & Secrets:**
  - Only public values safe for the browser may use `NEXT_PUBLIC_*` (such as `NEXT_PUBLIC_API_BASE_URL`).
  - Keep `DB_URL`, `BETTER_AUTH_SECRET`, `GOOGLE_CLIENT_SECRET`, `SMTP_USER`, and `SMTP_PASS` strictly server-side.
  - Never commit `.env` or real credentials; update `.env.sample` when adding a required variable.

---

## 4. TypeScript & Code Standards

- **Strict typing:** `tsconfig.json` has `strict: true`. Avoid `any`; narrow `unknown` values explicitly.
- **RSC serialization:** Pass only plain, JSON-serializable values from Server Components to Client Components (convert `Date` instances to ISO strings on the server).
- **Error handling:** Never swallow errors silently in Server Actions, API clients, or auth forms. Return structured `{ ok, message }` results (like `src/actions/admin-users.ts`) or throw typed `ApiError` instances.
- **Documentation integrity:** Preserve existing comments and docstrings unrelated to your change. Write comments to explain *why*, not *what*.

---

## 5. Styling, Design System & Accessibility

- **Design tokens:** Use semantic CSS custom properties defined in `src/app/globals.css` (`bg-background`, `text-foreground`, `bg-surface`, `text-muted`, `bg-accent`, `border-border`, `--field-*`) instead of hardcoded hex colors.
- **Theme parity:** Every new page or component must render cleanly in both light and dark themes (`.dark` / `[data-theme="dark"]`).
- **UI primitives & icons:** Prefer `@heroui/react` components and `lucide-react` icons consistent with surrounding components.
- **Accessibility:** Use semantic HTML (`<nav>`, `<main>`, `<button>`, `<Link>`), descriptive `alt` text on `<Image>`, `aria-label` on icon-only controls, and visible focus states.

---

## 6. Tooling, Dependencies & Git Hygiene

- **Package manager:** This repository commits `package-lock.json`; use `npm` (`npm install`, `npm run ...`) so lockfiles do not conflict.
- **Required checks before commit/PR:**
  - `npm run lint`
  - `npx tsc --noEmit`
  - `npm run build`
- **Commit style:** Follow Conventional Commits (`feat:`, `fix:`, `refactor:`, `docs:`, `chore:`).
- **Clean tree:** Never commit `.env*` (except `.env.sample`), `.next/`, `node_modules/`, or `*.tsbuildinfo`.
