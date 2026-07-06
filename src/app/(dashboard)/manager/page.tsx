import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { DashboardShell } from "@/components/dashboard/shell";

export default async function ManagerDashboard() {
  const session = await auth();
  if (!session?.user || session.user.role !== "DEPT_MANAGER") redirect("/login");

  const employee = await prisma.employee.findUnique({
    where: { userId: session.user.id },
    include: {
      managedDept: {
        include: {
          employees: { where: { status: "ACTIVE" }, select: { id: true } },
        },
      },
    },
  });

  const dept = employee?.managedDept;
  const deptName = dept?.name ?? "No department assigned";
  const teamIds = dept?.employees.map((e) => e.id) ?? [];

  const now = new Date();
  const todayUTC = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));

  const [pendingApprovals, presentToday] = await Promise.all([
    prisma.leaveRequest.count({
      where: {
        status: "PENDING",
        employee: { departmentId: dept?.id },
      },
    }),
    prisma.attendance.count({
      where: {
        employeeId: { in: teamIds },
        date: { gte: todayUTC, lt: new Date(todayUTC.getTime() + 86400000) },
        status: "PRESENT",
      },
    }),
  ]);

  const stats = [
    {
      label: "Department",
      value: deptName,
      description: "Your managed unit",
      color: "text-emerald-600 dark:text-emerald-400",
    },
    {
      label: "Team Size",
      value: String(teamIds.length),
      description: "Active members",
      color: "text-indigo-600 dark:text-indigo-400",
    },
    {
      label: "Pending Approvals",
      value: String(pendingApprovals),
      description: "Leave requests to review",
      color: "text-amber-600 dark:text-amber-400",
    },
    {
      label: "Present Today",
      value: String(presentToday),
      description: "Team members clocked in",
      color: "text-blue-600 dark:text-blue-400",
    },
  ];

  return (
    <DashboardShell
      role="DEPT_MANAGER"
      userName={
        employee
          ? `${employee.firstName} ${employee.lastName}`
          : (session.user.email ?? "Manager")
      }
      title="Department Dashboard"
      subtitle={`Managing ${deptName} — team overview, attendance, and leave approvals.`}
      stats={stats}
      accentColor="bg-emerald-600"
    />
  );
}
