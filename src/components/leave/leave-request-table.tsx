import type { LeaveRequest, LeaveType, Employee } from "@/generated/prisma/client";

type RequestRow = LeaveRequest & {
  leaveType: Pick<LeaveType, "name">;
  employee?: Pick<Employee, "firstName" | "lastName"> | null;
};

const statusStyle: Record<string, string> = {
  PENDING: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
  APPROVED: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
  REJECTED: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
  CANCELLED: "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400",
};

function fmtDate(d: Date | string): string {
  return new Date(d).toLocaleDateString([], { month: "short", day: "numeric" });
}

interface LeaveRequestTableProps {
  requests: RequestRow[];
  showEmployee?: boolean;
  actions?: (request: RequestRow) => React.ReactNode;
}

export function LeaveRequestTable({
  requests,
  showEmployee = false,
  actions,
}: LeaveRequestTableProps) {
  if (requests.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 p-10 text-center text-slate-400 text-sm">
        No leave requests found.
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
              Type
            </th>
            <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">
              Dates
            </th>
            <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">
              Days
            </th>
            <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">
              Status
            </th>
            {actions && (
              <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">
                Action
              </th>
            )}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {requests.map((r) => (
            <tr key={r.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
              {showEmployee && r.employee && (
                <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">
                  {r.employee.firstName} {r.employee.lastName}
                </td>
              )}
              <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{r.leaveType.name}</td>
              <td className="px-4 py-3 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                {fmtDate(r.startDate)} → {fmtDate(r.endDate)}
              </td>
              <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{r.days}</td>
              <td className="px-4 py-3">
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${statusStyle[r.status] ?? ""}`}
                >
                  {r.status}
                </span>
              </td>
              {actions && <td className="px-4 py-3">{actions(r)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
