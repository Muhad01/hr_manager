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
  const salaryByRole = {
    admin: 120000,
    hr: 95000,
    manager: 110000,
    employee: 85000,
  };

  const adminEmployee = await prisma.employee.upsert({
    where: { userId: adminUser.id },
    update: { salaryBase: salaryByRole.admin },
    create: {
      userId: adminUser.id,
      firstName: "Alex",
      lastName: "Admin",
      jobTitle: "System Administrator",
      departmentId: engineering.id,
      salaryBase: salaryByRole.admin,
    },
  });

  const hrEmployee = await prisma.employee.upsert({
    where: { userId: hrUser.id },
    update: { salaryBase: salaryByRole.hr },
    create: {
      userId: hrUser.id,
      firstName: "Harper",
      lastName: "Reid",
      jobTitle: "HR Manager",
      departmentId: hr.id,
      salaryBase: salaryByRole.hr,
    },
  });

  const managerEmployee = await prisma.employee.upsert({
    where: { userId: managerUser.id },
    update: { salaryBase: salaryByRole.manager },
    create: {
      userId: managerUser.id,
      firstName: "Morgan",
      lastName: "Chen",
      jobTitle: "Engineering Manager",
      departmentId: engineering.id,
      salaryBase: salaryByRole.manager,
    },
  });

  const regularEmployee = await prisma.employee.upsert({
    where: { userId: employeeUser.id },
    update: { salaryBase: salaryByRole.employee },
    create: {
      userId: employeeUser.id,
      firstName: "Jordan",
      lastName: "Blake",
      jobTitle: "Software Engineer",
      departmentId: engineering.id,
      salaryBase: salaryByRole.employee,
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

  // ── 8. Seed approved unpaid leave for payroll demo (Phase 4) ───────────────
  const unpaidLeaveType = leaveTypes.find((lt) => lt.name === "Unpaid Leave");
  if (unpaidLeaveType) {
    const now = new Date();
    const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    const leaveStart = new Date(monthStart);
    leaveStart.setUTCDate(leaveStart.getUTCDate() + 2);
    const leaveEnd = new Date(leaveStart);
    leaveEnd.setUTCDate(leaveEnd.getUTCDate() + 1);

    const existingUnpaid = await prisma.leaveRequest.findFirst({
      where: {
        employeeId: regularEmployee.id,
        leaveTypeId: unpaidLeaveType.id,
        status: "APPROVED",
      },
    });

    if (!existingUnpaid) {
      await prisma.leaveRequest.create({
        data: {
          employeeId: regularEmployee.id,
          leaveTypeId: unpaidLeaveType.id,
          startDate: leaveStart,
          endDate: leaveEnd,
          days: 2,
          reason: "Personal — unpaid leave demo for payroll deductions",
          status: "APPROVED",
          reviewedBy: hrUser.id,
          reviewedAt: new Date(),
        },
      });
    }
  }

  // ── 9. Seed review cycle (Phase 4) ───────────────────────────────────────────
  const cycleLabel = `${CURRENT_YEAR}-H1`;
  const reviewCycle = await prisma.reviewCycle.upsert({
    where: { label: cycleLabel },
    update: {},
    create: {
      label: cycleLabel,
      status: "OPEN",
      startDate: new Date(`${CURRENT_YEAR}-01-01T00:00:00.000Z`),
      endDate: new Date(`${CURRENT_YEAR}-06-30T00:00:00.000Z`),
    },
  });

  for (const emp of allEmployees) {
    await prisma.performanceReview.upsert({
      where: {
        cycleId_employeeId: {
          cycleId: reviewCycle.id,
          employeeId: emp.id,
        },
      },
      update: {},
      create: {
        cycleId: reviewCycle.id,
        employeeId: emp.id,
        status: "DRAFT",
      },
    });
  }

  // ── 10. Seed announcements & sample candidates (Phase 5) ─────────────────────
  const existingAnnouncement = await prisma.announcement.findFirst({
    where: { title: "Welcome to HR Manager" },
  });
  if (!existingAnnouncement) {
    await prisma.announcement.create({
      data: {
        title: "Welcome to HR Manager",
        message: "The full HR platform is live — explore payroll, reviews, recruitment, and reports from the sidebar.",
        createdBy: hrUser.id,
      },
    });
  }

  const seniorEngJob = await prisma.jobPosting.findFirst({
    where: { title: "Senior Software Engineer" },
  });

  if (seniorEngJob) {
    const candidateSeeds = [
      {
        name: "Sam Rivera",
        email: "sam.rivera@example.com",
        status: "APPLIED" as const,
        aiMatchScore: 82,
        aiSummary: "Strong TypeScript and React experience with 6 years in full-stack development.",
        aiSkills: JSON.stringify(["TypeScript", "React", "Node.js", "PostgreSQL"]),
        aiExperienceYears: 6,
        aiEducation: "B.S. Computer Science",
      },
      {
        name: "Taylor Kim",
        email: "taylor.kim@example.com",
        status: "INTERVIEW" as const,
        aiMatchScore: 71,
        aiSummary: "Solid frontend background with good Tailwind and accessibility knowledge.",
        aiSkills: JSON.stringify(["React", "Tailwind CSS", "TypeScript"]),
        aiExperienceYears: 4,
        aiEducation: "B.A. Information Systems",
        interviewAt: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
      },
      {
        name: "Casey Morgan",
        email: "casey.morgan@example.com",
        status: "OFFER" as const,
        aiMatchScore: 88,
        aiSummary: "Excellent match — senior engineer with Prisma, Next.js, and HR domain experience.",
        aiSkills: JSON.stringify(["Next.js", "Prisma", "TypeScript", "PostgreSQL"]),
        aiExperienceYears: 7,
        aiEducation: "M.S. Software Engineering",
      },
    ];

    for (const c of candidateSeeds) {
      const exists = await prisma.candidate.findFirst({
        where: { email: c.email, jobPostingId: seniorEngJob.id },
      });
      if (!exists) {
        await prisma.candidate.create({
          data: {
            jobPostingId: seniorEngJob.id,
            name: c.name,
            email: c.email,
            status: c.status,
            aiMatchScore: c.aiMatchScore,
            aiSummary: c.aiSummary,
            aiSkills: c.aiSkills,
            aiExperienceYears: c.aiExperienceYears,
            aiEducation: c.aiEducation,
            interviewAt: c.interviewAt,
            resumeText: `${c.name} resume — demo seed data for recruitment pipeline.`,
          },
        });
      }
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
  console.log("Salary bases, unpaid leave demo, and review cycle seeded for Phase 4.");
  console.log("Announcements and sample candidates seeded for Phase 5.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
