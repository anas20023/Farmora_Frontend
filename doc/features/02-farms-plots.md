# Farmer profile, farms and plots

**Requirement coverage:** FR-06, FR-07, FR-08  
**SRS phase:** 1 (some prerequisite functionality may be implemented earlier)  
**Dependencies:** 01; media contract; admin verification 14

The requirements below come from Farmora SRS v1.0. Routes, schemas, implementation decisions and acceptance scenarios are proposed engineering specifications, not quotations from the SRS. Read [shared API contract](../../shared/API-CONTRACT.md), [decisions](../../shared/DECISIONS.md) and the counterpart feature before modifying contracts.

## SRS requirements

### FR-06 — Farmer Profile

The system shall allow farmers to maintain:

* Name  
* Profile photo  
* Contact information  
* Farm description  
* Farming experience  
* Farming practices  
* Location  
* Verification status

### FR-07 — Farm Registration

Farmers shall be able to register one or more farms.

Each farm shall contain:

* Farm name  
* Location  
* Approximate area  
* Soil type  
* Description  
* Available crops  
* Images

### FR-08 — Plot Management

Farmers shall be able to divide farms into multiple plots.

Each plot shall have:

* Plot ID  
* Area  
* Crop  
* Planting date  
* Expected harvest date  
* Status

## Pages and user journeys

`/farmer/profile`, `/farmer/farms`, `/farmer/farms/new`, `/farmer/farms/[farmId]`, `/farmer/farms/[farmId]/plots/[plotId]`; public `/farms/[farmId]`, `/farmers/[farmerId]` show approved public fields. Profile editor includes contact, description, experience, practices, location and photo. Farm forms include name, location, area, soil, description and images. Plot editor includes identifier, area, crop display, dates and status.

## Components and client state

FarmerProfileForm, FarmCard, FarmForm, PlotTable, PlotForm, LocationInput, MediaUploader, VerificationStatus. Optional map enhancement; address/location text remains usable without provider.

Place feature UI, hooks, API adapters, schemas and tests under `src/features/farms-plots/`. Route files should compose these modules, not contain business logic. Use typed fetch through the Next.js BFF, server components where appropriate, and React state/hooks for client forms and server-data refetch. Do not mirror authoritative totals/status/permission checks in persistent client state. Provide loading skeleton, empty state, retryable error, forbidden, validation and success feedback for each API-driven view. Use responsive layouts and keyboard-accessible controls.

## API integration

- `GET/PATCH /farmers/me` — farmer; own profile; PATCH description,experience,practices,location,contact,profilePhotoId
- `GET /farmers/:id` — public; approved public profile
- `GET/POST /farms` — farmer (own); POST name,location,area,areaUnit,soilType,description,imageIds
- `GET/PATCH /farms/:id` — farmer owner; farm record and editable fields
- `GET /public/farms/:id` — public; approved public farm + published crop summaries
- `GET/POST /farms/:id/plots` — farmer owner; plot code,area,areaUnit
- `GET/PATCH /plots/:id` — farmer owner; code,area,areaUnit,status (crop/dates derive from cycle)
- `POST /farms/:id/verification` — farmer owner; submit request
- `POST /media` — authenticated; multipart file,purpose -> mediaId,url if public

Consume domain `/api/v1` routes through the same-origin Next.js BFF. Never call database or Gemini from browser code. Use shared contract types; refetch affected views after successful mutations. Mock responses must match contract and be explicitly dev/test-only.

## Domain constraints the UI must respect

FarmerProfile includes practices/location/contact visibility; Farm belongs to FarmerProfile, contains area normalized to m², location, soilType, images, verificationStatus. Plot belongs to Farm; unique code within farm; status from operational state and current crop cycle. Plot area positive, sum of plot areas <= farm area (transaction + row lock). Do not hard-delete farms with orders or active cycles; archive is a later explicit workflow. Public responses omit private contact and precise location unless approved for public display. Media ownership and purpose validated.

## Implementation steps

1. Implement profile form with read-only verification badge.
2. Create farm list, detail and create/edit forms with unit selectors.
3. Add plot creation/edit and display area remaining; use crop links from feature 03.
4. Integrate image uploads and progress/failure UI.
5. Build public-safe farm and farmer profiles.

## Acceptance tests / definition of done

Farmer can register multiple farms, add multiple plots, see updated area; oversize plot rejected; another farmer cannot read/edit private plot; private verification images never appear in public profile; public crop list includes only published listings.

- [ ] Every listed FR is implemented or explicitly marked deferred with reason.
- [ ] Contracts match counterpart feature and shared API definitions.
- [ ] Happy path, empty/error state or error response, permission denial and relevant boundary cases tested.
- [ ] No placeholders masquerade as live data; no real payments or unapproved AI sources.
