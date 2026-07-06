import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/rbac";

// GET /api/leave-balances?year=YYYY&employeeId=xxx
// Employees see their own; Admin/HR see any; Dept Manager sees their team
export async function GET(req: NextRequest) {
  const { error, session } = await requireRole([
    "ADMIN",
    "HR_MANAGER",
    "DEPT_MANAGER",
    "EMPLOYEE",
  ]);
  if (error) return error;

  const { searchParams } = req.nextUrl;
  const year = parseInt(searchParams.get("year") ?? String(new Date().getFullYear()), 10);
  const requestedEmployeeId = searchParams.get("employeeId");

  // Resolve which employeeId to query
  let employeeId: string | undefined;

  if (session.user.role === "EMPLOYEE") {
    const emp = await prisma.employee.findUnique({
      where: { userId: session.user.id },
      select: { id: true },
    });
    employeeId = emp?.id;
  } else if (requestedEmployeeId) {
    // Admin/HR/Manager can request a specific employee's balances
    if (session.user.role === "DEPT_MANAGER") {
      // Verify the target employee is in the manager's department
      const managerEmp = await prisma.employee.findUnique({
        where: { userId: session.user.id },
        select: { managedDept: { select: { id: true } } },
      });
      const targetEmp = await prisma.employee.findUnique({
        where: { id: requestedEmployeeId },
        select: { departmentId: true },
      });
      if (managerEmp?.managedDept?.id !== targetEmp?.departmentId) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    }
    employeeId = requestedEmployeeId;
  }

  const balances = await prisma.leaveBalance.findMany({
    where: { ...(employeeId && { employeeId }), year },
    include: { leaveType: true },
    orderBy: { leaveType: { name: "asc" } },
  });

  return NextResponse.json(balances);
}
