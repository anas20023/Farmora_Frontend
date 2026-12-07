# Cart and checkout

**Requirement coverage:** FR-18, FR-19, FR-20, FR-21  
**SRS phase:** 1 (some prerequisite functionality may be implemented earlier)  
**Dependencies:** 04,06,07,08 (minimal address and simulated payment in phase 1)

The requirements below come from Farmora SRS v1.0. Routes, schemas, implementation decisions and acceptance scenarios are proposed engineering specifications, not quotations from the SRS. Read [shared API contract](../../shared/API-CONTRACT.md), [decisions](../../shared/DECISIONS.md) and the counterpart feature before modifying contracts.

## SRS requirements

### FR-18 — Shopping Cart

Customers shall be able to add products to a shopping cart.

### FR-19 — Checkout

Customers shall be able to review:

* Products  
* Quantities  
* Total price  
* Delivery charge  
* Final amount

### FR-20 — Order Creation

The system shall generate an order after successful checkout.

### FR-21 — Pre-Order

Customers shall be able to reserve crops before harvest.

## Pages and user journeys

`/customer/cart`, `/customer/checkout`, `/customer/checkout/[checkoutId]`, `/customer/checkout/success`. Cart supports quantity changes/removal and shows farmer grouping, current price, unit, availability and harvest dates. Checkout displays products, quantity, subtotal, delivery charge, final total, delivery address and simulation payment label. Show reservation expiry and price changes requiring re-review.

## Components and client state

CartItem, CartSummary, FarmerOrderGroup, CheckoutAddressForm, PriceBreakdown, PaymentSimulator, CheckoutResult. Server quote is authoritative; prevent duplicate clicks, persist checkout id and retry with same idempotency key.

Place feature UI, hooks, API adapters, schemas and tests under `src/features/cart-checkout/`. Route files should compose these modules, not contain business logic. Use typed fetch through the Next.js BFF, server components where appropriate, and React state/hooks for client forms and server-data refetch. Do not mirror authoritative totals/status/permission checks in persistent client state. Provide loading skeleton, empty state, retryable error, forbidden, validation and success feedback for each API-driven view. Use responsive layouts and keyboard-accessible controls.

## API integration

- `GET /cart` — customer; own cart
- `PUT /cart/items/:listingId` — customer; quantity -> refreshed cart
- `DELETE /cart/items/:listingId` — customer; refreshed cart
- `POST /checkout/quote` — customer; addressId -> totals, groups, quote expiry
- `POST /checkout` — customer; addressId,quoteId; Idempotency-Key -> checkoutId,expiresAt,payment status
- `GET /checkout/:id` — customer owner; status, totals, orders if finalized
- `POST /checkout/:id/cancel` — customer owner; release unpaid hold
- `POST /payments/:checkoutId/simulate` — customer owner; outcome; Idempotency-Key -> payment + order IDs

Consume domain `/api/v1` routes through the same-origin Next.js BFF. Never call database or Gemini from browser code. Use shared contract types; refetch affected views after successful mutations. Mock responses must match contract and be explicitly dev/test-only.

## Domain constraints the UI must respect

Cart 1:1 customer; CartItem unique cartId/listingId. CheckoutSession immutable line/group/price/address snapshots, total, expiresAt, state. CheckoutLine stores listingId, quantity, unitPrice, unit and type. Reserve inventory at checkout creation in a single transaction (hold expiry proposed 15 min); lock listing IDs sorted to avoid deadlocks. Quote does not reserve. Recompute before reserve; stale quote returns 409. Success atomically creates one Order per farmer, moves hold to paid commitment (reservedQty unchanged), creates payment record and removes only matching purchased cart quantities. Failure/expiry releases holds exactly once. No order before successful payment; retry-safe. Delivery fee/commission configurable; no silent invented charges.

## Implementation steps

1. Add cart query/mutations and count in nav.
2. Render quantity, stock and price-change messages; use server totals.
3. Build address selection and quote view grouped by farmer.
4. Create checkout session with idempotency key; show expiry and simulated payment.
5. Poll/refetch session on uncertain network result; show actual order IDs only after success.
6. Handle conflicts, expired holds, failed payment and retry.

## Acceptance tests / definition of done

Two customers competing for last stock cannot both reserve; amount is computed server-side; duplicate payment request produces one set of orders; failed/expired checkout releases holds; cart changes during checkout do not corrupt purchased snapshots; preorder can reserve before harvest.

- [ ] Every listed FR is implemented or explicitly marked deferred with reason.
- [ ] Contracts match counterpart feature and shared API definitions.
- [ ] Happy path, empty/error state or error response, permission denial and relevant boundary cases tested.
- [ ] No placeholders masquerade as live data; no real payments or unapproved AI sources.
