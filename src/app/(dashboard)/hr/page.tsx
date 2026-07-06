import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { DashboardShell } from "@/components/dashboard/shell";

export default async function HRDashboard() {
  const session = await auth();
  if (!session?.user || session.user.role !== "HR_MANAGER") redirect("/login");

  const [employeeCount, activeCount, deptCount, pendingLeaves] = await Promise.all([
    prisma.employee.count(),
    prisma.employee.count({ where: { status: "ACTIVE" } }),
    prisma.department.count(),
    prisma.leaveRequest.count({ where: { status: "PENDING" } }),
  ]);

  const stats = [
    {
      label: "Total Employees",
      value: String(employeeCount),
      description: "Across all departments",
      color: "text-blue-600 dark:text-blue-400",
    },
    {
      label: "Active",
      value: String(activeCount),
      description: "Currently employed",
      color: "text-emerald-600 dark:text-emerald-400",
    },
    {
      label: "Departments",
      value: String(deptCount),
      description: "Organisational units",
      color: "text-indigo-600 dark:text-indigo-400",
    },
    {
      label: "Pending Leaves",
      value: String(pendingLeaves),
      description: "Awaiting approval",
      color: "text-amber-600 dark:text-amber-400",
    },
  ];

  return (
    <DashboardShell
      role="HR_MANAGER"
      userName={session.user.name ?? session.user.email ?? "HR Manager"}
      title="HR Dashboard"
      subtitle="Manage employees, attendance, leave requests, and documents."
      stats={stats}
      accentColor="bg-blue-600"
    />
  );
}
