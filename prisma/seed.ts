import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { compare, hash } from "bcryptjs";
import { config as dotenvConfig } from "dotenv";

dotenvConfig({ path: ".env.local" });
dotenvConfig({ path: ".env" });

const url = process.env.DATABASE_URL ?? "file:./prisma/dev.db";
const adapter = new PrismaBetterSqlite3({ url });
const prisma = new PrismaClient({ adapter });

const CURRENT_YEAR = new Date().getFullYear();

async function main() {
  console.log("🌱 Seeding database…");

  const passwordHash = await hash("password123", 12);

  // ── 1. Create departments (no manager yet — two-step pattern) ──────────────
  const [engineering, hr] = await Promise.all([
    prisma.department.upsert({
      where: { name: "Engineering" },
      update: {},
      create: { name: "Engineering" },
    }),
    prisma.department.upsert({
      where: { name: "Human Resources" },
      update: {},
      create: { name: "Human Resources" },
    }),
  ]);

  // ── 2. Create users ────────────────────────────────────────────────────────
  const adminUser = await prisma.user.upsert({
    where: { email: "admin@hr.dev" },
    update: {},
    create: { email: "admin@hr.dev", passwordHash, role: "ADMIN" },
  });

  const hrUser = await prisma.user.upsert({
    where: { email: "hr@hr.dev" },
    update: {},
    create: { email: "hr@hr.dev", passwordHash, role: "HR_MANAGER" },
  });

  const managerUser = await prisma.user.upsert({
    where: { email: "manager@hr.dev" },
    update: {},
    create: { email: "manager@hr.dev", passwordHash, role: "DEPT_MANAGER" },
  });

  const employeeUser = await prisma.user.upsert({
    where: { email: "employee@hr.dev" },
    update: {},
    create: { email: "employee@hr.dev", passwordHash, role: "EMPLOYEE" },
  });

  // ── 3. Create employee records ─────────────────────────────────────────────
  const adminEmployee = await prisma.employee.upsert({
    where: { userId: adminUser.id },
    update: {},
    create: {
      userId: adminUser.id,
      firstName: "Alex",
      lastName: "Admin",
      jobTitle: "System Administrator",
      departmentId: engineering.id,
    },
  });

  const hrEmployee = await prisma.employee.upsert({
    where: { userId: hrUser.id },
    update: {},
    create: {
      userId: hrUser.id,
      firstName: "Harper",
      lastName: "Reid",
      jobTitle: "HR Manager",
      departmentId: hr.id,
    },
  });

  const managerEmployee = await prisma.employee.upsert({
    where: { userId: managerUser.id },
    update: {},
    create: {
      userId: managerUser.id,
      firstName: "Morgan",
      lastName: "Chen",
      jobTitle: "Engineering Manager",
      departmentId: engineering.id,
    },
  });

  const regularEmployee = await prisma.employee.upsert({
    where: { userId: employeeUser.id },
    update: {},
    create: {
      userId: employeeUser.id,
      firstName: "Jordan",
      lastName: "Blake",
      jobTitle: "Software Engineer",
      departmentId: engineering.id,
    },
  });

  // ── 4. Assign managers to departments (two-step — FK is now safe) ──────────
  await prisma.department.update({
    where: { id: engineering.id },
    data: { managerId: managerEmployee.id },
  });

  await prisma.department.update({
    where: { id: hr.id },
    data: { managerId: hrEmployee.id },
  });

  // ── 5. Seed leave types ────────────────────────────────────────────────────
  const leaveTypes = await Promise.all([
    prisma.leaveType.upsert({
      where: { name: "Annual Leave" },
      update: {},
      create: { name: "Annual Leave", defaultDays: 20, description: "Paid annual leave" },
    }),
    prisma.leaveType.upsert({
      where: { name: "Sick Leave" },
      update: {},
      create: { name: "Sick Leave", defaultDays: 10, description: "Medical / sick days" },
    }),
    prisma.leaveType.upsert({
      where: { name: "Casual Leave" },
      update: {},
      create: { name: "Casual Leave", defaultDays: 7, description: "Short personal leave" },
    }),
    prisma.leaveType.upsert({
      where: { name: "Unpaid Leave" },
      update: {},
      create: { name: "Unpaid Leave", defaultDays: 30, description: "Unpaid extended leave" },
    }),
  ]);

  // ── 6. Seed leave balances for all employees ───────────────────────────────
  const allEmployees = [adminEmployee, hrEmployee, managerEmployee, regularEmployee];

  for (const emp of allEmployees) {
    for (const lt of leaveTypes) {
      await prisma.leaveBalance.upsert({
        where: {
          employeeId_leaveTypeId_year: {
            employeeId: emp.id,
            leaveTypeId: lt.id,
            year: CURRENT_YEAR,
          },
        },
        update: {},
        create: {
          employeeId: emp.id,
          leaveTypeId: lt.id,
          year: CURRENT_YEAR,
          totalDays: lt.defaultDays,
          usedDays: 0,
        },
      });
    }
  }

  // ── 7. Seed job postings (Phase 3) ───────────────────────────────────────────
  const jobSeeds = [
    {
      title: "Senior Software Engineer",
      description:
        "Build and maintain our HR platform using Next.js, TypeScript, and PostgreSQL. Collaborate with product and design teams.",
      requirements:
        "5+ years experience. TypeScript, React, Node.js, SQL, REST APIs. Experience with Prisma or similar ORM preferred.",
      departmentId: engineering.id,
    },
    {
      title: "HR Coordinator",
      description:
        "Support day-to-day HR operations including onboarding, leave management, and employee records.",
      requirements:
        "2+ years HR experience. Strong communication, attention to detail, familiarity with HRIS systems.",
      departmentId: hr.id,
    },
    {
      title: "Frontend Developer",
      description:
        "Create polished, accessible UI components for our internal HR tools using React and Tailwind CSS.",
      requirements:
        "3+ years frontend experience. React, TypeScript, Tailwind CSS, responsive design, accessibility best practices.",
      departmentId: engineering.id,
    },
  ];

  for (const job of jobSeeds) {
    const existing = await prisma.jobPosting.findFirst({ where: { title: job.title } });
    if (!existing) {
      await prisma.jobPosting.create({ data: job });
    }
  }

  console.log("✅ Seed complete!");
  console.log("");
  console.log("Demo accounts (password: password123):");
  console.log("  admin@hr.dev      → ADMIN");
  console.log("  hr@hr.dev         → HR_MANAGER");
  console.log("  manager@hr.dev    → DEPT_MANAGER");
  console.log("  employee@hr.dev   → EMPLOYEE");
  console.log("");
  console.log(`Leave balances created for year ${CURRENT_YEAR}.`);
  console.log("Job postings seeded for AI resume screener.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
