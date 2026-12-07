# Payment management and commission

**Requirement coverage:** FR-58, FR-59, FR-60  
**SRS phase:** 2 (some prerequisite functionality may be implemented earlier)  
**Dependencies:** 05,06; minimal simulated flow required in phase 1

The requirements below come from Farmora SRS v1.0. Routes, schemas, implementation decisions and acceptance scenarios are proposed engineering specifications, not quotations from the SRS. Read [shared API contract](../../shared/API-CONTRACT.md), [decisions](../../shared/DECISIONS.md) and the counterpart feature before modifying contracts.

## SRS requirements

### FR-58 — Payment Processing

The system shall support an online payment mechanism or a simulated payment mechanism for the academic prototype.

### FR-59 — Payment Status

Payments shall have statuses such as:

Pending  
Successful  
Failed  
Refunded

### FR-60 — Platform Commission

The system shall support configurable platform commission calculations.

Example:

Product Value:       ৳50,000  
Platform Commission: ৳4,000  
Farmer Amount:       ৳46,000

## Pages and user journeys

Checkout payment simulator and receipt view within order detail; `/farmer/revenue` displays gross, commission and farmer amount; admin payment detail under `/admin/orders/[orderId]`. Show Pending, Successful, Failed, Refunded and clearly label all academic payments as simulated.

## Components and client state

PaymentStatusBadge, SimulatedPaymentForm, Receipt, CommissionBreakdown, RefundStatus. No real card or mobile-wallet credentials collected.

Place feature UI, hooks, API adapters, schemas and tests under `src/features/payments-commission/`. Route files should compose these modules, not contain business logic. Use typed fetch through the Next.js BFF, server components where appropriate, and React state/hooks for client forms and server-data refetch. Do not mirror authoritative totals/status/permission checks in persistent client state. Provide loading skeleton, empty state, retryable error, forbidden, validation and success feedback for each API-driven view. Use responsive layouts and keyboard-accessible controls.

## API integration

- `POST /payments/:checkoutId/simulate` — customer owner; outcome SUCCESSFUL or FAILED; Idempotency-Key
- `GET /payments/:id` — payer/admin; safe payment summary
- `GET /orders/:id/payment` — order participant/admin; allocation and refund status
- `GET/PATCH /admin/settings/commission` — admin; rateBps (0..10000); audit changes

Consume domain `/api/v1` routes through the same-origin Next.js BFF. Never call database or Gemini from browser code. Use shared contract types; refetch affected views after successful mutations. Mock responses must match contract and be explicitly dev/test-only.

## Domain constraints the UI must respect

Payment belongs to checkout; PaymentAllocation belongs to order; Refund belongs to allocation, with idempotency unique order cancellation reference. Payment status Pending/Successful/Failed/Refunded (group refunded only when fully refunded; partial refund displayed as amount and successful status). Commission basis points snapshot per order; commission = round(product subtotal × rateBps / 10000); farmer amount = subtotal - commission, delivery charge separate. No actual payout in academic scope. Failed/expired sessions cannot be finalized; use new checkout. Successful result, inventory and orders committed together. Future gateway adapter out of scope; never trust client payment success.

## Implementation steps

1. Reuse checkout simulator from feature 05.
2. Render receipt and order-level payment/refund state.
3. Build farmer commission summary and admin settings UI with input validation.
4. Distinguish product revenue from delivery fee and simulated payments.
5. Test success, failure and cancellation refunds.

## Acceptance tests / definition of done

SRS example 50,000 BDT product value at 8% yields 4,000 commission and 46,000 farmer amount; fee changes affect future orders only; repeat payment/refund does not double charge; another user cannot read receipt; real payment credentials never requested.

- [ ] Every listed FR is implemented or explicitly marked deferred with reason.
- [ ] Contracts match counterpart feature and shared API definitions.
- [ ] Happy path, empty/error state or error response, permission denial and relevant boundary cases tested.
- [ ] No placeholders masquerade as live data; no real payments or unapproved AI sources.
