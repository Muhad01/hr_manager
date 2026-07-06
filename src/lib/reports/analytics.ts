import { prisma } from "@/lib/db";

export interface HRAnalytics {
  headcountByDepartment: { department: string; count: number }[];
  attendanceThisMonth: {
    present: number;
    absent: number;
    onLeave: number;
    halfDay: number;
  };
  leaveUsageThisMonth: { type: string; days: number }[];
  totalActiveEmployees: number;
  pendingLeaveRequests: number;
  openJobPostings: number;
  candidatesByStage: { stage: string; count: number }[];
}

export async function getHRAnalytics(): Promise<HRAnalytics> {
  const now = new Date();
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const monthEnd = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0, 23, 59, 59));

  const [
    departments,
    activeCount,
    pendingLeaves,
    openJobs,
    attendanceRecords,
    leaveRequests,
    candidates,
  ] = await Promise.all([
    prisma.department.findMany({
      include: { _count: { select: { employees: { where: { status: "ACTIVE" } } } } },
      orderBy: { name: "asc" },
    }),
    prisma.employee.count({ where: { status: "ACTIVE" } }),
    prisma.leaveRequest.count({ where: { status: "PENDING" } }),
    prisma.jobPosting.count({ where: { status: "OPEN" } }),
    prisma.attendance.findMany({
      where: { date: { gte: monthStart, lte: monthEnd } },
      select: { status: true },
    }),
    prisma.leaveRequest.findMany({
      where: {
        status: "APPROVED",
        startDate: { lte: monthEnd },
        endDate: { gte: monthStart },
      },
      include: { leaveType: { select: { name: true } } },
    }),
    prisma.candidate.groupBy({
      by: ["status"],
      _count: { id: true },
    }),
  ]);

  const attendanceThisMonth = {
    present: 0,
    absent: 0,
    onLeave: 0,
    halfDay: 0,
  };

  for (const r of attendanceRecords) {
    switch (r.status) {
      case "PRESENT":
        attendanceThisMonth.present += 1;
        break;
      case "ABSENT":
        attendanceThisMonth.absent += 1;
        break;
      case "ON_LEAVE":
        attendanceThisMonth.onLeave += 1;
        break;
      case "HALF_DAY":
        attendanceThisMonth.halfDay += 1;
        break;
    }
  }

  const leaveByType = new Map<string, number>();
  for (const lr of leaveRequests) {
    const name = lr.leaveType.name;
    leaveByType.set(name, (leaveByType.get(name) ?? 0) + lr.days);
  }

  return {
    headcountByDepartment: departments.map((d) => ({
      department: d.name,
      count: d._count.employees,
    })),
    attendanceThisMonth,
    leaveUsageThisMonth: [...leaveByType.entries()].map(([type, days]) => ({ type, days })),
    totalActiveEmployees: activeCount,
    pendingLeaveRequests: pendingLeaves,
    openJobPostings: openJobs,
    candidatesByStage: candidates.map((c) => ({
      stage: c.status,
      count: c._count.id,
    })),
  };
}
