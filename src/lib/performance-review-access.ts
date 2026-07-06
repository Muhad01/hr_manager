import { prisma } from "@/lib/db";
import type { Role } from "@/generated/prisma/client";

/** Returns true if the caller may act on a performance review for the given employee. */
export async function canAccessPerformanceReview(
  role: Role,
  userId: string,
  employeeId: string
): Promise<boolean> {
  if (role === "ADMIN" || role === "HR_MANAGER") return true;

  if (role === "EMPLOYEE") {
    const own = await prisma.employee.findUnique({
      where: { userId },
      select: { id: true },
    });
    return own?.id === employeeId;
  }

  if (role === "DEPT_MANAGER") {
    const manager = await prisma.employee.findUnique({
      where: { userId },
      select: { managedDept: { select: { id: true } } },
    });
    if (!manager?.managedDept) return false;

    const target = await prisma.employee.findUnique({
      where: { id: employeeId },
      select: { departmentId: true },
    });
    return target?.departmentId === manager.managedDept.id;
  }

  return false;
}
