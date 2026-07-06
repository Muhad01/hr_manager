import type { Attendance, Employee } from "@/generated/prisma/client";

type AttendanceRow = Attendance & {
  employee?: Pick<Employee, "firstName" | "lastName"> | null;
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

interface AttendanceTableProps {
  records: AttendanceRow[];
  showEmployee?: boolean;
}

export function AttendanceTable({ records, showEmployee = false }: AttendanceTableProps) {
  if (records.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 p-10 text-center text-slate-400 text-sm">
        No attendance records found.
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-slate-50 dark:bg-slate-800/50">
          <tr>
            {showEmployee && (
              <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">
                Employee
              </th>
            )}
            <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">
              Date
            </th>
            <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">
              Clock In
            </th>
            <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">
              Clock Out
            </th>
            <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">
              Status
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {records.map((r) => (
            <tr key={r.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
              {showEmployee && r.employee && (
                <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">
                  {r.employee.firstName} {r.employee.lastName}
                </td>
              )}
              <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{fmtDate(r.date)}</td>
              <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{fmt(r.clockIn)}</td>
              <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{fmt(r.clockOut)}</td>
              <td className="px-4 py-3">
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${statusColors[r.status] ?? ""}`}
                >
                  {r.status.replace("_", " ")}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
