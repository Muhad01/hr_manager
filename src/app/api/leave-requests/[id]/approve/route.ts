import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/rbac";
import { businessDays } from "@/lib/leave-utils";
import { createNotification } from "@/lib/notifications";

// PATCH /api/leave-requests/[id]/approve
// Admin/HR can approve any; Dept Manager can only approve their own team's requests
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { error, session } = await requireRole(["ADMIN", "HR_MANAGER", "DEPT_MANAGER"]);
  if (error) return error;

  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const reviewNote = (body as { reviewNote?: string }).reviewNote;

  const leaveRequest = await prisma.leaveRequest.findUnique({
    where: { id },
    include: {
      employee: {
        include: {
          user: true,
          department: { include: { manager: { select: { userId: true } } } },
        },
      },
    },
  });

  if (!leaveRequest) {
    return NextResponse.json({ error: "Leave request not found" }, { status: 404 });
  }

  if (leaveRequest.status !== "PENDING") {
    return NextResponse.json(
      { error: `Cannot approve a request with status ${leaveRequest.status}` },
      { status: 409 }
    );
  }

  // RBAC scope: Dept Manager can only approve their own team
  if (session.user.role === "DEPT_MANAGER") {
    const managerEmp = await prisma.employee.findUnique({
      where: { userId: session.user.id },
      select: { managedDept: { select: { id: true } } },
    });
    const requestDeptId = leaveRequest.employee.departmentId;
    if (managerEmp?.managedDept?.id !== requestDeptId) {
      return NextResponse.json(
        { error: "Forbidden: you can only approve requests from your own department" },
        { status: 403 }
      );
    }
  }

  const year = leaveRequest.startDate.getUTCFullYear();

  await prisma.$transaction(async (tx) => {
    // 1. Approve the request
    await tx.leaveRequest.update({
      where: { id },
      data: {
        status: "APPROVED",
        reviewedBy: session.user.id,
        reviewNote,
        reviewedAt: new Date(),
      },
    });

    // 2. Deduct balance
    await tx.leaveBalance.update({
      where: {
        employeeId_leaveTypeId_year: {
          employeeId: leaveRequest.employeeId,
          leaveTypeId: leaveRequest.leaveTypeId,
          year,
        },
      },
      data: { usedDays: { increment: leaveRequest.days } },
    });

    // 3. Write attendance rows (ON_LEAVE) for each business day in the range
    const days = businessDays(leaveRequest.startDate, leaveRequest.endDate);
    for (const day of days) {
      await tx.attendance.upsert({
        where: {
          employeeId_date: { employeeId: leaveRequest.employeeId, date: day },
        },
        create: {
          employeeId: leaveRequest.employeeId,
          date: day,
          status: "ON_LEAVE",
        },
        update: { status: "ON_LEAVE" },
      });
    }
  });

  // 4. Notify the employee
  await createNotification({
    userId: leaveRequest.employee.userId,
    title: "Leave Request Approved",
    message: `Your ${leaveRequest.days}-day leave request has been approved.`,
    link: "/employee/leave",
  });

  return NextResponse.json({ success: true });
}
