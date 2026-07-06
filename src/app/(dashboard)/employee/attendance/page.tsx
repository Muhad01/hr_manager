import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { ClockWidget } from "@/components/attendance/clock-widget";
import { AttendanceTable } from "@/components/attendance/attendance-table";

export default async function EmployeeAttendancePage() {
  const session = await auth();
  if (!session?.user || session.user.role !== "EMPLOYEE") redirect("/login");

  const employee = await prisma.employee.findUnique({
    where: { userId: session.user.id },
    select: { id: true },
  });

  if (!employee) redirect("/login");

  const now = new Date();
  const todayUTC = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));

  const [todayRecord, monthHistory] = await Promise.all([
    prisma.attendance.findUnique({
      where: { employeeId_date: { employeeId: employee.id, date: todayUTC } },
    }),
    prisma.attendance.findMany({
      where: { employeeId: employee.id, date: { gte: monthStart } },
      orderBy: { date: "desc" },
    }),
  ]);

  return (
    <div className="p-8 max-w-4xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">My Attendance</h1>
        <p className="text-slate-500 mt-1">Track your daily clock-in/out and monthly history.</p>
      </div>

      <ClockWidget initialRecord={todayRecord} />

      <div className="mt-10">
        <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100 mb-4">
          This Month
        </h2>
        <AttendanceTable records={monthHistory} showEmployee={false} />
      </div>
    </div>
  );
}
