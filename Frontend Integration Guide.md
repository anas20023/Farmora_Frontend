# Farmora — Frontend Integration Guide (Next.js BFF + Postman E2E)

This guide explains how `farmora_frontend` (Next.js App Router + HeroUI + Better Auth) connects cleanly to **Farmora Backend** (`/api/v1`), including authentication, request/response conventions, ImageKit uploads, checkout idempotency, AgriAI integration, and attached Postman test files.

---

## 1. Attached Postman Collection & Environment

Import both JSON files into **Postman** to browse and test the backend's **121 routes**. Every request has saved examples with the request URL, headers, any input body, and a corresponding response.

- **Postman Collection (9 folders, 121 requests, saved examples, and auto-chaining scripts)**
  [`postman/Farmora_Backend_E2E.postman_collection.json`](./postman/Farmora_Backend_E2E.postman_collection.json)
- **Postman Local Environment (seeded IDs and token slots)**
  [`postman/Farmora_Local.postman_environment.json`](./postman/Farmora_Local.postman_environment.json)

### Quick Postman Setup
1. Start the backend & seed sample data (`10–15` records per domain):
   ```bash
   npm run dev
   npm run db:seed
   ```
2. Open Postman -> **Import** -> select both JSON files inside `postman/`.
3. Select the **`Farmora Local (Seeded)`** environment in the top-right dropdown.
4. Set `buyerJwt`, `farmerJwt`, and `adminJwt` (RS256 tokens signed by your Better Auth JWKS key for `seed_buyer_01`, `seed_farmer_01`, and `seed_admin_01`).
5. Run **Add/Update Cart Item** in Folder 05, then send **Quote Checkout**, **Create Checkout Session**, and **Simulate Payment Success** in order. Postman scripts store `quoteId`, `checkoutId`, and `createdOrderId`.
6. Open a request's **Examples** to inspect the saved payloads. The examples use seeded data and simulated provider responses. Use `applicantJwt` for the optional role application flow so approval can update a separate account.

---

## 2. Architecture & Authentication (Better Auth -> Next.js BFF -> Express)

```text
Browser (Better Auth Session Cookie)
   │
   ▼  (Same-origin Next.js Route Handler / Server Action)
Next.js BFF
   ├─ 1. Validates Better Auth session server-side
   ├─ 2. Signs short-lived RS256 internal JWT (sub, email, role)
   │     published at GET /api/auth/jwks
   ▼
Express API (http://localhost:5000/api/v1/*)
   ├─ Verifies RS256 signature, issuer, audience & expiry via JWKS
   ├─ Loads live user.role, banned status & profiles from PostgreSQL
   └─ Enforces RBAC, ownership, rate limits & Zod validation
```

### Important Auth Rules for Frontend
- **Never send browser-trusted roles or user IDs in `req.body`:** Express reads identity strictly from the verified JWT `sub` and live PostgreSQL records.
- **Role values in DB / JWT:** `'buyer'` (customer), `'farmer'`, `'admin'`.
- **Example Next.js BFF Fetch Helper:**
  ```ts
  // Example server-side BFF proxy helper in Next.js
  export async function callFarmoraApi<T>(
    path: string,
    internalJwt: string,
    init: RequestInit = {},
  ): Promise<T> {
    const res = await fetch(`${process.env.FARMORA_API_URL}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${internalJwt}`,
        ...(init.headers ?? {}),
      },
      cache: 'no-store',
    });

    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json?.error?.message || `API error ${res.status}`);
    }
    return json;
  }
  ```

---

## 3. Transport, Envelopes, Money & Units

### Standard Response Envelopes
- **Success:**
  ```json
  {
    "success": true,
    "message": "Optional status message",
    "data": {},
    "meta": { "page": 1, "limit": 20, "total": 42, "totalPages": 3 }
  }
  ```
  *(Note: `GET /api/v1/admin/role-requests` returns `pagination` alongside `data`.)*
- **Error:**
  ```json
  {
    "success": false,
    "error": {
      "code": "INSUFFICIENT_STOCK",
      "message": "Human-readable error message",
      "details": {}
    },
    "requestId": "uuid-from-X-Request-Id"
  }
  ```
- **Standard HTTP Status Codes:**
  - `400` Validation / malformed UUID or query error
  - `401` Missing, expired, or invalid JWT
  - `403` Forbidden role, unverified farmer, or banned/suspended account
  - `404` Record not found or inaccessible to current user
  - `409` State conflict, insufficient stock, stale quote, or idempotency payload mismatch
  - `422` Unprocessable domain input (e.g., plot exceeds farm area, invalid image magic bytes)
  - `429` Sliding-window rate limit or daily AI quota exceeded (check `Retry-After`)
  - `503` Optional external provider unavailable (Gemini / ImageKit unconfigured or down)

