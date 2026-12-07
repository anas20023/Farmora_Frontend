# Administration, verification and disputes

**Requirement coverage:** FR-64, FR-65, FR-66, FR-67, FR-69  
**SRS phase:** 1 (some prerequisite functionality may be implemented earlier)  
**Dependencies:** 01,02,04,06,10; 11,13 in later phases

The requirements below come from Farmora SRS v1.0. Routes, schemas, implementation decisions and acceptance scenarios are proposed engineering specifications, not quotations from the SRS. Read [shared API contract](../../shared/API-CONTRACT.md), [decisions](../../shared/DECISIONS.md) and the counterpart feature before modifying contracts.

## SRS requirements

### FR-64 — Farmer Verification

Administrators shall be able to approve or reject farmer verification requests.

### FR-65 — Listing Moderation

Administrators shall be able to approve, reject, suspend, or remove listings.

### FR-66 — User Management

Administrators shall be able to:

* View users  
* Suspend accounts  
* Activate accounts  
* Change roles where authorized

### FR-67 — Dispute Management

Administrators shall be able to manage customer-farmer disputes.

### FR-69 — AI monitoring (partial; original ML-specific metrics deferred)

Administrators monitor Gemini request outcomes, configured model ID, latency, failures, retrieval and citation outcomes. Prediction statistics and trained-model performance are deferred.

## Pages and user journeys

`/admin`, `/admin/users`, `/admin/verifications`, `/admin/listings`, `/admin/orders`, `/admin/disputes`, `/admin/ai/metrics`, `/admin/knowledge`, `/admin/audit`. Admin-only tables and detail views for user activation/suspension/authorized role changes, farmer/farm verification, moderation, order oversight, disputes, Gemini model ID/performance and approved AI knowledge data. Customer/farmer dispute submission is a proposed support workflow.

## Components and client state

AdminDataTable, VerificationReview, ListingModerationPanel, UserRoleDialog, DisputeThread, AiMetricsTable, KnowledgeApprovalForm, AuditTimeline. High-impact actions require confirmation and reason; hide admin navigation for non-admin, but API enforces access.

Place feature UI, hooks, API adapters, schemas and tests under `src/features/administration/`. Route files should compose these modules, not contain business logic. Use typed fetch through the Next.js BFF, server components where appropriate, and React state/hooks for client forms and server-data refetch. Do not mirror authoritative totals/status/permission checks in persistent client state. Provide loading skeleton, empty state, retryable error, forbidden, validation and success feedback for each API-driven view. Use responsive layouts and keyboard-accessible controls.

## API integration

- `GET /admin/users` — admin; page,limit,role,status
- `PATCH /admin/users/:id/status` — admin; status,reason
- `PATCH /admin/users/:id/role` — authorized admin; role,reason
- `GET /admin/verifications` — admin; type,status
- `POST /admin/verifications/:id/resolve` — admin; approve,reason
- `GET /admin/listings` — admin; filters
- `POST /admin/listings/:id/moderate` — admin; action APPROVE/REJECT/SUSPEND/REMOVE,reason
- `POST /disputes` — order participant; orderId,reason,description
- `GET /disputes` — participant/admin; scoped list
- `GET /disputes/:id` — participant/admin; detail
- `POST /admin/disputes/:id/resolve` — admin; decision,reason
- `GET /admin/ai/metrics` — admin; Gemini model ID, request counts, latency, failures, retrieval metrics
- `GET/POST /admin/knowledge` — admin; source metadata/content
- `POST /admin/knowledge/:id/approve` — admin; decision,reason
- `GET /admin/audit` — admin; filters

Consume domain `/api/v1` routes through the same-origin Next.js BFF. Never call database or Gemini from browser code. Use shared contract types; refetch affected views after successful mutations. Mock responses must match contract and be explicitly dev/test-only.

## Domain constraints the UI must respect

AuditEvent immutable actor,action,target,reason,redacted metadata,time,requestId. Farmer/farm verification requests share a discriminated review projection, not ambiguous IDs (UUIDs). Dispute stores orderId, openedBy, description,status OPEN/IN_REVIEW/RESOLVED, decision and history. Resolve dispute separately from financial action; use OrderService cancellation/refund policy rather than editing payment rows. User suspension denies all domain requests immediately and requests Better Auth session revocation and hides listings; role changes require elevated admin permission, cannot remove last active admin, cannot create inconsistent farmer relationships; restrict changes with active obligations. Listing removal soft hides, does not delete orders. AI knowledge approval triggers embedding job; AI monitoring reads recorded request metrics only. Admin oversight of orders uses feature 06 endpoints.

## Implementation steps

1. Build admin layout, route guards and summary dashboard.
2. Implement users, verification and listing review tables with detail/reason dialogs.
3. Add order oversight and dispute screens; participant dispute submission in order detail.
4. Add review moderation link and payment/delivery settings.
5. In later phases add AI request metrics, knowledge approval and audit views.
6. Test empty states and denied role actions.

## Acceptance tests / definition of done

Non-admin receives 403 from all admin commands; approval publishes only eligible listing; suspension hides public listing but retains order history; unauthorized role escalation rejected; disputes visible to participants/admin only; AI metrics show unavailable if no recorded requests; admin actions audited.

- [ ] Every listed FR is implemented or explicitly marked deferred with reason.
- [ ] Contracts match counterpart feature and shared API definitions.
- [ ] Happy path, empty/error state or error response, permission denial and relevant boundary cases tested.
- [ ] No placeholders masquerade as live data; no real payments or unapproved AI sources.
