import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { prisma } from "@/lib/db";
import { AttendanceDateFilter } from "@/components/attendance/attendance-date-filter";
import { AttendanceEditForm } from "@/components/attendance/attendance-edit-form";
import type { Attendance, AttendanceStatus, Employee } from "@/generated/prisma/client";

type AttendanceRow = Attendance & {
  employee: Pick<Employee, "firstName" | "lastName">;
};

const statusColors: Record<string, string> = {
  PRESENT: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
  ABSENT: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
  ON_LEAVE: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  HALF_DAY: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
  HOLIDAY: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400",
};

function fmt(d: Date | string | null | undefined): string {
  if (!d) return "—";
  return new Date(d).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function fmtDate(d: Date | string): string {
  return new Date(d).toLocaleDateString([], {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export default async function HRAttendancePage({
  searchParams,
}: {
  searchParams: Promise<{ startDate?: string; endDate?: string }>;
}) {
  const session = await auth();
  if (!session?.user || session.user.role !== "HR_MANAGER") redirect("/login");

  const params = await searchParams;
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

  const records = (await prisma.attendance.findMany({
    where: { date: dateFilter },
    include: {
      employee: { select: { firstName: true, lastName: true } },
    },
    orderBy: [{ date: "desc" }, { employee: { lastName: "asc" } }],
  })) as AttendanceRow[];

  return (
    <div className="p-8 max-w-6xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Attendance</h1>
        <p className="text-slate-500 mt-1">
          View and correct attendance records across the organisation.
        </p>
      </div>

      <Suspense fallback={<div className="h-10 mb-6" />}>
        <AttendanceDateFilter
          defaultStart={params.startDate}
          defaultEnd={params.endDate}
        />
      </Suspense>

      {records.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 p-10 text-center text-slate-400 text-sm">
          No attendance records for the selected period.
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800/50">
              <tr>
                {["Employee", "Date", "Clock In", "Clock Out", "Status", "Action"].map((h) => (
                  <th
                    key={h}
                    className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {records.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 align-top">
                  <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">
                    {r.employee.firstName} {r.employee.lastName}
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{fmtDate(r.date)}</td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{fmt(r.clockIn)}</td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{fmt(r.clockOut)}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${statusColors[r.status as AttendanceStatus] ?? ""}`}
                    >
                      {r.status.replace("_", " ")}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <AttendanceEditForm record={r} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
