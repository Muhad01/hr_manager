import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { requireRole, scopeQueryToUser } from "@/lib/rbac";
import { countBusinessDays, parseDateString } from "@/lib/leave-utils";
import { createNotification } from "@/lib/notifications";

// GET /api/leave-requests?status=PENDING&year=YYYY
export async function GET(req: NextRequest) {
  const { error, session } = await requireRole([
    "ADMIN",
    "HR_MANAGER",
    "DEPT_MANAGER",
    "EMPLOYEE",
  ]);
  if (error) return error;

  const { searchParams } = req.nextUrl;
  const statusFilter = searchParams.get("status");
  const yearFilter = searchParams.get("year");

  const employeeWhere = await scopeQueryToUser(session.user.role, session.user.id);

  const requests = await prisma.leaveRequest.findMany({
    where: {
      employee: employeeWhere as Record<string, unknown>,
      ...(statusFilter && { status: statusFilter as "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED" }),
      ...(yearFilter && {
        startDate: {
          gte: new Date(`${yearFilter}-01-01T00:00:00.000Z`),
          lt: new Date(`${Number(yearFilter) + 1}-01-01T00:00:00.000Z`),
        },
      }),
    },
    include: {
      employee: { select: { id: true, firstName: true, lastName: true, departmentId: true } },
      leaveType: { select: { id: true, name: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(requests);
}

// POST /api/leave-requests — Employee submits a leave request
export async function POST(req: NextRequest) {
  const { error, session } = await requireRole(["EMPLOYEE", "DEPT_MANAGER", "HR_MANAGER", "ADMIN"]);
  if (error) return error;

  const employee = await prisma.employee.findUnique({
    where: { userId: session.user.id },
    include: { department: { include: { manager: { include: { user: true } } } } },
  });

  if (!employee) {
    return NextResponse.json({ error: "Employee record not found" }, { status: 404 });
  }

  const body = await req.json();
  const { leaveTypeId, startDate: startStr, endDate: endStr, reason } = body;

  if (!leaveTypeId || !startStr || !endStr) {
    return NextResponse.json(
      { error: "leaveTypeId, startDate and endDate are required" },
      { status: 400 }
    );
  }

  const startDate = parseDateString(startStr);
  const endDate = parseDateString(endStr);

  if (endDate < startDate) {
    return NextResponse.json({ error: "endDate must be after startDate" }, { status: 400 });
  }

  const days = countBusinessDays(startDate, endDate);

  if (days === 0) {
    return NextResponse.json(
      { error: "No business days in the selected range" },
      { status: 400 }
    );
  }

  // Check leave balance
  const balance = await prisma.leaveBalance.findUnique({
    where: {
      employeeId_leaveTypeId_year: {
        employeeId: employee.id,
        leaveTypeId,
        year: startDate.getUTCFullYear(),
      },
    },
  });

  if (!balance || balance.totalDays - balance.usedDays < days) {
    return NextResponse.json(
      { error: "Insufficient leave balance" },
      { status: 422 }
    );
  }

  const request = await prisma.leaveRequest.create({
    data: { employeeId: employee.id, leaveTypeId, startDate, endDate, days, reason },
    include: { leaveType: true },
  });

  // Notify the department manager (if one exists)
  const managerUserId = employee.department?.manager?.user?.id;
  if (managerUserId) {
    await createNotification({
      userId: managerUserId,
      title: "New Leave Request",
      message: `${employee.firstName} ${employee.lastName} has submitted a leave request for ${days} day(s).`,
      link: `/manager/leave`,
    });
  }

  return NextResponse.json(request, { status: 201 });
}
