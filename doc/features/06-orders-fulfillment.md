# Customer orders and farmer fulfillment

**Requirement coverage:** FR-22, FR-23, FR-24, FR-25, FR-26, FR-27, FR-28, FR-29  
**SRS phase:** 1 (some prerequisite functionality may be implemented earlier)  
**Dependencies:** 03,04,05,07,08

The requirements below come from Farmora SRS v1.0. Routes, schemas, implementation decisions and acceptance scenarios are proposed engineering specifications, not quotations from the SRS. Read [shared API contract](../../shared/API-CONTRACT.md), [decisions](../../shared/DECISIONS.md) and the counterpart feature before modifying contracts.

## SRS requirements

### FR-22 — Order Tracking

Customers shall be able to track:

Order Placed  
     ↓  
Confirmed  
     ↓  
Preparing  
     ↓  
Harvested  
     ↓  
Packed  
     ↓  
Out for Delivery  
     ↓  
Delivered

### FR-23 — Order Cancellation

Customers shall be able to request order cancellation according to platform policies.

### FR-24 — Order History

Customers shall have access to previous orders.

### FR-25 — View Orders

Farmers shall be able to view orders for their products.

### FR-26 — Accept/Reject Order

Farmers shall be able to accept or reject orders where applicable.

### FR-27 — Update Order Status

Farmers shall be able to update order progress.

### FR-28 — Harvest Confirmation

Farmers shall be able to confirm when a crop has been harvested.

### FR-29 — Quantity Management

The system shall automatically update remaining available quantities after successful sales.

## Pages and user journeys

`/customer/orders`, `/customer/orders/[orderId]`, `/farmer/orders`, `/farmer/orders/[orderId]`. Timeline follows SRS: Placed → Confirmed → Preparing → Harvested → Packed → Out for Delivery → Delivered. Farmer views own orders and accepts/rejects where applicable, updates permitted steps; customer requests cancellation, sees decision and history. Show already harvested items appropriately and flag shortages.

## Components and client state

OrderTable, OrderStatusTimeline, OrderDetail, StatusActionMenu, CancelRequestDialog, HarvestConfirmation, QuantitySummary. Show payment and delivery state separately; use server-provided allowedActions.

Place feature UI, hooks, API adapters, schemas and tests under `src/features/orders-fulfillment/`. Route files should compose these modules, not contain business logic. Use typed fetch through the Next.js BFF, server components where appropriate, and React state/hooks for client forms and server-data refetch. Do not mirror authoritative totals/status/permission checks in persistent client state. Provide loading skeleton, empty state, retryable error, forbidden, validation and success feedback for each API-driven view. Use responsive layouts and keyboard-accessible controls.

## API integration

- `GET /orders` — customer/farmer/admin; scoped paginated list,status,type
- `GET /orders/:id` — participant/admin; items,totals,status,history,allowedActions
- `POST /orders/:id/accept` — farmer owner; confirmation
- `POST /orders/:id/reject` — farmer owner; reason
- `POST /orders/:id/status` — farmer owner/admin; targetStatus,reason if required
- `POST /orders/:id/cancellation-requests` — customer owner; reason
- `POST /orders/:id/cancellation-requests/:requestId/resolve` — admin; approve,reason
- `POST /crop-cycles/:id/harvest` — farmer owner; see feature 03

Consume domain `/api/v1` routes through the same-origin Next.js BFF. Never call database or Gemini from browser code. Use shared contract types; refetch affected views after successful mutations. Mock responses must match contract and be explicitly dev/test-only.

## Domain constraints the UI must respect

Order contains checkoutId,customerId,farmerId, totals, paymentStatus, deliveryStatus, delivery address snapshot. OrderItem contains immutable price/crop/listing snapshot and quantity. OrderStatusEvent append-only; CancellationRequest with pending/approved/rejected. Allowed state transitions in shared contract; rejected/cancelled release paid commitments and create simulated refund transaction, never delete history. On delivery move reservedQty to soldQty once. Harvested listing can advance through Harvested automatically on Preparing if verified harvest exists; preorder waits for confirmed harvest and sufficient allocation. Farmer cannot mark Delivered; delivery/admin service does. Shortage triggers review, not automatic fulfillment. Record audit events.

## Implementation steps

1. Build role-scoped list and order detail with status timeline.
2. Show actions from API; confirmation dialogs for reject/cancel.
3. Integrate harvest warning and quantity availability.
4. Wire cancellation request and resolution indicators; refresh state after mutation.
5. Add order history and links to review and delivery detail.

## Acceptance tests / definition of done

Customer cannot read another customer order; farmer sees only own split order; illegal status jumps rejected; preorder cannot pack before harvest; cancellation approved before packing restores stock exactly once and refunds allocation; delivered orders eligible for reviews.

- [ ] Every listed FR is implemented or explicitly marked deferred with reason.
- [ ] Contracts match counterpart feature and shared API definitions.
- [ ] Happy path, empty/error state or error response, permission denial and relevant boundary cases tested.
- [ ] No placeholders masquerade as live data; no real payments or unapproved AI sources.
