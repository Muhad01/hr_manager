import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { DashboardShell } from "@/components/dashboard/shell";

export default async function EmployeeDashboard() {
  const session = await auth();
  if (!session?.user || session.user.role !== "EMPLOYEE") redirect("/login");

  const employee = await prisma.employee.findUnique({
    where: { userId: session.user.id },
    include: {
      department: { select: { name: true } },
    },
  });

  if (!employee) redirect("/login");

  const year = new Date().getFullYear();
  const now = new Date();
  const todayUTC = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));

  const [balances, todayRecord] = await Promise.all([
    prisma.leaveBalance.findMany({
      where: { employeeId: employee.id, year },
    }),
    prisma.attendance.findUnique({
      where: { employeeId_date: { employeeId: employee.id, date: todayUTC } },
    }),
  ]);

  const totalRemaining = balances.reduce(
    (sum, b) => sum + (b.totalDays - b.usedDays),
    0
  );

  const attendanceStatus = todayRecord
    ? todayRecord.clockOut
      ? "Done"
      : todayRecord.clockIn
        ? "Clocked in"
        : "Not started"
    : "Not started";

  const stats = [
    {
      label: "Department",
      value: employee.department?.name ?? "—",
      description: "Your organisational unit",
      color: "text-amber-600 dark:text-amber-400",
    },
    {
      label: "Job Title",
      value: employee.jobTitle ?? "—",
      description: "Your current role",
      color: "text-indigo-600 dark:text-indigo-400",
    },
    {
      label: "Leave Balance",
      value: String(totalRemaining),
      description: "Days remaining this year",
      color: "text-emerald-600 dark:text-emerald-400",
    },
    {
      label: "Today",
      value: attendanceStatus,
      description: "Attendance status",
      color: "text-blue-600 dark:text-blue-400",
    },
  ];

  return (
    <DashboardShell
      role="EMPLOYEE"
      userName={`${employee.firstName} ${employee.lastName}`}
      title="My Dashboard"
      subtitle="View your profile, attendance records, leave balance, and documents."
      stats={stats}
      accentColor="bg-amber-600"
    />
  );
}
