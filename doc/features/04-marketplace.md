# Marketplace, search and listings

**Requirement coverage:** FR-13, FR-14, FR-15, FR-16, FR-17  
**SRS phase:** 1 (some prerequisite functionality may be implemented earlier)  
**Dependencies:** 02,03; review aggregates from 10; admin moderation 14

The requirements below come from Farmora SRS v1.0. Routes, schemas, implementation decisions and acceptance scenarios are proposed engineering specifications, not quotations from the SRS. Read [shared API contract](../../shared/API-CONTRACT.md), [decisions](../../shared/DECISIONS.md) and the counterpart feature before modifying contracts.

## SRS requirements

### FR-13 — Crop Listing

Farmers shall be able to publish crop listings.

A listing shall include:

* Crop name  
* Quantity  
* Price  
* Unit  
* Farm  
* Expected harvest date  
* Availability status  
* Cultivation information  
* Images

### FR-14 — Pre-Order Listing

Farmers shall be able to list crops that are not yet harvested.

### FR-15 — Marketplace Search

Customers shall be able to search by:

* Crop  
* Farm  
* Location  
* Price  
* Availability  
* Expected harvest date

### FR-16 — Marketplace Filtering

Customers shall be able to filter products using:

* Price range  
* Crop category  
* Location  
* Organic/conventional  
* Harvest timeframe  
* Farmer rating

### FR-17 — Product Details

Customers shall be able to view:

* Crop details  
* Farm information  
* Farmer profile  
* Cultivation progress  
* Expected harvest  
* Available quantity  
* Price  
* Reviews

## Pages and user journeys

Public `/marketplace`, `/marketplace/[listingId]`; farmer `/farmer/listings`, `/farmer/listings/new`, `/farmer/listings/[listingId]/edit`. Product cards distinguish available harvest and preorder. Filter crop, farm, location, price, availability, harvest date, category, farming method and farmer rating. Product detail includes quantity, unit, price, farm, farmer, approved progress, expected harvest and reviews. Compare selected products side-by-side (SRS introduction objective).

## Components and client state

ListingForm, ProductCard, ProductGrid, SearchBar, FilterPanel, SortSelect, ProductDetails, CompareDrawer, StockBadge, ReviewSummary. URL query parameters drive search; mobile filters use sheet; disable purchase for unavailable items.

Place feature UI, hooks, API adapters, schemas and tests under `src/features/marketplace/`. Route files should compose these modules, not contain business logic. Use typed fetch through the Next.js BFF, server components where appropriate, and React state/hooks for client forms and server-data refetch. Do not mirror authoritative totals/status/permission checks in persistent client state. Provide loading skeleton, empty state, retryable error, forbidden, validation and success feedback for each API-driven view. Use responsive layouts and keyboard-accessible controls.

## API integration

- `GET /marketplace/listings` — public; q,crop,farm,location,minPrice,maxPrice,category,method,availability,harvestFrom,harvestTo,minRating,page,limit,sort
- `GET /marketplace/listings/:id` — public; public detail + reviews summary + public cultivation events
- `GET /listings` — farmer; own listings
- `POST /listings` — farmer; cycleId,type,quantity,unit,price,expectedHarvestDate,description,imageIds
- `PATCH /listings/:id` — farmer owner; allowed fields and quantity adjustments
- `POST /listings/:id/submit` — farmer owner; submit for approval
- `POST /listings/:id/unpublish` — farmer owner; remove from public sale

Consume domain `/api/v1` routes through the same-origin Next.js BFF. Never call database or Gemini from browser code. Use shared contract types; refetch affected views after successful mutations. Mock responses must match contract and be explicitly dev/test-only.

## Domain constraints the UI must respect

Listing links cycle/farm/farmer/crop; type HARVESTED or PREORDER; separate moderation and availability state. Store totalAllocated, reservedQty, soldQty; available = totalAllocated - reservedQty - soldQty, never negative. SoldQty denotes fulfilled quantity, reservedQty paid unfulfilled. Sum allocated across active listings <= confirmed harvest for harvested listings; preorder uses farmer-declared capacity, not ML guarantee. Use same cycle unit in prototype. Listing price integer minor units in BDT; price filters compare only same unit (UI labels unit). Validate ownership, farmer/farm approval and moderation. Edits cannot reduce below commitments; price edits never alter paid order snapshots; material changes return to review. Public only approved/published and not suspended.

## Implementation steps

1. Build product card/detail and mock empty/loading/error states.
2. Implement query-param search/filter/sort with pagination; debounce text input.
3. Build listing create/edit, image selection and submission workflow.
4. Display availability and moderation separately; show reasons for rejection.
5. Integrate cart action and compare UI; preserve search state on back navigation.

## Acceptance tests / definition of done

Customer sees only approved listings; each filter changes result correctly; preorder visually distinct; invalid quantity/price rejected; suspended farmer listing disappears; order snapshots unchanged on later price changes.

- [ ] Every listed FR is implemented or explicitly marked deferred with reason.
- [ ] Contracts match counterpart feature and shared API definitions.
- [ ] Happy path, empty/error state or error response, permission denial and relevant boundary cases tested.
- [ ] No placeholders masquerade as live data; no real payments or unapproved AI sources.
