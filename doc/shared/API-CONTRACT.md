# Shared API and integration contract (proposed v1)

## Ownership and routing

Browser → Next.js UI and same-origin BFF → Express `/api/v1` → PostgreSQL; server-only Gemini for RAG. Better Auth runs in Next.js server; domain API is private to BFF where possible. Express owns business rules. All domain paths below have prefix `/api/v1`. Maintain typed contracts; OpenAPI optional.

## Transport and conventions

- JSON request/response, camelCase; UUID string IDs; ISO 8601 UTC timestamps; `YYYY-MM-DD` for crop dates. Use ISO country/currency conventions when relevant; currency BDT. Integer minor unit amounts (e.g. `6500` = ৳65.00); decimal quantity serialized as string, no JS floating point monetary arithmetic. `unit` mandatory. `area` decimal + unit, normalize to m² backend. Do not send DB Prisma Decimal/BigInt directly; map into DTOs.
- Collection: `{"data":[...],"meta":{"page":1,"limit":20,"total":42}}`; object: `{"data":{...}}`; `204` only when explicitly no content. `page` default 1; `limit` default 20, max 100; stable tie-breaker ID. Filters and sort allow-listed.
- Error: `{"error":{"code":"INSUFFICIENT_STOCK","message":"Available quantity changed","details":{},"requestId":"..."}}`. Standard HTTP 400 invalid input, 401 unauthenticated, 403 forbidden, 404 absent/inaccessible object (avoid enumeration), 409 state/stock/duplicate conflict, 422 incomplete domain inputs, 429 rate limit, 503 optional dependency unavailable. No stack traces or secret data. Validation error details map field names to messages.
- State mutations return updated entity or documented result, never optimistic authorization. Header `Idempotency-Key` on checkout/payment creation; scope by actor+operation, store request hash and response; conflict for key reuse with different body. Status commands must be replay-safe and transactional.
- Better Auth owns browser sessions. BFF validates session, enforces trusted origin on mutations, signs short-lived internal JWT; Express verifies issuer/audience/signature/expiry and loads current domain role/status. See [AUTH-INTEGRATION.md](AUTH-INTEGRATION.md). No direct browser JWT or refresh endpoint. Do not automatically retry unsafe mutations without idempotency.
- Roles: FARMER, CUSTOMER, ADMIN; ACTIVE/SUSPENDED user. Object ownership checked in backend query/service and admin routes protected. Public endpoints return whitelisted fields only. Admin role changes require elevated permission. No PII, payment credentials, tokens or AI prompts in logs. Public images validated and served via safe media adapter; private evidence through authorized access.
- Notifications use REST polling while visible and refetch on focus. PostgreSQL durable records are authoritative.

## Example DTOs (minimal proposed contract)

```ts
export type Role = 'FARMER' | 'CUSTOMER' | 'ADMIN';
export type ListingType = 'HARVESTED' | 'PREORDER';
export type OrderStatus = 'PLACED'|'CONFIRMED'|'PREPARING'|'HARVESTED'|'PACKED'|'OUT_FOR_DELIVERY'|'DELIVERED'|'REJECTED'|'CANCELLED';
export type PaymentStatus = 'PENDING'|'SUCCESSFUL'|'FAILED'|'REFUNDED';
export type DeliveryStatus = 'UNASSIGNED'|'ASSIGNED'|'OUT_FOR_DELIVERY'|'DELIVERED'|'CANCELLED';
export type Money = { amountMinor: number; currency: 'BDT' };
export type Quantity = { value: string; unit: string };
export type ApiResponse<T> = { data: T };
export type Paginated<T> = { data: T[]; meta: {page:number;limit:number;total:number} };
export interface ListingSummary {
  id:string; cropName:string; farmerId:string; farmId:string;
  listingType:ListingType; availableQuantity:Quantity; unitPrice:Money;
  expectedHarvestDate:string|null; availability:'AVAILABLE'|'OUT_OF_STOCK'|'UNAVAILABLE';
  imageUrls:string[]; farmerRating:number|null;
}
export interface OrderSummary {
  id:string; farmerId:string; customerId:string; status:OrderStatus;
  paymentStatus:PaymentStatus; deliveryStatus:DeliveryStatus;
  total:Money; createdAt:string; allowedActions:string[];
}
export interface AiAnswer {
  status: 'ANSWERED'|'INSUFFICIENT_EVIDENCE';
  answer: string; sources: {id:string;title:string;url?:string;asOf?:string}[];
  disclaimer: string;
}
```