### Money & Quantities
- **Currency:** `BDT` (`৳`).
- **Money Fields:** Backend provides integer minor units (`*Minor`, e.g., `8500` = `৳85.00`) alongside formatted decimal strings (`"85.00"`). **Always display server-computed totals**—never calculate authoritative order totals or commission in the browser.
- **Quantities:** Sent and returned as decimal strings (`"5.000"`) paired with `unit` (`kg`, `piece`, `bunch`, etc.).

---

## 4. Feature-by-Feature Frontend Integration Map

### A. User Profile & Role Onboarding
| Action | Method & Path | Auth | Notes |
|---|---|---|---|
| Get own profile | `GET /api/v1/users/me` | Any logged-in user | Returns user + `farmerProfile` / `buyerProfile` |
| Update name / avatar | `PATCH /api/v1/users/me` | Any logged-in user | Updates `name`, `displayUsername`, `image` |
| Apply for Farmer/Buyer | `POST /api/v1/users/apply-role` | Any logged-in user | `{ wished_role: "farmer" \| "buyer", phone, bio? }` |
| Check application status | `GET /api/v1/users/role-application` | Any logged-in user | Poll or display `PENDING` / `APPROVED` / `REJECTED` |

### B. ImageKit Media Uploads (Crop & Listing Photos)
Two supported integration patterns—pick whichever fits your UI component best:

1. **Option 1 — Direct Browser Upload via ImageKit SDK (Recommended for large/multiple files):**
   - Call `GET /api/v1/media/auth?purpose=LISTING_IMAGE` (or `CROP_PROGRESS` / `PROFILE`) through your BFF.
   - Use the returned `{ token, expire, signature, publicKey, urlEndpoint, folder }` with ImageKit's client SDK.
2. **Option 2 — Server Proxy Upload (Simple JSON Base64):**
   - Call `POST /api/v1/media/upload` with `{ filename, mimeType: "image/jpeg" | "image/png" | "image/webp", purpose, dataBase64 }`.
   - Enforces max **5 MiB** and verifies actual JPEG/PNG/WebP magic bytes.
3. **Delete Uploaded Asset:** `DELETE /api/v1/media/:fileId` (`farmer` or `admin`).

### C. Farmer Workspace (Farms, Plots, Crops & Listings)
- **Profile & Farms:** `GET/PATCH /api/v1/farmer/me`, `GET/POST /api/v1/farmer/farms`, `GET/PATCH/DELETE /api/v1/farmer/farms/:farmId`
- **Plots:** `GET/POST /api/v1/farmer/farms/:farmId/plots`, `GET/PATCH/DELETE /api/v1/farmer/plots/:plotId` *(Supports `m2`, `sqft`, `acre`, `hectare`, `decimal`/`shotok`, `katha`, `bigha`.)*
- **Crops & Progress:** `GET /api/v1/crop-types`, `POST /api/v1/plots/:plotId/crop-cycles`, `GET/PATCH /api/v1/crop-cycles/:cycleId`, `GET/POST /api/v1/crop-cycles/:cycleId/progress`, `POST /api/v1/crop-cycles/:cycleId/harvest`
- **Listings:** `GET/POST /api/v1/listings`, `GET/PATCH /api/v1/listings/:id`, `POST /api/v1/listings/:id/submit`, `POST /api/v1/listings/:id/unpublish`
  - **UI Tip:** Only `APPROVED` farmers can create/submit listings; material edits (`price`, `quantity`, `title`) automatically return an active listing to `PENDING_REVIEW`.

### D. Public Marketplace & Buyer Shopping Flow
1. **Browse & Filter:** `GET /api/v1/marketplace/listings` (`q`, `category`, `listingType`, `minPrice`, `maxPrice`, `minRating`, `sortBy`, `page`, `limit`), `GET /api/v1/marketplace/listings/:id`, `GET /api/v1/marketplace/listings/:id/reviews`, `GET /api/v1/farmers/:id/ratings`.
2. **Addresses & Cart:** `GET/POST/PATCH/DELETE /api/v1/addresses`, `GET /api/v1/cart`, `PUT/DELETE /api/v1/cart/items/:listingId`, `DELETE /api/v1/cart`.
3. **Checkout & Simulated Payment (Important `Idempotency-Key` Rule):**
   - Step 1: `POST /api/v1/checkout/quote` with `{ addressId, customerNote? }` -> returns farmer-grouped subtotals, delivery fees, `quoteId`, and 15-minute `expiresAt`.
   - Step 2: `POST /api/v1/checkout` with header **`Idempotency-Key: <uuid>`** and `{ addressId, quoteId, customerNote? }` -> locks stock for 15 minutes (`PENDING_PAYMENT`). If stock or price changed since quote, handles `409 QUOTE_STALE` or `409 INSUFFICIENT_STOCK` by prompting user to refresh quote.
   - Step 3: `POST /api/v1/payments/:checkoutId/simulate` with header **`Idempotency-Key: <uuid>`** and `{ outcome: "SUCCESS" | "FAIL", paymentMethod: "SIMULATED" }` -> creates one order per farmer!
   - Optional Cancel: `POST /api/v1/checkout/:id/cancel` releases unpaid holds immediately.

