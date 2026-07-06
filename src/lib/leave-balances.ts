import { prisma } from "@/lib/db";

/** Creates leave balance rows for a new employee for the current year. */
export async function initializeLeaveBalancesForEmployee(
  employeeId: string,
  year = new Date().getFullYear()
): Promise<void> {
  const leaveTypes = await prisma.leaveType.findMany();

  for (const lt of leaveTypes) {
    await prisma.leaveBalance.upsert({
      where: {
        employeeId_leaveTypeId_year: {
          employeeId,
          leaveTypeId: lt.id,
          year,
        },
      },
      update: {},
      create: {
        employeeId,
        leaveTypeId: lt.id,
        year,
        totalDays: lt.defaultDays,
        usedDays: 0,
      },
    });
  }
}
