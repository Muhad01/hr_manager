# Phase 5 — Recruitment, Polish & Deployment

## Goal
By the end of this phase, the project is a complete, deployed, demoable product — not just a localhost prototype. This phase is lower-risk than Phases 2–4 but is what makes the difference between "a project I built" and "a project you can send someone a link to."

## Prerequisites
- Phases 1–4 complete (Phase 3's AI feature should already be working — this phase doesn't add new AI capability, just surfaces what exists)

## Tasks

**Recruitment / ATS (if not already covered by Phase 3's resume screener)**
- [ ] `job_postings` CRUD (Admin/HR)
- [ ] Public-facing job listing page (candidates don't need an account to view/apply)
- [ ] Candidate stage tracking: Applied → Interview → Offer → Hired/Rejected, with a simple kanban or list view
- [ ] Interview scheduling — even a simple date/time field + notification is enough; a full calendar integration is optional scope

**Notifications & Announcements**
- [ ] Company-wide announcement post (Admin/HR → visible on all dashboards)
- [ ] Consolidate all the notification triggers from earlier phases (leave approved, payslip ready, review due) into one notification system rather than scattered ad-hoc emails

**Reports & Analytics**
- [ ] Simple dashboard: headcount by department, attendance trends, leave usage this month
- [ ] Optional AI touch: a short natural-language summary of the month's HR trends generated from the aggregated data (reuses your AI service layer pattern from Phase 3)

**Audit Log**
- [ ] Wire up the `audit_logs` table (defined in architecture doc §5 but not yet used) — log payroll views/edits and employee record changes at minimum, since these were flagged as the highest-sensitivity data

**Deployment**
- [ ] Deploy frontend/API to Vercel
- [ ] Deploy Postgres to Supabase or Railway
- [ ] Environment variables secured (API keys, DB credentials — never committed)
- [ ] Seed a demo dataset (fake employees, a few leave requests, a couple of candidates) so the deployed version isn't empty on first visit
- [ ] Basic error pages (401, 403, 404) instead of default framework error screens

## Acceptance Criteria
- [ ] The deployed URL works for a fresh visitor with no local setup
- [ ] A demo login exists for at least one role (or seeded credentials are documented) so others can explore it
- [ ] No API keys or secrets are visible in the deployed frontend bundle
- [ ] The full core loop — login → view dashboard → submit/approve leave → see the AI feature — works without touching the database directly

## Common Pitfalls
- **Treating deployment as an afterthought**: leaving it for "later" often means it never happens — budget real time for it, not just the last 10 minutes.
- **No seed data on the deployed instance**: an empty dashboard is a bad first impression for anyone evaluating the portfolio piece.
- **Skipping the audit log**: it's easy to leave `audit_logs` defined-but-unused; wire at least payroll and employee-record actions into it since that's what you documented as the highest-sensitivity data in the architecture doc.
