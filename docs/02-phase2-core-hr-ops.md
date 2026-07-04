# Phase 2 — Core HR Operations

## Goal
By the end of this phase, an employee can clock in/out, request leave, have it approved by their manager, and see their leave balance update automatically. This is the trickiest state machine in the whole app — budget the most careful testing time here, not just the most coding time.

## Prerequisites
- Phase 1 complete: auth, RBAC, employee/department records all working

## Tasks

**Attendance**
- [ ] `attendance` table migration — include the `(employee_id, date)` unique constraint (see architecture doc §5) so duplicate clock-ins are impossible at the DB level, not just the app level
- [ ] Clock in/out endpoint — writes today's row, or updates it if already clocked in
- [ ] Employee view: today's status + this month's history
- [ ] Manager view: team attendance for today, filterable by date range
- [ ] Admin/HR: ability to correct/edit another employee's attendance record (this was a gap caught in architecture review — don't skip it)

**Leave Engine**
- [ ] `leave_types` table, seeded with sick/casual/annual/unpaid + default day allowances
- [ ] `leave_balances` table — include the `year` field (architecture doc fix) and unique constraint on `(employee_id, leave_type_id, year)`
- [ ] Seed script or onboarding hook that creates a balance row per employee per leave type when they join or when a new year starts
- [ ] `leave_requests` table + submission endpoint (employee-facing)
- [ ] Approval endpoint — restricted to Admin/HR/Manager (matches RBAC matrix), scoped so a Dept. Manager only approves their own team's requests
- [ ] On approval: deduct `balance_days`, and write matching `attendance.status = 'on_leave'` rows for the date range
- [ ] On rejection: no balance change, requester notified

**Documents**
- [ ] `documents` table + file upload flow (S3/Cloudinary — direct upload from client or via signed URL, not proxied through your API if avoidable)
- [ ] Employee can upload their own documents (ID, certificates)
- [ ] HR can upload/view contracts for any employee
- [ ] Only store `file_url` in Postgres — never store file bytes in the database (architecture doc §2 note)

**Notifications (minimal, just enough to close the loop)**
- [ ] Email or in-app notification when a leave request is approved/rejected
- [ ] Manager gets notified when a new request needs their approval

## Acceptance Criteria
- [ ] Clocking in twice on the same day updates the existing row, doesn't create a duplicate
- [ ] Submitting a leave request, approving it as the correct manager, and checking the balance afterward shows the correct deduction — walk through this manually end-to-end, don't just unit-test the balance math in isolation
- [ ] A Dept. Manager cannot approve a leave request from an employee outside their department, even by guessing the request ID
- [ ] Rejected leave requests leave the balance untouched

## Common Pitfalls (from architecture review)
- **Missing uniqueness constraints**: without `(employee_id, date)` on attendance and `(employee_id, leave_type_id, year)` on balances, retries or double-clicks create silent duplicate/corrupt data.
- **Forgetting the year dimension on balances**: if `leave_balances` isn't scoped by year, balances never reset and you can't tell this year's usage from last year's.
- **Letting anyone edit attendance**: only Admin/HR should correct records; Dept. Managers should stay view-only on their team's attendance (correction should route through HR).
