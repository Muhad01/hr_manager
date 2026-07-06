import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/rbac";
import { createNotification } from "@/lib/notifications";

// PATCH /api/leave-requests/[id]/reject
// No balance change on rejection — just update the status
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
        select: {
          userId: true,
          departmentId: true,
          firstName: true,
          lastName: true,
        },
      },
    },
  });

  if (!leaveRequest) {
    return NextResponse.json({ error: "Leave request not found" }, { status: 404 });
  }

  if (leaveRequest.status !== "PENDING") {
    return NextResponse.json(
      { error: `Cannot reject a request with status ${leaveRequest.status}` },
      { status: 409 }
    );
  }

  // RBAC scope: Dept Manager can only reject their own team
  if (session.user.role === "DEPT_MANAGER") {
    const managerEmp = await prisma.employee.findUnique({
      where: { userId: session.user.id },
      select: { managedDept: { select: { id: true } } },
    });
    if (managerEmp?.managedDept?.id !== leaveRequest.employee.departmentId) {
      return NextResponse.json(
        { error: "Forbidden: you can only reject requests from your own department" },
        { status: 403 }
      );
    }
  }

  await prisma.leaveRequest.update({
    where: { id },
    data: {
      status: "REJECTED",
      reviewedBy: session.user.id,
      reviewNote,
      reviewedAt: new Date(),
    },
  });

  // Notify the employee — balance is NOT changed
  await createNotification({
    userId: leaveRequest.employee.userId,
    title: "Leave Request Rejected",
    message: `Your leave request was rejected.${reviewNote ? ` Reason: ${reviewNote}` : ""}`,
    link: "/employee/leave",
  });

  return NextResponse.json({ success: true });
}
