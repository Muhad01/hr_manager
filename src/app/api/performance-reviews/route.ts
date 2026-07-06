import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { requireRole, scopeQueryToUser } from "@/lib/rbac";

// GET /api/performance-reviews?cycleId=...&employeeId=...
export async function GET(req: NextRequest) {
  const { error, session } = await requireRole([
    "ADMIN",
    "HR_MANAGER",
    "DEPT_MANAGER",
    "EMPLOYEE",
  ]);
  if (error) return error;

  const { searchParams } = req.nextUrl;
  const cycleId = searchParams.get("cycleId");
  const employeeId = searchParams.get("employeeId");

  const employeeWhere = await scopeQueryToUser(session.user.role, session.user.id);

  const reviews = await prisma.performanceReview.findMany({
    where: {
      ...(cycleId && { cycleId }),
      ...(employeeId && { employeeId }),
      employee: employeeWhere as Record<string, unknown>,
    },
    include: {
      cycle: { select: { id: true, label: true, status: true, startDate: true, endDate: true } },
      employee: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          jobTitle: true,
          department: { select: { name: true } },
        },
      },
    },
    orderBy: [{ cycle: { startDate: "desc" } }, { updatedAt: "desc" }],
  });

  return NextResponse.json(reviews);
}
