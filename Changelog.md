# Changelog

All notable changes to **Farmora Frontend** are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), organized by project milestones and merged pull requests on `master`.

## [Unreleased]

### Added
- Project governance and workflow documentation: `Changelog.md`, `devrules.md`, and `process.md`, plus a reference to `devrules.md` in `AGENTS.md`.

---

## [0.1.0] - 2026-11-15 — Core Marketplace, Auth, Dashboards & AgriAI

### Added
- **AgriAI Telemetry Engine (PR #11, 2026-11-15):**
  - Added homepage `AgriAiSection` (`src/components/home/AgriAiSection.tsx`) with `AgriAiClient`, `TelemetryDashboardCard`, `PriceForecastCard`, `MetricCard`, `FeatureCard`, and `AdvisoryBanner`.
  - Added server data module (`src/lib/agri-ai-data.ts`) and TypeScript definitions (`src/types/agri-ai.ts`).
- **Marketplace & Verified Farms Directory (PR #9–#10, 2026-11-14):**
  - Built `/marketplace` (`src/app/(home)/marketplace/page.tsx`) with `MarketplaceHero`, `MarketplaceFilters`, `ProductCard`, `ProductQuickViewModal`, `CartDrawer`, and `MarketplacePagination`.
  - Built `/farms` (`src/app/(home)/farms/page.tsx`) with `VerifiedFarmsHero`, `VerifiedFarmsFilter`, `VerifiedFarmCard`, `FarmDetailsModal`, and theme toggle.
  - Added Featured Crops pre-order marketplace components (`CropCard`, `FeaturedCropsClient`, `PreOrderModal`) and supporting data/types.
- **Role Applications & Admin Verification Queue (2026-10-30 – 2026-11-13):**
  - Added shared REST client (`src/lib/api/client.ts`) using Better Auth JWT bearer tokens (`authClient.token()`).
  - Added role application modal and status hook (`src/components/role-application/RoleApplicationDialog.tsx`, `RoleApplicationStatus.tsx`, `src/lib/api/role-applications.ts`).
  - Added `/dashboard/admin/verification-request` (`VerificationClient`) and admin API client (`src/lib/api/admin.ts`) for reviewing farmer/buyer role requests.
- **Contact Page & Platform Pages (2026-10-27 – 2026-10-30):**
  - Added `/contact` with `ContactHero`, `InfoCardsGrid`, `ContactFormCard`, `FaqSection`, and `MapSection`.
  - Applied `.taste-skill/direction.json` specimen-catalogue styling and updated homepage layout and `Navbar` links.
- **Role-Based Dashboards & User Management (PR #8, 2026-10-16 – 2026-10-18):**
  - Added role-based route protection in `src/proxy.ts` and error views (`src/app/error.tsx`, `src/app/global-error.tsx`, `src/app/auth-error/page.tsx`).
  - Added `DashboardShell`, `DashboardSidebar`, `DashboardThemeToggle`, `DashboardPagePlaceholder`, and `src/config/dashboard.ts` for `admin`, `buyer`, and `farmer` dashboards.
  - Added `/dashboard/admin/users` (`UserManagementClient`) backed by parameterized PostgreSQL queries (`src/lib/admin-user-query.ts`) and Server Actions (`src/actions/admin-users.ts`, `src/actions/auth.ts`).
- **Homepage Showcase Sections (PR #4–#7, 2026-10-12 – 2026-10-16):**
  - Added `HeroSection`, `HowItWorksSection`, `FeaturedCropsSection`, `FeaturedFarmsSection`, `CtaSection`, and `Footer`.
- **Authentication, Profile & Email Notifications (PR #1–#3, 2026-09-28 – 2026-10-07):**
  - Integrated `better-auth` (`username`, `admin`, and `jwt` plugins) with `kysely` (`PostgresDialect`) and `pg` in `src/lib/auth.ts`, `src/lib/auth-client.ts`, and `src/app/api/auth/[...all]/route.ts`.
  - Built `/login`, `/register`, `/reset-password` (grouped under `src/app/(auth)/`), and `/profile` with `ProfileClient`.
  - Added Google OAuth sign-up/sign-in support and Gmail SMTP transactional emails (`src/lib/email.ts`, `src/lib/email-template.ts`) via `nodemailer`.
  - Added `react-hot-toast` notifications and `Navbar` responsive menu + theme switcher.
- **Project Bootstrap (2026-09-25 – 2026-09-28):**
  - Initialized Next.js App Router + TypeScript + Tailwind CSS v4 + HeroUI (`@heroui/react`, `@heroui/styles`) with light and dark CSS design tokens in `src/app/globals.css`.

### Changed
- Refactored authentication pages under `src/app/(auth)/` and organized shared UI components under `src/components/common/` and `src/components/home/`.
- Simplified auth error handling and updated `README.md` repository references and team attribution.

### Fixed
- Fixed `nodemailer` module bundling issue in `src/lib/email.ts` (`server-only`) and loading/redirect behavior on login and password reset flows.
- Resolved homepage merge conflicts and cleaned up `Navbar` and `HeroClient` imports.
