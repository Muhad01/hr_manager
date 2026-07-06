import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/rbac";
import { stripEmployeeSalary } from "@/lib/serialize";
import { logAudit } from "@/lib/audit";

// GET /api/employees/[id]
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { error, session } = await requireRole([
    "ADMIN",
    "HR_MANAGER",
    "DEPT_MANAGER",
    "EMPLOYEE",
  ]);
  if (error) return error;

  const { id } = await params;

  // Employees can only see themselves
  if (session.user.role === "EMPLOYEE") {
    const own = await prisma.employee.findUnique({ where: { userId: session.user.id } });
    if (own?.id !== id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  }

  const employee = await prisma.employee.findUnique({
    where: { id },
    include: {
      user: { select: { id: true, email: true, role: true } },
      department: { select: { id: true, name: true } },
    },
  });

  if (!employee) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json(stripEmployeeSalary(session.user.role, employee));
}

// PATCH /api/employees/[id] — update (no hard delete; use status for soft-delete)
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { error, session } = await requireRole(["ADMIN", "HR_MANAGER"]);
  if (error) return error;

  const { id } = await params;
  const body = await req.json();

  const { firstName, lastName, jobTitle, departmentId, status, salaryBase } = body;

  const employee = await prisma.employee.update({
    where: { id },
    data: {
      ...(firstName !== undefined && { firstName }),
      ...(lastName !== undefined && { lastName }),
      ...(jobTitle !== undefined && { jobTitle }),
      ...(departmentId !== undefined && { departmentId }),
      ...(status !== undefined && { status }),
      ...(salaryBase !== undefined && { salaryBase: Number(salaryBase) }),
    },
    include: {
      user: { select: { id: true, email: true, role: true } },
      department: { select: { id: true, name: true } },
    },
  });

  void logAudit({
    userId: session.user.id,
    action: "EMPLOYEE_UPDATED",
    entity: "employee",
    entityId: id,
    metadata: { fields: Object.keys(body) },
  });

  return NextResponse.json(stripEmployeeSalary(session.user.role, employee));
}
