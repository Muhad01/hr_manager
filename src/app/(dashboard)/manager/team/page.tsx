import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { AttendanceTable } from "@/components/attendance/attendance-table";

export default async function ManagerTeamPage() {
  const session = await auth();
  if (!session?.user || session.user.role !== "DEPT_MANAGER") redirect("/login");

  const managerEmp = await prisma.employee.findUnique({
    where: { userId: session.user.id },
    include: {
      managedDept: {
        include: {
          employees: {
            where: { status: "ACTIVE" },
            select: { id: true, firstName: true, lastName: true, jobTitle: true },
          },
        },
      },
    },
  });

  const dept = managerEmp?.managedDept;
  const teamIds = dept?.employees.map((e) => e.id) ?? [];

  const now = new Date();
  const todayUTC = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));

  const todayAttendance = await prisma.attendance.findMany({
    where: {
      employeeId: { in: teamIds },
      date: { gte: todayUTC, lt: new Date(todayUTC.getTime() + 86400000) },
    },
    include: {
      employee: { select: { firstName: true, lastName: true } },
    },
    orderBy: { employee: { firstName: "asc" } },
  });

  const presentIds = new Set(todayAttendance.map((a) => a.employeeId));
  const absent = dept?.employees.filter((e) => !presentIds.has(e.id)) ?? [];

  return (
    <div className="p-8 max-w-5xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">My Team</h1>
        <p className="text-slate-500 mt-1">
          {dept?.name ?? "No department assigned"} — {dept?.employees.length ?? 0} member(s)
        </p>
      </div>

      {/* Today summary cards */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        {[
          { label: "Present Today", value: todayAttendance.filter((a) => a.status === "PRESENT").length, color: "text-emerald-600 dark:text-emerald-400" },
          { label: "On Leave", value: todayAttendance.filter((a) => a.status === "ON_LEAVE").length, color: "text-blue-600 dark:text-blue-400" },
          { label: "Not Clocked In", value: absent.length, color: "text-red-600 dark:text-red-400" },
        ].map((s) => (
          <div key={s.label} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">{s.label}</p>
            <p className={`text-3xl font-bold ${s.color}`}>{s.value}</p>
          </div>
        ))}
      </div>

      <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100 mb-4">Today's Attendance</h2>
      <AttendanceTable records={todayAttendance} showEmployee />

      {absent.length > 0 && (
        <div className="mt-6">
          <h2 className="text-sm font-semibold text-red-600 dark:text-red-400 mb-3">
            Not clocked in yet ({absent.length})
          </h2>
          <div className="flex flex-wrap gap-2">
            {absent.map((e) => (
              <span
                key={e.id}
                className="rounded-full bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 px-3 py-1 text-sm text-red-700 dark:text-red-400"
              >
                {e.firstName} {e.lastName}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
