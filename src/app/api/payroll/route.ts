import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { requireRole, scopeQueryToUser } from "@/lib/rbac";
import { serializePayrollForRole } from "@/lib/serialize";

// GET /api/payroll?monthYear=YYYY-MM&departmentId=...
export async function GET(req: NextRequest) {
  const { error, session } = await requireRole([
    "ADMIN",
    "HR_MANAGER",
    "EMPLOYEE",
  ]);
  if (error) return error;

  const { searchParams } = req.nextUrl;
  const monthYear = searchParams.get("monthYear");
  const departmentId = searchParams.get("departmentId");

  const employeeWhere = await scopeQueryToUser(session.user.role, session.user.id);

  const payrolls = await prisma.payroll.findMany({
    where: {
      ...(monthYear && { monthYear }),
      employee: {
        ...(employeeWhere as Record<string, unknown>),
        ...(departmentId && { departmentId }),
      },
    },
    include: {
      employee: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          department: { select: { id: true, name: true } },
        },
      },
    },
    orderBy: [{ monthYear: "desc" }, { createdAt: "desc" }],
  });

  const serialized = payrolls.map((p) =>
    serializePayrollForRole(session.user.role, p)
  );

  return NextResponse.json(serialized);
}
