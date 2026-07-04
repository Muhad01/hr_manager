# Phase 1 — Foundation

## Goal
By the end of this phase, all 4 roles (Admin, HR Manager, Dept. Manager, Employee) can log in and see a role-appropriate empty dashboard shell. No HR features work yet — this phase is purely about auth + access control being airtight, because everything else builds on top of it.

## Prerequisites
None — this is the starting point.

## Tasks

**Database & ORM**
- [ ] Set up PostgreSQL instance (local for dev, Supabase/Railway for shared/deployed)
- [ ] Initialize Prisma, write `schema.prisma` for: `users`, `roles`, `departments`, `employees`
- [ ] Seed script: create the 4 roles, one Admin user, 2–3 sample employees across 2 departments
- [ ] Run first migration, verify tables exist with correct FK directions (see architecture doc §5 note on the `users`/`employees` FK fix)

**Auth**
- [ ] Implement credential-based login (email + password) with NextAuth.js or custom JWT
- [ ] Password hashing (bcrypt/argon2) — never store plaintext
- [ ] Session/JWT includes `role` claim, not just `userId` — this is what RBAC middleware reads
- [ ] Login, logout, session persistence working

**RBAC Middleware**
- [ ] Write `requireAuth()` — rejects unauthenticated requests
- [ ] Write `requireRole([...])` — rejects requests from disallowed roles
- [ ] Write `scopeQueryToUser(role, userId)` — returns a Prisma `WHERE` filter based on role (e.g. Dept. Manager → `department_id: managerDeptId`)
- [ ] Apply the middleware chain to a test route and verify all 4 roles get correct behavior

**Employee & Department CRUD**
- [ ] Admin/HR can create, view, edit employees (no DELETE — see architecture doc note on soft-delete via `status`)
- [ ] Admin can create/edit departments, assign a manager (handle the nullable-FK two-step insert from architecture doc §5)
- [ ] Org chart view: simple list or tree showing manager → reports hierarchy

**Dashboard Shells**
- [ ] 4 separate dashboard routes/layouts (`/admin`, `/hr`, `/manager`, `/employee`)
- [ ] Each redirects correctly based on the logged-in user's role
- [ ] No feature content yet — just confirms the right shell loads for the right role

## Acceptance Criteria
- [ ] Logging in as each of the 4 seeded users lands on a different, correct dashboard
- [ ] An Employee hitting an Admin-only API route gets a 403, not a silent empty response
- [ ] A Dept. Manager querying employees only sees their own department's employees — verified by actually checking two different managers get different results, not just by reading the code
- [ ] Creating a department with no manager, then assigning one afterward, works without a DB error

## Common Pitfalls (from architecture review)
- **Circular FK deadlock**: if you insert `employees.user_id` and `users.employee_id` both as required FKs, you can't insert either first. Only `employees.user_id → users` should exist.
- **Trusting client-side role checks**: hiding a button in the UI is not access control. Every API route needs server-side `requireRole()`.
- **Skipping the scoping step**: `requireRole()` alone isn't enough for Dept. Managers — you also need `scopeQueryToUser()` or a manager can query another department's data by changing an ID in the request.
