import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { requireRole, scopeQueryToUser } from "@/lib/rbac";

// GET /api/attendance?date=YYYY-MM-DD&employeeId=xxx&month=YYYY-MM
export async function GET(req: NextRequest) {
  const { error, session } = await requireRole([
    "ADMIN",
    "HR_MANAGER",
    "DEPT_MANAGER",
    "EMPLOYEE",
  ]);
  if (error) return error;

  const { searchParams } = req.nextUrl;
  const dateParam = searchParams.get("date");
  const monthParam = searchParams.get("month"); // "YYYY-MM"

  const employeeWhere = await scopeQueryToUser(session.user.role, session.user.id);

  // Build date filter
  let dateFilter: Record<string, unknown> = {};
  if (dateParam) {
    const d = new Date(`${dateParam}T00:00:00.000Z`);
    const next = new Date(d);
    next.setUTCDate(next.getUTCDate() + 1);
    dateFilter = { date: { gte: d, lt: next } };
  } else if (monthParam) {
    const [y, m] = monthParam.split("-").map(Number);
    const start = new Date(Date.UTC(y, m - 1, 1));
    const end = new Date(Date.UTC(y, m, 1));
    dateFilter = { date: { gte: start, lt: end } };
  }

  const startDate = searchParams.get("startDate");
  const endDate = searchParams.get("endDate");
  if (startDate && endDate) {
    const start = new Date(`${startDate}T00:00:00.000Z`);
    const end = new Date(`${endDate}T00:00:00.000Z`);
    end.setUTCDate(end.getUTCDate() + 1);
    dateFilter = { date: { gte: start, lt: end } };
  }

  const records = await prisma.attendance.findMany({
    where: {
      employee: employeeWhere as Record<string, unknown>,
      ...dateFilter,
    },
    include: {
      employee: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          jobTitle: true,
          department: { select: { id: true, name: true } },
        },
      },
    },
    orderBy: [{ date: "desc" }, { employee: { lastName: "asc" } }],
  });

  return NextResponse.json(records);
}
