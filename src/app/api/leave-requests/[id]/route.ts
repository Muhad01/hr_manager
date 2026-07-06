import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/rbac";

// GET /api/leave-requests/[id]
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { error, session } = await requireRole([
    "ADMIN", "HR_MANAGER", "DEPT_MANAGER", "EMPLOYEE",
  ]);
  if (error) return error;

  const { id } = await params;

  const request = await prisma.leaveRequest.findUnique({
    where: { id },
    include: {
      employee: { select: { id: true, firstName: true, lastName: true, userId: true, departmentId: true } },
      leaveType: true,
    },
  });

  if (!request) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // Employees can only view their own
  if (session.user.role === "EMPLOYEE" && request.employee.userId !== session.user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  return NextResponse.json(request);
}

// PATCH /api/leave-requests/[id] — employee can cancel their own PENDING request
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { error, session } = await requireRole(["EMPLOYEE", "DEPT_MANAGER", "HR_MANAGER", "ADMIN"]);
  if (error) return error;

  const { id } = await params;
  const { status } = await req.json();

  if (status !== "CANCELLED") {
    return NextResponse.json({ error: "Only CANCELLED is allowed via this endpoint" }, { status: 400 });
  }

  const request = await prisma.leaveRequest.findUnique({
    where: { id },
    include: { employee: { select: { userId: true } } },
  });

  if (!request) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (request.employee.userId !== session.user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (request.status !== "PENDING") {
    return NextResponse.json({ error: "Only PENDING requests can be cancelled" }, { status: 409 });
  }

  const updated = await prisma.leaveRequest.update({
    where: { id },
    data: { status: "CANCELLED" },
  });

  return NextResponse.json(updated);
}
