# AgriAI and recommendations — Gemini RAG

**Requirements:** FR-41–45, FR-46–47 (revised), AI-related portion of FR-69. **Phase:** 3 (revised; original SRS phase 5). **Dependencies:** auth, farms, crops, marketplace, orders, analytics, admin knowledge approval.

AgriAI answers agriculture and platform questions from approved knowledge and authorized live domain data. No numerical predictive models; FR-36–40 deferred. Farmer sees own crops/farms and historical performance; customer sees public listings and own orders; admin sees authorized platform aggregates. Customer recommendations use availability, preferences, location and past purchases; farmer recommendations use actual historical data and approved agronomic guidance, not predicted prices. Explain limitations and include advisory disclaimer. Read [RAG design](../../shared/GEMINI-RAG.md).

## API routes (relative to /api/v1)

- `POST /ai/conversations` — authenticated; optional title
- `GET /ai/conversations` — own history
- `GET /ai/conversations/:id` — owner; paginated messages
- `POST /ai/conversations/:id/messages` — owner; `{message}` → answer, sources, advisory disclaimer, status
- `DELETE /ai/conversations/:id` — owner; delete conversation per retention policy
- `GET /recommendations/customer` — customer; available public listings and reasons
- `GET /recommendations/farmer` — farmer; recommendations with evidence and caveats
- `GET /preferences/me`, `PATCH /preferences/me` — own preferences, opt-in

## Implementation steps
1. Build HeroUI chat page in each role layout, conversation list, composer, message bubble, source cards, disclaimer and history deletion.
2. Use BFF fetch with abort and explicit pending state; disable duplicate submit. Render text safely (no raw HTML); source links only from server validated sources. Mark insufficient evidence and provider unavailable; no fake answer.
3. Add recommendation cards with reasons, listing availability and link; preference form with search-history opt-in. Farmer cards use actual history, not forecasts.
4. Add admin knowledge approval and AI monitoring screen; show provider/model ID, latency, error rate and retrieval outcomes, not fabricated model accuracy.
5. Test role-specific response, forbidden history, loading/timeout/429, no-source answer, mobile keyboard and screen reader.

## Acceptance tests / definition of done

Every citation maps to actually retrieved and authorized source; current price/availability matches live database; farmer cannot access another farmer’s private records; customer cannot access admin analytics; injection cannot grant access or mutate commerce; missing evidence reported; advisory disclaimer shown; Gemini key never reaches browser; provider outage does not block commerce.
