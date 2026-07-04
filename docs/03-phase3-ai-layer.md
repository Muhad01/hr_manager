# Phase 3 — AI Service Layer

## Goal
This is the portfolio differentiator, so build ONE feature well rather than several half-working ones. By the end of this phase you should have either a working resume screener or a working HR chatbot, cleanly isolated from core HR logic, that you can demo in under 2 minutes.

## Prerequisites
- Phase 1 & 2 complete: you need real employee/leave/candidate data for the AI to work against

## Choose one to build first
- [ ] Decide: **Resume Screener** (simpler, more self-contained, easier to demo) or **HR Chatbot** (more impressive but more moving parts — RAG pipeline)

---

## Option A: Resume Screener

**Tasks**
- [ ] `job_postings` + `candidates` tables (already in architecture doc §5)
- [ ] Resume upload endpoint — stores PDF in S3, extracts text (`pdf-parse` or similar)
- [ ] `/lib/ai/resumeParser.ts` — isolated module, calls Claude API with a structured-output prompt requesting `{skills, experience_years, education, match_score, summary}` as JSON
- [ ] Save the parsed result onto the `candidates` row (`ai_match_score`, etc.)
- [ ] HR dashboard: candidate list sortable by `ai_match_score`, with the AI summary visible per candidate
- [ ] Error handling: if the AI call fails, the candidate still gets saved with `ai_match_score = null` — never let an AI failure block the core upload flow

**Acceptance criteria**
- [ ] Uploading a resume produces a saved, sortable match score within a few seconds
- [ ] A malformed/corrupt PDF fails gracefully with a clear error, not a crash
- [ ] Turning off/breaking the AI call doesn't break resume upload — candidate still gets saved

---

## Option B: HR Chatbot (RAG)

**Tasks**
- [ ] Enable `pgvector` extension on your Postgres instance
- [ ] Policy document ingestion: chunk 3–5 sample company policy docs, generate embeddings, store in a `policy_chunks` table (id, content, embedding, source_doc)
- [ ] `/lib/ai/hrChatbot.ts` — isolated module
- [ ] Query classifier: is this a **personal data** question ("how many leave days do I have") or a **policy** question ("what's the WFH policy")?
  - Personal data → query `leave_balances`/`attendance` directly, format the answer — no AI generation needed, or AI only formats the already-correct number
  - Policy question → embed the query, retrieve top-k chunks from `policy_chunks`, pass to Claude with the chunks as context
- [ ] Chat UI component — simple message list + input, available from the employee dashboard
- [ ] Scope answers by role: an Employee asking about "team leave balances" should get a scoped/refused answer, not another employee's data

**Acceptance criteria**
- [ ] Asking a personal-data question returns the *actual* correct number from the database, every time — no hallucination risk since this path never generates the number itself
- [ ] Asking a policy question returns an answer grounded in the ingested docs, not made up
- [ ] Asking about another employee's personal data is refused or scoped correctly

---

## Common Pitfalls (from architecture review)
- **Routing personal data through the LLM for generation**: never let the model generate a leave balance number from "memory" — always pull it from `leave_balances` directly and let AI only handle phrasing. This was flagged specifically in the architecture doc as a hallucination risk.
- **Calling the AI service directly from the frontend**: keep it behind `/api/ai/*` so you can add rate-limiting, logging, and error handling in one place.
- **No fallback when the AI call fails**: the core HR action (saving a candidate, answering *something*) should never be blocked by an AI provider outage.
