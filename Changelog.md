# Changelog

All notable changes to **Farmora Frontend** are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), organized by project milestones and merged pull requests on `master`.

## [Unreleased]

### Added
- **Feature 11 — Analytics & Sustainability (`FR-48`, `FR-49`, `FR-50`, `FR-51`):**
  - Added BFF analytics & SDG indicators module (`src/features/analytics-sustainability/`) with `DateRangeFilter`, `MetricCard` (distinguishing `No data` from `0`), `AccessibleDataTable`, `BarChartCard` (with chart/table view toggle), `FarmerAnalyticsClient`, `CustomerAnalyticsClient`, `AdminAnalyticsClient`, and `SustainabilityAnalyticsClient` (`MEASURED`/`PROXY`/`UNAVAILABLE` labels, unit-separated tables, and confirmed yield history without synthetic predictions).
  - Added `/dashboard/farmer/analytics`, `/dashboard/buyer/analytics`, `/dashboard/admin/analytics`, and `/dashboard/admin/sustainability` routes and updated `dashboardConfigs` and `DashboardSidebar`.
- **Feature 09 — In-App Notifications (`FR-55`, `FR-57`):**
  - Added BFF notifications module (`src/features/notifications/`) with `useNotificationUnreadCount` (30-second REST polling paused on hidden tabs, refetch on window focus, abort on `401`/unmount, and cross-mutation refresh event bus), `NotificationBell` popover, and `NotificationsClient` paginated inbox with `All`/`Unread Only` filters and `Mark read` / `Mark All Read` controls.
  - Added role-authorized notification link resolution (`resolveNotificationHref`) across buyer, farmer, and admin targets.
  - Integrated `NotificationBell` into `DashboardHeaderActions` / `DashboardShell`, added `/dashboard/buyer/notifications`, `/dashboard/farmer/notifications`, and `/dashboard/admin/notifications` routes, updated `dashboardConfigs` and `DashboardSidebar`, and triggered notification refreshes after order lifecycle mutations.
- **Features 07 & 08 — Payments, Commission, Delivery & Pre-Order Oversight (`FR-58`, `FR-59`, `FR-60`, `FR-61`, `FR-62`, `FR-63`):**
  - Added BFF payments & commission module (`src/features/payments-commission/`) with `OrderPaymentReceiptCard` (`GET /orders/:id/payment`), `FarmerRevenueClient` (`/dashboard/farmer/revenue`), and `AdminCommissionSettingsClient` (`/dashboard/admin/settings` via `GET/PATCH /admin/settings/commission`, basis-point validator, and SRS ৳50,000 preview).
  - Added BFF delivery & address module (`src/features/delivery/`) with `CustomerAddressesClient` (`/dashboard/buyer/addresses` CRUD via `/addresses`), `OrderDeliveryTrackingCard` (`GET /orders/:id/delivery`), and `AdminDeliveriesClient` (`/dashboard/admin/deliveries` partner registry & assignment/dispatch actions).
  - Integrated payment receipt and delivery tracking cards into `OrderDetailClient`, added pre-order harvest confirmation status and listing-type chips to `OrdersListClient` and `OrderDetailClient`, and updated `dashboardConfigs` and `DashboardSidebar`.
- **Feature 10 & Step 1.7 — Reviews, Ratings & Complete Order/Dispute Oversight (`FR-52`, `FR-53`, `FR-54`, `FR-67`):**
  - Added BFF reviews module (`src/features/reviews/`) with `RatingInput`, `RatingSummary`, `ReviewForm`, `ReviewList`, `ListingReviewsSection`, `FarmerRatingsSection`, `MyReviewsClient`, and `ReviewsModerationClient` (`VISIBLE`/`REMOVED` visibility, pagination, and audit-reason moderation).
  - Integrated delivered-order farmer ratings (`POST /orders/:id/farmer-rating`), per-item produce reviews (`POST /orders/:id/items/:itemId/review`), admin delivery transition buttons (`OUT_FOR_DELIVERY` / `DELIVERED`), and participant dispute creation (`POST /disputes` via `OpenDisputeModal`) into `OrderDetailClient`.
  - Added `DisputeThreadModal` (`GET /disputes/:id`) and `DisputesParticipantClient` for buyers/farmers, enhanced `DisputesAdminClient` with thread inspection and order links, and wired live `ListingReviewsSection` and `FarmerRatingsSection` on public listing and farmer profile pages.
  - Added `/dashboard/buyer/reviews`, `/dashboard/buyer/disputes`, `/dashboard/farmer/disputes`, and `/dashboard/admin/reviews` routes and updated `dashboardConfigs`, `DashboardSidebar`, and `StatusBadge`.
