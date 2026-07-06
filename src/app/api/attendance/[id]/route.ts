import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/rbac";

// PATCH /api/attendance/[id] — Admin/HR only (correction, not available to managers per spec)
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { error } = await requireRole(["ADMIN", "HR_MANAGER"]);
  if (error) return error;

  const { id } = await params;
  const body = await req.json();
  const { clockIn, clockOut, status, notes } = body;

  const record = await prisma.attendance.update({
    where: { id },
    data: {
      ...(clockIn !== undefined && { clockIn: clockIn ? new Date(clockIn) : null }),
      ...(clockOut !== undefined && { clockOut: clockOut ? new Date(clockOut) : null }),
      ...(status !== undefined && { status }),
      ...(notes !== undefined && { notes }),
    },
    include: {
      employee: { select: { firstName: true, lastName: true } },
    },
  });

  return NextResponse.json(record);
}
