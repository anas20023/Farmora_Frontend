# Farmora — Frontend documentation

Start with [IMPLEMENTATION-GUIDE.md](IMPLEMENTATION-GUIDE.md), then read the feature file for your current task and the matching file on the other side. Shared contracts and decisions are binding proposals pending team confirmation.

## Feature index

| Feature | SRS requirements | Phase |
|---|---|---|
| [Authentication, user accounts and role access](features/01-auth-users.md) | FR-01, FR-02, FR-03, FR-04, FR-05 | 1 |
| [Farmer profile, farms and plots](features/02-farms-plots.md) | FR-06, FR-07, FR-08 | 1 |
| [Crop and cultivation management](features/03-crops-cultivation.md) | FR-09, FR-10, FR-11, FR-12 | 1 |
| [Marketplace, search and listings](features/04-marketplace.md) | FR-13, FR-14, FR-15, FR-16, FR-17 | 1 |
| [Cart and checkout](features/05-cart-checkout.md) | FR-18, FR-19, FR-20, FR-21 | 1 |
| [Customer orders and farmer fulfillment](features/06-orders-fulfillment.md) | FR-22, FR-23, FR-24, FR-25, FR-26, FR-27, FR-28, FR-29 | 1 |
| [Payment management and commission](features/07-payments-commission.md) | FR-58, FR-59, FR-60 | 2 |
| [Delivery and address management](features/08-delivery.md) | FR-61, FR-62, FR-63 | 2 |
| [Notifications](features/09-notifications.md) | FR-55, FR-57 | 2 |
| [Reviews and ratings](features/10-reviews.md) | FR-52, FR-53, FR-54 | 1 |
| [Analytics and sustainability](features/11-analytics-sustainability.md) | FR-48, FR-49, FR-50, FR-51 | 2 |
| [AgriAI and recommendation system](features/13-agriai-recommendations.md) | FR-41, FR-42, FR-43, FR-44, FR-45, FR-46, FR-47 | 3 (revised) |
| [Administration, verification and disputes](features/14-administration.md) | FR-64, FR-65, FR-66, FR-67, FR-69 (AI only) | 1 |

## Shared documents

- [API contract](../shared/API-CONTRACT.md)
- [Data model](../shared/DATA-MODEL.md)
- [Decisions and gaps](../shared/DECISIONS.md)
- [Auth integration](../shared/AUTH-INTEGRATION.md)
- [Gemini RAG](../shared/GEMINI-RAG.md)
- [Test plan](../shared/TEST-PLAN.md)
- [Requirement traceability](../shared/TRACEABILITY.md)
- [Original SRS](../source/Farmora-SRS-v1.0.md)

This is an implementation specification, not an existing codebase. Do not mark an item complete without implementation and test evidence.
