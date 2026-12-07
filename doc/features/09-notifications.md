# Notifications

**Requirement coverage:** FR-55, FR-57  
**SRS phase:** 2 (some prerequisite functionality may be implemented earlier)  
**Dependencies:** 01,06,07,08; AgriAI recommendations later

The requirements below come from Farmora SRS v1.0. Routes, schemas, implementation decisions and acceptance scenarios are proposed engineering specifications, not quotations from the SRS. Read [shared API contract](../../shared/API-CONTRACT.md), [decisions](../../shared/DECISIONS.md) and the counterpart feature before modifying contracts.

## SRS requirements

### FR-55 — System Notifications

The system shall notify users about relevant events.

Examples:

New Order  
Order Accepted  
Harvest Ready  
Payment Confirmation  
Crop Risk Alert (deferred with prediction scope)  
AI Recommendation

### FR-57 — Order Notifications

Customers shall receive notifications regarding order updates.

## Revised implementation

In-app notifications are durable PostgreSQL records; use REST polling, not socket infrastructure. Order, payment, harvest and delivery mutations insert notifications or outbox events in the same database transaction. No external cache or queue service. PostgreSQL outbox worker uses bounded batches, atomic claim/lease, retry backoff and unique event/recipient/type; recover expired claims after restart. Notifications never mutate domain state.

## API routes

- `GET /notifications` — authenticated; page,limit,unread
- `GET /notifications/unread-count` — authenticated; count
- `PATCH /notifications/:id/read` — recipient only
- `POST /notifications/read-all` — authenticated; own notifications

## Implementation steps
1. Build HeroUI bell, unread badge, list and mark-read actions.
2. Poll every 30 seconds while visible; refetch on focus and after relevant mutations, pause hidden tabs and abort on logout.
3. Link only to authorized detail screens; handle stale link, empty/error states and unread count.

## Acceptance tests / definition of done

A placed order creates one farmer notification; duplicate processing does not duplicate it; other users cannot read it; unread count converges after polling; process restart recovers pending events. No automated prediction alert is implemented.
