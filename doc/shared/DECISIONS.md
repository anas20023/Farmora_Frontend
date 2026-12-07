# Decisions and SRS gaps

This file is a **proposed baseline**, not an amendment already approved by stakeholders. Confirm policy decisions before production; academic implementation can use explicitly labeled defaults. The original SRS is retained unchanged under `source/`.

| Topic | Proposed implementation | SRS / uncertainty |
|---|---|---|
| Missing IDs | Preserve FR-30–35, FR-56, FR-68 as absent; do not invent requirements. Preserve missing phase 4 and numbering gaps. | SRS skips these numbers. |
| Role enrollment | Public registration farmer/customer; admin seeded through restricted command; no fourth login role. | Admin provisioning and delivery-partner permissions unspecified. |
| Verification | Require farmer and farm approval before public publication; admin reviews submitted evidence. | FR-05 says may require; exact evidence and policy unspecified. |
| Moderation | Draft → pending review → approved/rejected/suspended/removed; only approved listings visible. Material edits return to review. | FR-65 requires moderation, timing unspecified. |
| Orders | Group multi-farmer checkout into separate farmer orders; single simulated checkout payment with allocations. | Multi-farmer policy unspecified. |
| Reservation | 15-minute checkout hold; reserve on session creation; release on failed/expired/cancelled unpaid session; paid commitments release on approved cancellation or fulfillment. | FR-29 quantity update required; concurrency/expiry unspecified. |
| Payment | Simulated only for academic prototype; no live gateway, real charges, payouts, or financial credentials. | FR-58 permits simulation. |
| Fees and commission | Configurable values in BDT, integer minor units, commission basis points; seed values explicitly labeled demo. | FR-60 example is not mandatory rate. |
| Cancellation | Customer may request through HARVESTED before PACKED; farmer rejection only at PLACED; admin approves/rejects with reason; simulated refund/release. Later disputes manually handled; no automatic action. | FR-23 refers to unspecified policy. |
| Crop modeling | Crop catalog separate from CropCycle, one active cycle per plot, actual harvest and events separate. | SRS schema omits cycle-specific fields/history. |
| Units | Normalize land area to m²; record commodity quantity as decimal with same unit per crop cycle; price comparisons grouped by unit. | SRS does not define unit conventions. |
| Media | Storage adapter (local dev directory, production object storage); public/private access, size/type limits. | Provider and limits unspecified. |
| Sustainability | Report measurable participation and labeled proxies; other indicators unavailable pending data. | FR-51 optional and no measurement definitions. |
| User preferences | Search history opt-in, retention configurable, no tracking by default. | FR-46 lists history as input but privacy policy unspecified. |
| Dates and locale | UTC timestamps, date-only crop dates ISO, proposed Asia/Dhaka display timezone and BDT default. | SRS uses taka examples; locale not specified. |
| Performance | Proposed initial p95 common REST reads <500 ms on seeded local benchmark; target 50 concurrent simulated users, exclude Gemini requests; report environment/results; adjust after load test. | SRS says acceptable, no measurable SLA. |

## Decisions required from team

- Registration/recovery email provider, verification evidence requirements, public location precision and legal/privacy retention rules.
- Delivery geography, fees, cancellation policy, refunds and commission values; confirm multi-farmer order grouping.
- Hosting/storage choice, actual performance SLO, backup frequency and recovery objectives.


## Revised scope decisions (user-directed)

- Express 5 / Node.js / TypeScript; use the supplied package manifests as baseline, no replacement of existing apps. HeroUI instead of shadcn; built-in fetch rather than mandatory query library.
- Better Auth is the single identity/session authority; BFF + signed internal JWT is proposed integration pattern. Review [AUTH-INTEGRATION.md](AUTH-INTEGRATION.md).
- No Redis or external cache. PostgreSQL durable outbox and expiry processing; REST polling instead of WebSocket (proposed simplification).
- No standalone numerical ML; FR-36–40 deferred, FR-69 AI operational monitoring only; FR-42/47 prediction-dependent inputs deferred. Preserve original SRS and IDs. Gemini RAG only, no fabricated predictions.
- PostgreSQL pgvector proposed; verify hosting support before implementation. Confirm approved agricultural sources, Gemini model IDs, provider budget, retention and privacy consent.
- Simulated payments only. Live gateways, sensors, weather integrations, mobile apps and delivery provider APIs remain future work.
