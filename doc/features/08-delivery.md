# Delivery and address management

**Requirement coverage:** FR-61, FR-62, FR-63  
**SRS phase:** 2 (some prerequisite functionality may be implemented earlier)  
**Dependencies:** 06; minimal address storage in phase 1

The requirements below come from Farmora SRS v1.0. Routes, schemas, implementation decisions and acceptance scenarios are proposed engineering specifications, not quotations from the SRS. Read [shared API contract](../../shared/API-CONTRACT.md), [decisions](../../shared/DECISIONS.md) and the counterpart feature before modifying contracts.

## SRS requirements

### FR-61 — Delivery Address

Customers shall provide delivery information during checkout.

### FR-62 — Delivery Status

The system shall maintain delivery status.

### FR-63 — Delivery Assignment

Administrators may assign orders to delivery partners.

## Pages and user journeys

`/customer/addresses`, checkout address selector, order tracking delivery card, `/admin/deliveries`, `/admin/deliveries/[deliveryId]`. Farmer can see fulfillment-relevant address information for own order only. Admin may assign delivery partner and update delivery status. No separate delivery-partner login in SRS's three primary roles.

## Components and client state

AddressForm, AddressSelector, DeliveryStatusCard, DeliveryAssignmentForm, DeliveryTimeline. Protect address data on public pages; render assignment as optional.

Place feature UI, hooks, API adapters, schemas and tests under `src/features/delivery/`. Route files should compose these modules, not contain business logic. Use typed fetch through the Next.js BFF, server components where appropriate, and React state/hooks for client forms and server-data refetch. Do not mirror authoritative totals/status/permission checks in persistent client state. Provide loading skeleton, empty state, retryable error, forbidden, validation and success feedback for each API-driven view. Use responsive layouts and keyboard-accessible controls.

## API integration

- `GET/POST /addresses` — customer; own address list; POST recipient,phone,line1,line2,city,district,postalCode
- `PATCH/DELETE /addresses/:id` — customer owner; edit/delete saved address
- `GET /orders/:id/delivery` — participant/admin; scoped shipment status
- `GET /admin/deliveries` — admin; filters
- `POST /admin/deliveries/:id/assign` — admin; partnerId
- `POST /admin/deliveries/:id/status` — admin; targetStatus,reason
- `GET/POST /admin/delivery-partners` — admin; name,contact,active

Consume domain `/api/v1` routes through the same-origin Next.js BFF. Never call database or Gemini from browser code. Use shared contract types; refetch affected views after successful mutations. Mock responses must match contract and be explicitly dev/test-only.

## Domain constraints the UI must respect

Address owned by customer; immutable address snapshot copied into order; editing saved address does not change existing order. Delivery 1:1 Order; DeliveryPartner optional registry; DeliveryEvent records actor/time/status. Status UNASSIGNED, ASSIGNED, OUT_FOR_DELIVERY, DELIVERED, CANCELLED. Dispatch only after Packed; delivery completion updates Order state and inventory in same transaction. Admin handles operational updates for prototype. Restrict address projections and avoid PII in logs/events.

## Implementation steps

1. Add address form and selector before checkout.
2. Build customer delivery card and event timeline.
3. Build admin delivery table and partner registry/assignment form.
4. Show status actions only if permitted and refresh linked order detail.
5. Test mobile address entry and privacy.

## Acceptance tests / definition of done

Customer selects owned address; edit saved address does not mutate paid order; unauthorized address lookup fails; dispatch before packing rejected; delivered updates both records and stock exactly once.

- [ ] Every listed FR is implemented or explicitly marked deferred with reason.
- [ ] Contracts match counterpart feature and shared API definitions.
- [ ] Happy path, empty/error state or error response, permission denial and relevant boundary cases tested.
- [ ] No placeholders masquerade as live data; no real payments or unapproved AI sources.
