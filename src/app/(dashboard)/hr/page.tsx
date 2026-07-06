import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { DashboardShell } from "@/components/dashboard/shell";

export default async function HRDashboard() {
  const session = await auth();
  if (!session?.user || session.user.role !== "HR_MANAGER") redirect("/login");

  const [activeCount, pendingLeaves, openJobs, candidates] = await Promise.all([
    prisma.employee.count({ where: { status: "ACTIVE" } }),
    prisma.leaveRequest.count({ where: { status: "PENDING" } }),
    prisma.jobPosting.count({ where: { status: "OPEN" } }),
    prisma.candidate.count(),
  ]);

  const stats = [
    {
      label: "Active Employees",
      value: String(activeCount),
      description: "Currently employed",
      color: "text-blue-600 dark:text-blue-400",
    },
    {
      label: "Pending Leaves",
      value: String(pendingLeaves),
      description: "Awaiting approval",
      color: "text-amber-600 dark:text-amber-400",
    },
    {
      label: "Open Roles",
      value: String(openJobs),
      description: "Active job postings",
      color: "text-purple-600 dark:text-purple-400",
    },
    {
      label: "Candidates",
      value: String(candidates),
      description: "Resumes screened",
      color: "text-emerald-600 dark:text-emerald-400",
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
