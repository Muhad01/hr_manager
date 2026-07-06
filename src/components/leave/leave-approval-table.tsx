"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { LeaveRequest, LeaveType, Employee } from "@/generated/prisma/client";

type RequestRow = LeaveRequest & {
  leaveType: Pick<LeaveType, "name">;
  employee: Pick<Employee, "id" | "firstName" | "lastName">;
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

interface LeaveApprovalTableProps {
  requests: RequestRow[];
  readOnly?: boolean;
}

export function LeaveApprovalTable({ requests, readOnly = false }: LeaveApprovalTableProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [acting, setActing] = useState<string | null>(null);
  const [note, setNote] = useState<Record<string, string>>({});

  if (requests.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 p-10 text-center text-slate-400 text-sm">
        No requests found.
      </div>
    );
  }

  async function act(id: string, action: "approve" | "reject") {
    setActing(id);
    startTransition(async () => {
      await fetch(`/api/leave-requests/${id}/${action}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reviewNote: note[id] ?? "" }),
      });
      setActing(null);
      router.refresh();
    });
  }

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-slate-50 dark:bg-slate-800/50">
          <tr>
            <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Employee</th>
            <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Type</th>
            <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Dates</th>
            <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Days</th>
            <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Status</th>
            {!readOnly && <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Action</th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {requests.map((r) => (
            <tr key={r.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
              <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">
                {r.employee.firstName} {r.employee.lastName}
              </td>
              <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{r.leaveType.name}</td>
              <td className="px-4 py-3 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                {fmtDate(r.startDate)} → {fmtDate(r.endDate)}
              </td>
              <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{r.days}</td>
              <td className="px-4 py-3">
                <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${statusStyle[r.status] ?? ""}`}>
                  {r.status}
                </span>
              </td>
              {!readOnly && r.status === "PENDING" && (
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="Note (optional)"
                      value={note[r.id] ?? ""}
                      onChange={(e) => setNote((n) => ({ ...n, [r.id]: e.target.value }))}
                      className="rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-2 py-1 text-xs w-32 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                    <button
                      onClick={() => act(r.id, "approve")}
                      disabled={isPending && acting === r.id}
                      className="rounded px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium transition-colors disabled:opacity-50"
                    >
                      Approve
                    </button>
                    <button
                      onClick={() => act(r.id, "reject")}
                      disabled={isPending && acting === r.id}
                      className="rounded px-2.5 py-1 bg-red-600 hover:bg-red-500 text-white text-xs font-medium transition-colors disabled:opacity-50"
                    >
                      Reject
                    </button>
                  </div>
                </td>
              )}
              {!readOnly && r.status !== "PENDING" && (
                <td className="px-4 py-3 text-slate-400 text-xs italic">
                  {r.reviewNote ?? "—"}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
