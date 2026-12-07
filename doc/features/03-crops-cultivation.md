# Crop and cultivation management

**Requirement coverage:** FR-09, FR-10, FR-11, FR-12  
**SRS phase:** 1 (some prerequisite functionality may be implemented earlier)  
**Dependencies:** 02

The requirements below come from Farmora SRS v1.0. Routes, schemas, implementation decisions and acceptance scenarios are proposed engineering specifications, not quotations from the SRS. Read [shared API contract](../../shared/API-CONTRACT.md), [decisions](../../shared/DECISIONS.md) and the counterpart feature before modifying contracts.

## SRS requirements

### FR-09 — Add Crop

Farmers shall be able to add a crop to a plot.

Required information may include:

* Crop name  
* Variety  
* Planting date  
* Estimated harvest date  
* Land area  
* Cultivation method  
* Seed information  
* Fertilizer information

### FR-10 — Cultivation Stage Tracking

The system shall support stages such as:

Land Preparation  
        ↓  
Planting  
        ↓  
Germination  
        ↓  
Growth  
        ↓  
Flowering  
        ↓  
Fruit/Grain Development  
        ↓  
Harvest

### FR-11 — Crop Progress Update

Farmers shall be able to update crop progress manually.

### FR-12 — Crop Images

Farmers shall be able to upload images showing cultivation progress.

## Pages and user journeys

`/farmer/crops`, `/farmer/plots/[plotId]/crops/new`, `/farmer/crops/[cycleId]`. Add crop form: crop name/category/variety, planting/estimated harvest dates, land area, method, seed and fertilizer information. Detail: stage stepper, update form, timeline, gallery and harvest information. Public listing details render selected cultivation progress, not private notes.

## Components and client state

CropForm, CultivationStepper, ProgressUpdateForm, CropTimeline, CropGallery, HarvestSummary. Use exact SRS stage names, display current stage from server, no local mutation of state.

Place feature UI, hooks, API adapters, schemas and tests under `src/features/crops-cultivation/`. Route files should compose these modules, not contain business logic. Use typed fetch through the Next.js BFF, server components where appropriate, and React state/hooks for client forms and server-data refetch. Do not mirror authoritative totals/status/permission checks in persistent client state. Provide loading skeleton, empty state, retryable error, forbidden, validation and success feedback for each API-driven view. Use responsive layouts and keyboard-accessible controls.

## API integration

- `GET /crop-types` — authenticated; catalog search
- `POST /plots/:id/crop-cycles` — farmer owner; cropName,category,variety,plantingDate,expectedHarvestDate,area,areaUnit,method,seedInfo,fertilizerInfo
- `GET /crop-cycles` — farmer; own cycles, filters
- `GET/PATCH /crop-cycles/:id` — farmer owner; cycle details / permitted cultivation metadata
- `GET/POST /crop-cycles/:id/progress` — farmer owner; stage,notes,occurredAt,imageIds,publicVisible
- `POST /crop-cycles/:id/harvest` — farmer owner; actualQuantity,unit,harvestDate

Consume domain `/api/v1` routes through the same-origin Next.js BFF. Never call database or Gemini from browser code. Use shared contract types; refetch affected views after successful mutations. Mock responses must match contract and be explicitly dev/test-only.

## Domain constraints the UI must respect

Separate Crop catalog (name/category/variety) from CropCycle (plotId,cropId,dates,area,method,seed/fertilizer,stage,status,actual harvest). CultivationEvent append-only contains stage, notes, time, actor, media IDs and publicVisible. One active cycle per plot in prototype; positive area <= plot area; harvest date >= planting. Stages ordered as SRS; allow same-stage updates and forward transitions, prohibit backward transition unless an audited correction policy is approved. Harvest confirmation records actual quantity; do not automatically create unapproved listings; reconcile shortages with orders (feature 06).

## Implementation steps

1. Create searchable crop form and date/area validation.
2. Build cycle list/detail and stage stepper.
3. Add progress events with images and explicit public visibility setting.
4. Add harvest confirmation form and warning if reservations exceed actual quantity.
5. Invalidate cycle, plot, listing and order queries after harvest.

## Acceptance tests / definition of done

All seven stages display in order; event with photo persists; invalid dates/stage rejected; second active cycle rejected; harvest is recorded once; public progress excludes private notes; insufficient harvest flags fulfillment issue.

- [ ] Every listed FR is implemented or explicitly marked deferred with reason.
- [ ] Contracts match counterpart feature and shared API definitions.
- [ ] Happy path, empty/error state or error response, permission denial and relevant boundary cases tested.
- [ ] No placeholders masquerade as live data; no real payments or unapproved AI sources.
