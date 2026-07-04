# Phase 4 — Payroll & Performance Reviews

## Goal
By the end of this phase, monthly payroll can be generated per employee (with correct deductions based on attendance/leave), payslips are downloadable, and a performance review cycle can run start to finish including the AI summarizer if you built the review-summarizer variant.

## Prerequisites
- Phase 1 & 2 complete: payroll calculations depend on real attendance/leave data existing

## Tasks

**Payroll**
- [ ] `payroll` table migration — include the `(employee_id, month_year)` unique constraint (architecture doc §5 fix) so re-running generation updates rather than duplicates
- [ ] Payroll generation logic: `base_salary` (from `employees.salary_base`) minus deductions (unpaid leave days, based on `attendance`/`leave_requests` for that month) plus bonuses
- [ ] Generation endpoint restricted to Admin/HR Manager (matches RBAC matrix — architecture doc §4)
- [ ] Payslip PDF generation (simple template: employee info, breakdown, net salary) → upload to S3 → save `payslip_url`
- [ ] Employee view: own payslip history, downloadable
- [ ] Admin/HR view: all payslips, filterable by month/department

**Performance Reviews**
- [ ] `performance_reviews` table (already in architecture doc §5)
- [ ] Review cycle creation (HR sets a `cycle` label, e.g. "2026-H1", opens it for the relevant employees)
- [ ] Employee self-review submission
- [ ] Manager review submission (scoped to their own team)
- [ ] Optional AI step: `/lib/ai/reviewSummarizer.ts` — takes both text fields, produces a structured, balanced `ai_summary` draft that HR/Manager can edit before finalizing
- [ ] Rating field + simple history view per employee across cycles

## Acceptance Criteria
- [ ] Generating payroll twice for the same employee/month updates the existing record instead of creating a duplicate
- [ ] An employee who took unpaid leave that month sees a correctly reduced net salary — verify with a real test case, not just the happy path of zero leave
- [ ] A Dept. Manager can only submit reviews for their own team, not other departments
- [ ] `salary_base` and payroll fields never appear in an API response to a role that shouldn't see them — check this by inspecting actual network responses, not just the UI

## Common Pitfalls (from architecture review)
- **No idempotency on payroll generation**: without the unique constraint, clicking "generate" twice (or a retry after a timeout) creates duplicate payslips for the same month.
- **Filtering sensitive fields only in the UI**: `salary_base` must be excluded at the query/serialization level for unauthorized roles — hiding it in a React component still leaks it in the raw API response.
- **AI summarizer treated as final**: the AI-generated review summary should be an editable draft, not auto-published — a manager should always be able to revise it before it's saved as final.
