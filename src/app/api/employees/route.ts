import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { requireRole, scopeQueryToUser } from "@/lib/rbac";
import { initializeLeaveBalancesForEmployee } from "@/lib/leave-balances";
import { stripEmployeeSalary } from "@/lib/serialize";
import { logAudit } from "@/lib/audit";

// GET /api/employees — list employees, scoped by role
export async function GET() {
  const { error, session } = await requireRole([
    "ADMIN",
    "HR_MANAGER",
    "DEPT_MANAGER",
    "EMPLOYEE",
  ]);
  if (error) return error;

  const where = await scopeQueryToUser(session.user.role, session.user.id);

  const employees = await prisma.employee.findMany({
    where,
    include: {
      user: { select: { id: true, email: true, role: true } },
      department: { select: { id: true, name: true } },
    },
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json(
    employees.map((e) => stripEmployeeSalary(session.user.role, e))
  );
}

// POST /api/employees — create employee (Admin + HR only)
export async function POST(req: NextRequest) {
  const { error, session } = await requireRole(["ADMIN", "HR_MANAGER"]);
  if (error) return error;

  const body = await req.json();
  const { email, password, firstName, lastName, jobTitle, departmentId, role } =
    body;

  if (!email || !password || !firstName || !lastName) {
    return NextResponse.json(
      { error: "email, password, firstName and lastName are required" },
      { status: 400 }
    );
  }

  const bcrypt = await import("bcryptjs");
  const passwordHash = await bcrypt.hash(password, 12);

  const employee = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        email,
        passwordHash,
        role: role ?? "EMPLOYEE",
      },
    });

    return tx.employee.create({
      data: {
        userId: user.id,
        firstName,
        lastName,
        jobTitle,
        departmentId,
      },
      include: {
        user: { select: { id: true, email: true, role: true } },
        department: { select: { id: true, name: true } },
      },
    });
  });

  await initializeLeaveBalancesForEmployee(employee.id);

  void logAudit({
    userId: session.user.id,
    action: "EMPLOYEE_CREATED",
    entity: "employee",
    entityId: employee.id,
    metadata: { email },
  });

  return NextResponse.json(employee, { status: 201 });
}
