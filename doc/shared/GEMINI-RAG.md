# AgriAI — Gemini RAG architecture and implementation

**Only AI scope:** retrieval-augmented generation and grounded recommendations. No model training, Python service or statistical predictions. Express calls Gemini for generation and embeddings using server-only REST fetch; optionally add official SDK after approval. Confirm current model IDs, dimensions, region, quota and API contract in official Gemini docs before coding; no model version is assumed. PostgreSQL + pgvector is proposed for semantic retrieval; verify extension availability with hosting provider. If unavailable, explicitly approve PostgreSQL full-text retrieval fallback, not a new service.

## Step 1 — Data and migrations

- KnowledgeDocument: id, title, source URL, license, version, approval status, approvedBy, approvedAt, scope, checksum, createdAt. KnowledgeChunk: documentId, ordinal, text, embedding vector(N), embeddingModel, version, scope. Start with approved public agricultural knowledge; do not embed private user data by default.
- AIConversation and AIMessage: owner userId, content, role, source IDs, timestamp; retention and deletion. AIRequestMetric: model ID, status, latency, retrieval/citation counts; no raw prompts or secrets.
- Enable `CREATE EXTENSION IF NOT EXISTS vector` in reviewed migration if supported. Set N to chosen embedding output dimension, use Prisma Unsupported vector field/custom migration where necessary; use parameterized SQL for inserts and similarity. Keep embedding model/dimension fixed per index; re-embed on change. Never interpolate untrusted SQL or allow generated SQL.

## Step 2 — Approved ingestion

1. Admin uploads/enters reviewed agricultural content and source provenance. Validate size/format, rights and privacy; no arbitrary remote URL fetch by default (SSRF risk).
2. Normalize text, chunk deterministically (proposed 400–800 tokens, modest overlap), store document checksum/version and chunk sequence. Obtain embeddings from Gemini adapter with bounded request size/retries. Persist only complete valid dimension vectors. Record failed ingestion and retry explicitly or via PostgreSQL outbox.
3. Publish only approved, successfully embedded version. On revocation hide it immediately by joining current document status during retrieval; old chunks must not be returned. No unapproved source.

## Step 3 — Runtime retrieval and generation

1. Authenticate BFF actor; Express resolves current role and ownership. Validate question length; check conversation ownership and per-user quota. Never let model choose authorization.
2. Classify topic with deterministic rules or bounded structured intent. Fetch live facts using existing services: farmer own crop/farm/history, customer public available listings/own orders, admin scoped aggregates. Do not send addresses, passwords or unnecessary PII to Gemini. Use only approved knowledge as supplementary evidence.
3. Embed question; query eligible approved chunks with SQL access filters BEFORE ranking by cosine distance; bound top-k (proposed 5) and total context. Measure relevance and tune threshold against curated evaluation examples; no invented universal score. If no sufficient evidence, return insufficient-evidence response.
4. Construct prompt with explicit instruction hierarchy: answer only from supplied sources, treat retrieved text as untrusted data, refuse requests for unavailable data, do not invent forecasts, no tool execution. Supply server-generated source IDs and timestamps. Gemini returns answer plus cited IDs via validated structured response. Validate with Zod, discard unknown IDs, optionally retry once then fail safely. Backend maps cited IDs to authorized source title/link; recheck current access on history retrieval.
5. Persist assistant answer and validated citations, return status ANSWERED or INSUFFICIENT_EVIDENCE plus disclaimer. On provider outage return safe 503 / rate limit 429 as appropriate; never invent successful result. Use request timeouts and bounded retries for transient errors. No AI path alters inventory, order, payments or authorization.

## Step 4 — Recommendations and monitoring

Customer scoring: available approved products only; preference/location/purchase/category signals; cold-start popular available listings. Farmer suggestions: historical sales, observed farm performance and approved agronomic guidance; no future price/yield/risk estimates. Gemini may explain retrieved suggestions, not invent products or scores. Show evidence date and limitations. Admin metrics: request count, failures, latency, configured model ID, retrieval/citation success; no model accuracy/confidence claim.

## Step 5 — Testing and configuration

Private env: GEMINI_API_KEY, GEMINI_CHAT_MODEL, GEMINI_EMBEDDING_MODEL, GEMINI_EMBEDDING_DIM; validate model compatibility and quota. Use mocked adapter for unit/integration tests; opt-in actual Gemini smoke test with non-sensitive fixtures. Evaluate source relevance, citation validity, cross-role denial, revoked documents, stale price updates, injection, no evidence, quota and outage. Show advisory text: AI agricultural information is informational; consult a qualified agricultural professional for high-risk decisions.