- **Feature 05 & 06 — Cart, Checkout & Orders Fulfillment (`FR-18`–`FR-29`, `FR-58`, `FR-59`, `FR-61`, `FR-62`):**
  - Added BFF cart, delivery address, checkout quote/session, and prototype payment simulation module (`src/features/cart-checkout/`) with farmer-grouped cart items, inline delivery address creation, 15-minute inventory reservation countdown, `Idempotency-Key` protection, and `409` stock/price conflict handling.
  - Added role-scoped Orders & Fulfillment module (`src/features/orders-fulfillment/`) supporting 7-stage SRS lifecycle progress (`PLACED` → `CONFIRMED` → `PREPARING` → `HARVESTED` → `PACKED` → `OUT_FOR_DELIVERY` → `DELIVERED`), append-only audit timelines, server-driven `allowedActions`, farmer accept/reject/advance controls, customer cancellation requests, and admin cancellation resolution.
  - Added Buyer (`/dashboard/buyer/cart`, `/dashboard/buyer/checkout`, `/dashboard/buyer/checkout/[checkoutId]`, `/dashboard/buyer/orders`, `/dashboard/buyer/orders/[orderId]`), Farmer (`/dashboard/farmer/orders`, `/dashboard/farmer/orders/[orderId]`), and Admin (`/dashboard/admin/orders`, `/dashboard/admin/orders/[orderId]`) routes, updated dashboard navigation links, and wired `PublicListingDetailClient` "Add to Cart" to `upsertCartItem`.
- **Step 0 Foundation & BFF Layer:**
  - Added server-only BFF proxy route (`src/app/api/domain/[...path]/route.ts`) with explicit route/method allowlist (`src/lib/server/bff-allowlist.ts`), trusted-origin mutation enforcement, Better Auth session/suspension validation (`src/lib/server/auth-session.ts`), and `jose` short-lived HS256 internal JWT signing (`src/lib/server/bff-jwt.ts`).
  - Added shared API contracts (`src/lib/api/contracts.ts`), same-origin typed BFF client (`src/lib/api/bff-client.ts`), and abortable query hook (`src/hooks/useBffQuery.ts`).
  - Added shared HeroUI feedback components (`StatusBadge`, `LoadingSkeleton`, `EmptyState`, `RetryableError`, `ForbiddenState`) under `src/components/common/feedback/`.
  - Documented `BACKEND_API_URL`, `INTERNAL_JWT_SECRET`, `INTERNAL_JWT_ISSUER`, and `INTERNAL_JWT_AUDIENCE` in `.env.sample`.
- **Feature 04 — Marketplace, Search & Listings (`FR-13`, `FR-14`, `FR-15`, `FR-16`, `FR-17`):**
  - Added `src/features/marketplace/` (`types.ts`, `schemas.ts`, `api.ts`, `CompareDrawer`, `PublicListingDetailClient`, `ListingForm`, `FarmerListingsClient`, `NewListingClient`, `EditListingClient`).
  - Added `/marketplace/[listingId]` public listing detail view with gallery, crop/farm/farmer links, public cultivation timeline, reviews, and availability-aware order controls.
  - Added farmer listing management routes `/dashboard/farmer/listings`, `/dashboard/farmer/listings/new`, and `/dashboard/farmer/listings/[listingId]/edit` (and added `Listings` to farmer sidebar navigation) supporting `HARVESTED` & `PREORDER` creation, separate moderation vs availability badges, rejection notices, and submit/unpublish actions.
  - Enhanced `/marketplace` with URL-synced search/filter/sort/pagination state (`?q=&category=&type=&location=&minRating=&harvestFrom=&harvestTo=...`), debounced search, district/rating/harvest-window filters, disabled purchase state for unavailable stock, and side-by-side product comparison (`CompareDrawer`).
