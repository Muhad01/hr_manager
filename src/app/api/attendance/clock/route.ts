import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/rbac";

// POST /api/attendance/clock
// Upserts today's attendance record: clock-in if no record, clock-out if already clocked in.
// The (employee_id, date) unique constraint on the table prevents duplicate rows at the DB level.
export async function POST() {
  const { error, session } = await requireRole(["EMPLOYEE", "DEPT_MANAGER", "HR_MANAGER", "ADMIN"]);
  if (error) return error;

  const employee = await prisma.employee.findUnique({
    where: { userId: session.user.id },
    select: { id: true },
  });

  if (!employee) {
    return NextResponse.json({ error: "Employee record not found" }, { status: 404 });
  }

  const now = new Date();
  const todayUTC = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));

  const existing = await prisma.attendance.findUnique({
    where: { employeeId_date: { employeeId: employee.id, date: todayUTC } },
  });

  if (!existing) {
    // First action of the day → clock in
    const record = await prisma.attendance.create({
      data: {
        employeeId: employee.id,
        date: todayUTC,
        clockIn: now,
        status: "PRESENT",
      },
    });
    return NextResponse.json({ action: "clocked_in", record }, { status: 201 });
  }

  if (existing.clockIn && !existing.clockOut) {
    // Already clocked in → clock out
    const record = await prisma.attendance.update({
      where: { id: existing.id },
      data: { clockOut: now },
    });
    return NextResponse.json({ action: "clocked_out", record });
  }

  return NextResponse.json(
    { error: "Already clocked out for today", record: existing },
    { status: 409 }
  );
}
