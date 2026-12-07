# Integration and acceptance test plan

Run against an isolated seeded database, simulated payments and approved knowledge and mocked Gemini responses. This is a proposed test plan, not executed evidence. Assign each case to frontend and backend owners. Track actual result, date, environment and evidence in implementation PRs.

| ID | Scenario | Expected result | FRs |
|---|---|---|---|
| E01 | Register farmer and customer; attempt admin registration | Valid accounts routed; privilege escalation denied | 01–05 |
| E02 | Farmer profile, farm and plot; another farmer reads plot | Correct ownership, invalid area rejected | 06–08 |
| E03 | Crop cycle, all stages, progress image and harvest | History persists; invalid transitions and files denied | 09–12,28 |
| E04 | Submit listing, admin approves, search/filter/detail | Only eligible listing public; correct data | 13–17,64–65 |
| E05 | Customer cart + quote + checkout success | Correct authoritative totals; one order per farmer; receipt | 18–20,58–60,61 |
| E06 | Concurrent buyers for last stock; replay payment | No oversell, no duplicate order/payment | 20,29,58–59 |
| E07 | Failed payment/expired hold | No order, hold released exactly once | 20,29,59 |
| E08 | Preorder, actual harvest then pack and deliver | Preorder reserved; can't pack before harvest | 14,21–22,25–29 |
| E09 | Cancel before packed; replay approval; reject after packed | Refund/release once; policy enforced | 23,26,29,59 |
| E10 | Order lists, scoped details, customer history | Only participant/admin permitted | 22,24–27 |
| E11 | Address edit, dispatch and delivery | Snapshot unchanged; state and stock synchronized | 61–63,29 |
| E12 | Delivered customer rating and product review; moderate | Eligibility and uniqueness; public aggregates updated | 52–54 |
| E13 | Order notification, duplicate outbox event, refetch | Exactly one visible notification; unread/read state correct | 55,57 |
| E14 | Farmer/customer/admin analytics against fixtures | Correct scope and totals; missing SDG data labeled | 48–51 |
| E15 | Knowledge approval, ingestion, revocation and retrieval | Only approved authorized chunks retrieved; stale sources excluded | 44,69 (AI only) |
| E16 | Role-scoped AI asks about crop/order/analytics | Authorized citations, advisory disclaimer, no leakage | 41–45 |
| E17 | AI prompt injection and provider outage | No forbidden retrieval/write; graceful unavailable state | 41–45 |
| E18 | Recommendation cold start and preference changes | Available items only; explainable reasons | 46–47 |
| E19 | Admin verifies, suspends, moderates, resolves dispute | Authorized actions audited; history retained | 64–67,69 |
| E20 | Browser matrix, mobile, keyboard, empty/error states | Responsive usable interface | NFR 24.7,29.1 |
| E21 | DB backup/restore, restart outbox worker, concurrent API requests | No lost transactions; report latency and recovery evidence | NFR 24.1–24.6 |

## Test levels

- Unit: state transitions, money rounding, quantity normalization, authorization policy, recommendation ranking, citation and retrieval validation.
- Integration: real PostgreSQL migrations/constraints and transaction races; PostgreSQL outbox retries; media restrictions; Gemini mock for failure cases.
- E2E: browser + real API + isolated DB. Exercise all three roles through core and advanced phases. Validate database and API state, not only UI toast.
- Security: direct API calls by wrong role and wrong owner, Better Auth logout and internal JWT expiry/issuer/audience, CSRF, CORS, uploads with wrong MIME/size, SQL/HTML injection, public response fields, AI retrieval scope, secret/log checks.
- Performance: seeded small and larger dataset, common REST read p50/p95 and error rate under proposed 50 concurrent users; record hardware and query volume. No claim of supporting 10,000 farmers without benchmark evidence.

## Release criteria

All critical commerce/security tests pass; no severe unresolved bugs; documented SRS traceability and explicit deferrals; migration/restore verified; frontend build and backend build pass; Gemini retrieval and failure behavior verified; no fabricated predictions or sustainability claims. Use revised traceability against SRS §35; numerical prediction is explicitly deferred. Optional FRs and revised scope deferrals must be visible to stakeholders, not silently marked done.
