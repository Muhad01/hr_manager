import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { DashboardShell } from "@/components/dashboard/shell";

export default async function AdminDashboard() {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") redirect("/login");

  const [employeeCount, departmentCount, activeCount] = await Promise.all([
    prisma.employee.count(),
    prisma.department.count(),
    prisma.employee.count({ where: { status: "ACTIVE" } }),
  ]);

  const stats = [
    {
      label: "Total Employees",
      value: String(employeeCount),
      description: "Across all departments",
      color: "text-indigo-600 dark:text-indigo-400",
    },
    {
      label: "Departments",
      value: String(departmentCount),
      description: "Active organisational units",
      color: "text-purple-600 dark:text-purple-400",
    },
    {
      label: "Active Staff",
      value: String(activeCount),
      description: "Currently employed",
      color: "text-emerald-600 dark:text-emerald-400",
    },
    {
      label: "Roles",
      value: "4",
      description: "Admin · HR · Manager · Employee",
      color: "text-amber-600 dark:text-amber-400",
    },
  ];

  return (
    <DashboardShell
      role="ADMIN"
      userName={session.user.name ?? session.user.email ?? "Admin"}
      title="Admin Dashboard"
      subtitle="Full system access — employees, departments, and configuration."
      stats={stats}
      accentColor="bg-purple-600"
    />
  );
}
