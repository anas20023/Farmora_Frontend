# Reviews and ratings

**Requirement coverage:** FR-52, FR-53, FR-54  
**SRS phase:** 1 (some prerequisite functionality may be implemented earlier)  
**Dependencies:** 06,04; admin 14

The requirements below come from Farmora SRS v1.0. Routes, schemas, implementation decisions and acceptance scenarios are proposed engineering specifications, not quotations from the SRS. Read [shared API contract](../../shared/API-CONTRACT.md), [decisions](../../shared/DECISIONS.md) and the counterpart feature before modifying contracts.

## SRS requirements

### FR-52 — Farmer Rating

Customers shall be able to rate farmers after eligible transactions.

### FR-53 — Product Review

Customers shall be able to review purchased products.

### FR-54 — Review Moderation

Administrators shall be able to remove inappropriate reviews.

## Pages and user journeys

Order detail review action after eligible purchase; `/customer/reviews`, product detail reviews, public farmer rating; `/admin/reviews` moderation. Star rating plus optional review text; product review per order item, farmer rating per order. Show eligibility, submitted and removed states.

## Components and client state

RatingInput, ReviewForm, ReviewList, RatingSummary, ModerationDialog. Do not allow customer to review own unrelated transaction or render unsanitized HTML.

Place feature UI, hooks, API adapters, schemas and tests under `src/features/reviews/`. Route files should compose these modules, not contain business logic. Use typed fetch through the Next.js BFF, server components where appropriate, and React state/hooks for client forms and server-data refetch. Do not mirror authoritative totals/status/permission checks in persistent client state. Provide loading skeleton, empty state, retryable error, forbidden, validation and success feedback for each API-driven view. Use responsive layouts and keyboard-accessible controls.

## API integration

- `POST /orders/:id/farmer-rating` — customer owner; rating,comment
- `POST /orders/:id/items/:itemId/review` — customer owner; rating,comment
- `GET /reviews/me` — customer; own reviews
- `GET /marketplace/listings/:id/reviews` — public; visible product reviews,page,limit
- `GET /farmers/:id/ratings` — public; visible farmer ratings/aggregate
- `GET /admin/reviews` — admin; moderation list
- `POST /admin/reviews/:id/remove` — admin; reason

Consume domain `/api/v1` routes through the same-origin Next.js BFF. Never call database or Gemini from browser code. Use shared contract types; refetch affected views after successful mutations. Mock responses must match contract and be explicitly dev/test-only.

## Domain constraints the UI must respect

Review kind FARMER or PRODUCT; customerId,orderId,orderItemId nullable,farmerId,listingId nullable,rating 1..5,comment,status. Unique partial constraints for farmer/order and product/orderItem. Eligible only Delivered order owned by customer. Soft-remove with audit; public aggregates exclude removed reviews; recompute transactionally or consistently invalidate cache. Public reviewer display excludes private account data.

## Implementation steps

1. Show review actions from order eligibility.
2. Implement star/form validation and submission.
3. Render paginated product reviews and farmer rating summary.
4. Add admin moderation with reason dialog.
5. Refresh marketplace rating filters after moderation.

## Acceptance tests / definition of done

Delivered purchaser can rate; duplicate review rejected; unpurchased product review blocked; removed review disappears and aggregate changes; review text displays safely.

- [ ] Every listed FR is implemented or explicitly marked deferred with reason.
- [ ] Contracts match counterpart feature and shared API definitions.
- [ ] Happy path, empty/error state or error response, permission denial and relevant boundary cases tested.
- [ ] No placeholders masquerade as live data; no real payments or unapproved AI sources.