Backend DTOs must expand these examples with full feature fields. Validate AI citation IDs against retrieved sources and return only safe, authorized source URLs.

## State machines and transaction invariants

**Cultivation:** LAND_PREPARATION → PLANTING → GERMINATION → GROWTH → FLOWERING → FRUIT_GRAIN_DEVELOPMENT → HARVEST. Same-stage updates allowed; forward steps only, no silent corrections. Harvest actual quantity recorded once; a cycle may have multiple listings but one confirmed harvest record in prototype.

**Verification:** PENDING → APPROVED or REJECTED; rejected can reapply. Listing moderation DRAFT → PENDING_REVIEW → APPROVED/REJECTED; approved may SUSPEND/REMOVE, suspended may be resubmitted; availability calculated independently. Only approved farmer/farm and listing visible under proposed verification policy.

**Checkout:** QUOTED (no inventory hold) → checkout PENDING_PAYMENT (reserve) → COMPLETED (payment success + orders + stock commitment in one transaction) or FAILED/EXPIRED/CANCELLED (release hold). Lock stock rows in stable ID order and ensure nonnegative availability; retry transaction serialization conflicts safely. Expiry worker and payment compete on the same checkout row; expired sessions cannot finalize. Order only exists after successful checkout. Payment PENDING → SUCCESSFUL/FAILED; SUCCESSFUL → REFUNDED when full refund; partial allocation refunds tracked by amounts. Group payment allocations sum to total; commission not charged on delivery fee.

**Order:** PLACED → CONFIRMED → PREPARING → HARVESTED → PACKED → OUT_FOR_DELIVERY → DELIVERED. Farmer may reject PLACED → REJECTED. Customer cancellation request accepted through HARVESTED; admin resolves only while still eligible; approved becomes CANCELLED and refund/stock release atomic. Terminal statuses no further normal transitions. For already harvested stock, record HARVESTED after PREPARING when confirmed harvest exists. For preorder wait for harvest and quantity reconciliation. All order items must satisfy harvest requirements before packing. Admin delivery update moves Packed to Out for Delivery and then Delivered. Append order events for each transition; if same status already achieved return existing state for replay. Inventory reservedQty includes checkout holds and paid unfulfilled orders; soldQty tracks delivered quantity; available = totalAllocated - reservedQty - soldQty. On fulfillment move commitment to sold, on eligible cancellation release commitment exactly once. If actual harvest below committed quantity, stop packing, flag exception, require manual resolution and do not fabricate stock. Do not lower totalAllocated below commitments.

**Dispute:** OPEN → IN_REVIEW → RESOLVED. Resolution alone does not refund or change order state; use authorized commerce service.

## Integration example

1. Customer gets `/marketplace/listings`, adds item through `/cart/items/:listingId`, chooses address.
2. `/checkout/quote` returns quoteId, immutable quoted totals/expiry and farmer grouping. `/checkout` with same quote and idempotency key returns checkoutId and expiresAt, or 409 if stock/price changed.
3. `/payments/:checkoutId/simulate` returns completed checkout and order IDs on success. Network timeout: query `/checkout/:id` before retrying with same key. No fabricated order confirmation.
4. Farmer accepts own order, updates preparing/harvested/packed. Admin dispatches and delivers through delivery endpoint. Customer tracks order timeline. Review only after delivered.
5. Optional outbox workers notify users. AgriAI consumes authorized data but cannot alter this flow.

## Nonfunctional and security gates

Validate all DTOs (whitelist unknown fields, reject invalid enums), output projections, role/ownership, file content/MIME/size limits and safe file names. HTTPS in production; rate-limit auth, uploads and AI. Audit privileged mutations. PostgreSQL backups and tested restore; structured logging, correlation IDs and health endpoints. Outbox retries must not duplicate commerce. Gemini failure returns explicit degraded state. Test Firefox/Chrome/Edge/Safari as per SRS; test mobile and desktop, accessible focus, labels, contrast and error summaries.
