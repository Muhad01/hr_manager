import { prisma } from "@/lib/db";

/** Creates leave balance rows for a new employee for the current year. */
export async function initializeLeaveBalancesForEmployee(
  employeeId: string,
  year = new Date().getFullYear()
): Promise<void> {
  const leaveTypes = await prisma.leaveType.findMany();

  await prisma.leaveBalance.createMany({
    data: leaveTypes.map((lt) => ({
      employeeId,
      leaveTypeId: lt.id,
      year,
      totalDays: lt.defaultDays,
      usedDays: 0,
    })),
    skipDuplicates: true,
  });
}
