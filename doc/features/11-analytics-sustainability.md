# Analytics and sustainability

**Requirement coverage:** FR-48, FR-49, FR-50, FR-51  
**SRS phase:** 2 (some prerequisite functionality may be implemented earlier)  
**Dependencies:** 06,07,10; 12 for yield history

The requirements below come from Farmora SRS v1.0. Routes, schemas, implementation decisions and acceptance scenarios are proposed engineering specifications, not quotations from the SRS. Read [shared API contract](../../shared/API-CONTRACT.md), [decisions](../../shared/DECISIONS.md) and the counterpart feature before modifying contracts.

## SRS requirements

### FR-48 — Farmer Analytics

Farmers shall have access to:

* Total sales  
* Revenue  
* Crop performance  
* Yield history  
* Average price  
* Order history  
* Customer ratings

### FR-49 — Customer Analytics

Customers shall be able to view:

* Purchase history  
* Spending summary  
* Favorite farms  
* Favorite crop categories

### FR-50 — Admin Analytics

Administrators shall be able to view:

* Total farmers  
* Total customers  
* Active farms  
* Active listings  
* Total orders  
* Revenue  
* Most popular crops  
* Regional demand  
* Supply trends

### FR-51 — SDG/Sustainability Analytics

The platform may present indicators related to:

* Resource efficiency  
* Reduced agricultural waste  
* Direct market access  
* Digital participation  
* Agricultural productivity

## Pages and user journeys

`/farmer/analytics`, `/customer/analytics`, `/admin/analytics`, `/admin/sustainability`. Farmer: sales, revenue, crop performance, yield, average price, orders, ratings. Customer: purchases, spending, favorite farms/categories. Admin: users, active farms/listings, orders, revenue, popular crops, regional demand, supply trends. Sustainability indicators optional and explicitly labeled measured/proxy/unavailable.

## Components and client state

MetricCard, DateRangeFilter, RevenueChart, CropPerformanceChart, DemandChart, SupplyChart, YieldHistoryChart, SustainabilityIndicator, AccessibleDataTable. Show currency/unit and date range; distinguish no data from zero.

Place feature UI, hooks, API adapters, schemas and tests under `src/features/analytics-sustainability/`. Route files should compose these modules, not contain business logic. Use typed fetch through the Next.js BFF, server components where appropriate, and React state/hooks for client forms and server-data refetch. Do not mirror authoritative totals/status/permission checks in persistent client state. Provide loading skeleton, empty state, retryable error, forbidden, validation and success feedback for each API-driven view. Use responsive layouts and keyboard-accessible controls.

## API integration

- `GET /analytics/farmer` — farmer; from,to,groupBy -> own metrics/time series
- `GET /analytics/customer` — customer; from,to,groupBy -> own spending/preferences
- `GET /analytics/admin` — admin; from,to,groupBy,region -> platform aggregates
- `GET /analytics/sustainability` — admin; from,to -> indicator,definition,value,unit,quality,coverage

Consume domain `/api/v1` routes through the same-origin Next.js BFF. Never call database or Gemini from browser code. Use shared contract types; refetch affected views after successful mutations. Mock responses must match contract and be explicitly dev/test-only.

## Domain constraints the UI must respect

Use SQL aggregates over delivered paid non-refunded orders for realized sales; report placed order count separately. Revenue = product subtotal less refunds; farmer net excludes commission; platform commission separate; delivery fees separate. Average price weighted by quantity per crop/unit, do not mix units. Favorite farms/categories by delivered purchase count. Supply = approved available listing quantity by unit; demand proxy = ordered quantity, label as proxy. Yield history uses actual HarvestRecord and separate predictions. Sustainability direct-market participation = distinct farmers with delivered orders; waste/resource savings require actual data, otherwise unavailable. Date range UTC boundaries, display Asia/Dhaka as product default proposal.

## Implementation steps

1. Build role dashboard cards and date filters; use mock contract until API ready.
2. Render charts and accessible table alternative.
3. Add metric definitions, currency, unit and empty states.
4. Build sustainability view with evidence quality labels.
5. Verify role-specific numbers with seeded dataset.

## Acceptance tests / definition of done

Farmer cannot see platform or another farmer private metrics; totals match seeded orders and refunds; no data distinct from zero; mixed units remain separate; unavailable waste/efficiency metric is not fabricated.

- [ ] Every listed FR is implemented or explicitly marked deferred with reason.
- [ ] Contracts match counterpart feature and shared API definitions.
- [ ] Happy path, empty/error state or error response, permission denial and relevant boundary cases tested.
- [ ] No placeholders masquerade as live data; no real payments or unapproved AI sources.