### E. Orders, Delivery, Reviews, Disputes & Notifications
- **Orders:** `GET /api/v1/orders`, `GET /api/v1/orders/:id` (use `data.allowedActions` from the backend to enable/disable UI buttons!), `POST /api/v1/orders/:id/accept`, `POST /api/v1/orders/:id/reject`, `POST /api/v1/orders/:id/status`, `POST /api/v1/orders/:id/cancellation-requests`.
- **Payments & Delivery Tracking:** `GET /api/v1/payments/:id`, `GET /api/v1/orders/:id/payment`, `GET /api/v1/orders/:id/delivery`.
- **Reviews & Disputes:** `POST /api/v1/orders/:id/items/:itemId/review` (`DELIVERED` orders only), `GET /api/v1/reviews/me`, `POST/GET /api/v1/disputes`, `GET /api/v1/disputes/:id`, `POST /api/v1/disputes/:id/messages`.
- **Notifications (REST Polling — No WebSockets):**
  - Poll `GET /api/v1/notifications/unread-count` periodically while tab is visible + on window focus.
  - List via `GET /api/v1/notifications`, mark single read via `PATCH /api/v1/notifications/:id/read`, or `POST /api/v1/notifications/read-all`.

### F. Analytics, Sustainability & AgriAI
- **Analytics:** `GET /api/v1/analytics/farmer`, `GET /api/v1/analytics/customer`, `GET /api/v1/analytics/admin`, `GET /api/v1/analytics/sustainability` (`from`, `to`, `groupBy=day|month`).
  - **UI Tip:** In `/analytics/sustainability`, any indicator with `quality === "UNAVAILABLE"` and `value === null` must display *"Not Available"* (never `0`).
- **Preferences & Recommendations:** `GET/PATCH /api/v1/preferences/me`, `GET /api/v1/recommendations/customer`, `GET /api/v1/recommendations/farmer`.
- **AgriAI Chat:** `POST/GET /api/v1/ai/conversations`, `GET/DELETE /api/v1/ai/conversations/:id`, `POST /api/v1/ai/conversations/:id/messages`.
  - **UI Tip:** Always render `data.sources` citations + `data.disclaimer` below every assistant answer, and show a friendly *"AgriAI is temporarily unavailable"* banner on `503`.

### G. Admin Operations (`/api/v1/admin/*`, `role === 'admin'`)
- Users & Roles: `GET /users`, `PATCH /users/:userId/status`, `PATCH /users/:userId/role`, `GET /role-requests`, `PATCH /role-requests/:type/:profileId`
- Moderation & Disputes: `GET /listings`, `POST /listings/:id/moderate`, `GET /reviews`, `POST /reviews/:id/remove`, `POST /disputes/:id/resolve`, `GET /audit`
- Commission & Delivery: `GET/PATCH /settings/commission`, `GET /deliveries`, `POST /deliveries/:id/assign`, `POST /deliveries/:id/status`
- AI & Knowledge Base: `GET /ai/metrics`, `GET/POST /knowledge`, `POST /knowledge/:id/approve`

---

## 5. Pre-Seeded Test Accounts (`npm run db:seed`)

| User ID | Role | Email | Key Pre-Seeded Purpose |
|---|---|---|---|
| `seed_admin_01` | `admin` | `seed.admin@farmora.local` | Approve listings (`{{pendingListingId}}`), assign/dispatch deliveries, inspect analytics & RAG knowledge |
| `seed_farmer_01` | `farmer` | `seed.farmer1@farmora.local` | Owns `{{farmId}}`, `{{plotId}}`, `{{activeListingId}}`, `{{placedOrderId}}`, `{{harvestedOrderId}}` |
| `seed_buyer_01` | `buyer` | `seed.buyer1@farmora.local` | Owns `{{addressId}}`, `{{deliveredOrderId}}`, `{{openDisputeId}}`, buyer preferences & notifications |