- **Feature 14 — Administration, Verification & Disputes (`FR-64`, `FR-65`, `FR-66`, `FR-67`):**
  - Added `src/features/administration/` (`types.ts`, `schemas.ts`, `api.ts`, `ReasonConfirmModal`, `VerificationReviewClient`, `ListingModerationClient`, `DomainUsersClient`, `DisputesAdminClient`, `AuditTimelineClient`).
  - Added admin routes `/dashboard/admin/verifications`, `/dashboard/admin/listings`, `/dashboard/admin/disputes`, and `/dashboard/admin/audit`, and integrated Express domain account/role management (`DomainUsersClient`) into `/dashboard/admin/users`.
  - Updated `src/config/dashboard.ts` and `DashboardSidebar.tsx` with admin moderation, verification, dispute, and audit navigation links.
- **Feature 03 — Crop & Cultivation Management (`FR-09`, `FR-10`, `FR-11`, `FR-12`, `FR-28` harvest confirmation):**
  - Added `src/features/crops-cultivation/` (`types.ts`, `schemas.ts`, `api.ts`, `CultivationStepper`, `CropForm`, `ProgressUpdateForm`, `CropTimeline`, `CropGallery`, `HarvestSummary`, and client view controllers).
  - Implemented the exact 7 SRS cultivation stages (`Land Preparation` → `Planting` → `Germination` → `Growth` → `Flowering` → `Fruit/Grain Development` → `Harvest`) with forward-only stage progression validation, searchable crop catalog integration, public/private progress visibility, photo uploads, and harvest confirmation with pre-order shortage warnings.
  - Added farmer dashboard routes: `/dashboard/farmer/crops`, `/dashboard/farmer/plots/[plotId]/crops/new`, and `/dashboard/farmer/crops/[cycleId]`.
- **Feature 02 — Farmer Profile, Farms & Plots (`FR-06`, `FR-07`, `FR-08`):**
  - Added `src/features/farms-plots/` (`types.ts`, `schemas.ts`, `api.ts`, `MediaUploader`, `LocationInput`, `FarmerProfileForm`, `FarmCard`, `FarmForm`, `PlotTable`, `PlotForm`, and client view controllers).
  - Added farmer dashboard routes: `/dashboard/farmer/profile`, `/dashboard/farmer/farms`, `/dashboard/farmer/farms/new`, `/dashboard/farmer/farms/[farmId]`, and `/dashboard/farmer/farms/[farmId]/plots/[plotId]`.
  - Added public-safe profile routes: `/farms/[farmId]` and `/farmers/[farmerId]` showing approved farm/producer metadata and published listings without private contact or verification evidence.
  - Added `Profile` link to farmer navigation in `src/config/dashboard.ts` and nested-route active state highlighting in `DashboardSidebar.tsx`.
- **Feature 01 — Auth, User Accounts & Role Access (`FR-01`, `FR-04`, `FR-05`):**
  - Added `src/features/auth-users/` (`types.ts`, `schemas.ts`, `api.ts`, `ChangePasswordCard`, `DomainEnrollmentCard`).
  - Added required phone number validation and domain enrollment handshake to `/register`.
  - Wired password change (`authClient.changePassword`), password recovery email trigger, email verification notice, and domain onboarding/contact sync into `/profile`.
- Project governance and workflow documentation: `Changelog.md`, `devrules.md`, and `process.md`, plus a reference to `devrules.md` in `AGENTS.md`.

### Fixed
- Fixed `react-hooks/set-state-in-effect` ESLint error in `src/components/marketplace/ProductQuickViewModal.tsx` and removed unused imports in `MarketplaceHero.tsx`.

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
