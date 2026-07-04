# HRMS Build Plan — Index

This plan breaks the HR Management System into 5 sequential phases, each in its own file. Build them in order — later phases assume earlier ones are working, not just written.

Pairs with `HRMS_Architecture.md` (the schema, RBAC matrix, and API routes referenced throughout this plan live there — this plan is the *execution order*, not the design).

| File | Phase | Focus |
|---|---|---|
| `01-phase1-foundation.md` | Phase 1 | Auth, RBAC, employee/department core |
| `02-phase2-core-hr-ops.md` | Phase 2 | Attendance, leave engine, documents |
| `03-phase3-ai-layer.md` | Phase 3 | Resume screener or HR chatbot (your differentiator) |
| `04-phase4-payroll-performance.md` | Phase 4 | Payroll generation, performance reviews |
| `05-phase5-polish.md` | Phase 5 | Recruitment, notifications, reports, deployment |

## How to use these files

Each phase file has the same structure:
- **Goal** — what "done" looks like for that phase
- **Prerequisites** — what must already work before starting
- **Tasks** — a checklist, in build order
- **Acceptance criteria** — how you verify the phase actually works, not just compiles
- **Common pitfalls** — mistakes specific to that phase, pulled from the architecture review

## Suggested pacing

Given this is a portfolio project alongside your internship, don't try to timebox this tightly — but roughly:

- Phase 1: the foundation everything else depends on — don't rush this one
- Phase 2: the trickiest state machine in the whole app (leave/attendance)
- Phase 3: where you spend your most "interesting" engineering time — this is the demo centerpiece
- Phase 4 & 5: more form-heavy, lower risk, can move faster

## Definition of "done" for the whole project (portfolio-ready)

- [ ] A recruiter/interviewer can log in as each of the 4 roles and see meaningfully different dashboards
- [ ] At least one AI feature works end-to-end and is demoable in under 2 minutes
- [ ] Leave request → approval → balance update flow works without manual DB edits
- [ ] Deployed and accessible via a public URL (not just localhost)
