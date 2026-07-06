import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { prisma } from "@/lib/db";
import { AttendanceDateFilter } from "@/components/attendance/attendance-date-filter";
import { AttendanceTable } from "@/components/attendance/attendance-table";

export default async function ManagerAttendancePage({
  searchParams,
}: {
  searchParams: Promise<{ startDate?: string; endDate?: string }>;
}) {
  const session = await auth();
  if (!session?.user || session.user.role !== "DEPT_MANAGER") redirect("/login");

  const params = await searchParams;

  const managerEmp = await prisma.employee.findUnique({
    where: { userId: session.user.id },
    include: {
      managedDept: {
        include: {
          employees: {
            where: { status: "ACTIVE" },
            select: { id: true },
          },
        },
      },
    },
  });

  const dept = managerEmp?.managedDept;
  const teamIds = dept?.employees.map((e) => e.id) ?? [];

  const now = new Date();
  const todayUTC = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));

  let dateFilter: { gte: Date; lt: Date } = {
    gte: todayUTC,
    lt: new Date(todayUTC.getTime() + 86400000),
  };

  if (params.startDate && params.endDate) {
    const start = new Date(`${params.startDate}T00:00:00.000Z`);
    const end = new Date(`${params.endDate}T00:00:00.000Z`);
    end.setUTCDate(end.getUTCDate() + 1);
    dateFilter = { gte: start, lt: end };
  }

  const records = await prisma.attendance.findMany({
    where: {
      employeeId: { in: teamIds },
      date: dateFilter,
    },
    include: {
      employee: { select: { firstName: true, lastName: true } },
    },
    orderBy: [{ date: "desc" }, { employee: { firstName: "asc" } }],
  });

  return (
    <div className="p-8 max-w-5xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Team Attendance</h1>
        <p className="text-slate-500 mt-1">
          {dept?.name ?? "No department assigned"} — view-only (corrections go through HR).
        </p>
      </div>

      <Suspense fallback={<div className="h-10 mb-6" />}>
        <AttendanceDateFilter
          defaultStart={params.startDate}
          defaultEnd={params.endDate}
        />
      </Suspense>

      <AttendanceTable records={records} showEmployee />
    </div>
  );
}
