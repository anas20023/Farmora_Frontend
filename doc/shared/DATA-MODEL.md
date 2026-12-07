# Data model and migration plan (proposed)

SRS §25 lists User, Farmer, Farm, Plot, Crop, Listing and Order (Prediction deferred). The following expands them to support functional requirements; field and entity additions are engineering proposals. Backend migrations are authoritative; frontend consumes DTOs, not Prisma models.

| Entity | Key fields / relationships |
|---|---|
| Domain User | id, authUserId unique, name, email projection, phone, role, status, profilePhotoId, createdAt, updatedAt |
| Better Auth identity tables | Managed exclusively by Next.js Better Auth/Kysely migrations; user, session, account, verification; no duplicate credential store in Prisma |
| FarmerProfile | userId unique, description, experience, practices, location, contact, verificationStatus, rating aggregate |
| VerificationRequest | UUID, target type (FARMER/FARM), targetId, farmerId, evidence, status, review actor/reason |
| Farm | farmerId, name, location, areaM2, soilType, description, verificationStatus |
| Plot | farmId, unique farmId+code, areaM2, status; crop and dates via current cycle |
| Crop | name, category, variety; unique normalized identity |
| CropCycle | plotId, cropId, plantingDate, expectedHarvestDate, areaM2, method, seedInfo, fertilizerInfo, stage, status |
| CultivationEvent | cycleId, stage, occurredAt, notes, publicVisible, actorId |
| HarvestRecord | cycleId unique, quantity decimal, unit, harvestDate |
| MediaAsset | ownerId, storageKey, MIME, bytes, visibility, purpose; typed join tables for farm/cycle/listing/evidence |
| Listing | cycleId, farmerId, farmId, cropId, type, priceMinor, unit, totalAllocated, reservedQty, soldQty, expectedHarvestDate, moderationStatus |
| Cart / CartItem | customerId unique; cartId+listingId unique, quantity |
| Address | customerId, recipient, phone, address components |
| CheckoutQuote / CheckoutSession / CheckoutLine | quoteId, customerId, expiry, status, immutable address/totals; line listing and price/quantity snapshots |
| IdempotencyRecord | unique actorId+operation+key, requestHash, result reference |
| Order / OrderItem | checkoutId, farmerId, customerId, totals, address snapshot, state; immutable lines and quantities |
| OrderStatusEvent / CancellationRequest | orderId, actorId, status/reason/time; request and resolution status |
| Payment / PaymentAllocation / Refund | checkoutId unique, amount, status; orderId unique allocation; refund per approved cancellation or rejection |
| CommissionConfig | effective rateBps, changedBy; order snapshot values |
| Delivery / DeliveryPartner / DeliveryEvent | orderId unique, partner optional, status, actor/time |
| Review | customerId, orderId, orderItemId optional, farmerId, listingId optional, kind, rating, comment, visibility |
| Notification / OutboxEvent | recipient, type, entityRef, readAt; event ID, payload, attempt/state; unique event+recipient+type |
| Dispute / DisputeEvent | orderId, openedBy, status, resolution, actor/time |
| AuditEvent | actor, action, target, requestId, reason, redacted metadata, timestamp |
| AIRequestMetric | actorId (minimized), modelId, status, latencyMs, retrievalCount, citationCount, createdAt; no raw prompts |
| AIConversation / AIMessage | userId, conversationId, role, content, citations, createdAt |
| KnowledgeDocument / KnowledgeChunk | approved source, scope, owner, text, embedding, version, provenance |
| UserPreference / SearchEvent | userId, categories, price, region, optIn, bounded search event history |

## Relationships

```mermaid
erDiagram
 USER ||--o| FARMER_PROFILE : has
 FARMER_PROFILE ||--o{ FARM : owns
 FARM ||--o{ PLOT : contains
 PLOT ||--o{ CROP_CYCLE : grows
 CROP ||--o{ CROP_CYCLE : identifies
 CROP_CYCLE ||--o{ CULTIVATION_EVENT : records
 CROP_CYCLE ||--o| HARVEST_RECORD : yields
 CROP_CYCLE ||--o{ LISTING : supplies
 USER ||--o| CART : owns
 CART ||--o{ CART_ITEM : contains
 LISTING ||--o{ CART_ITEM : selected
 USER ||--o{ CHECKOUT_SESSION : starts
 CHECKOUT_SESSION ||--o{ CHECKOUT_LINE : snapshots
 CHECKOUT_SESSION ||--o{ ORDER : creates
 ORDER ||--|{ ORDER_ITEM : contains
 LISTING ||--o{ ORDER_ITEM : sold
 CHECKOUT_SESSION ||--o| PAYMENT : settles
 PAYMENT ||--o{ PAYMENT_ALLOCATION : allocates
 ORDER ||--o| PAYMENT_ALLOCATION : receives
 ORDER ||--o| DELIVERY : ships
 ORDER ||--o{ REVIEW : earns
 USER ||--o{ AI_CONVERSATION : chats
```

## Migration sequence

1. Better Auth identity schema separately; domain users/verification/audit/media; seed admin only from protected env/CLI.
2. Farmer profiles, farms, plots, crop catalog/cycles, progress and harvest.
3. Listings, moderation and inventory counters; indexes for public search.
4. Cart, addresses, quotes, checkout, idempotency, orders, payment/refund and delivery minimum; create transaction tests before UI integration.
5. Reviews, disputes, outbox/notifications and admin configuration. Add analytics query indexes .
6. AI knowledge/embeddings/conversations/preferences and AI request metrics. Enable pgvector in compatible PostgreSQL environment via explicit migration.

Use FK constraints, restrictive deletion for transactional records, check positive quantity/nonnegative amounts, decimal precision appropriate to units, and unique constraints (partial unique via SQL migration where Prisma schema cannot express). Enforce one active cycle per plot and review uniqueness with DB constraints. Use application validation plus database constraints; transactional inventory row locks use parameterized SQL only. Preserve order/payment snapshots and audit records. No destructive schema resets outside isolated local/test DB; test migration on staging and backup before deploy. Keep demo and production data separate.
