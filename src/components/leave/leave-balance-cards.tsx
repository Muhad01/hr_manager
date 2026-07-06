import type { LeaveBalance, LeaveType } from "@/generated/prisma/client";

type BalanceWithType = LeaveBalance & { leaveType: LeaveType };

const colors = [
  "border-indigo-200 dark:border-indigo-800",
  "border-emerald-200 dark:border-emerald-800",
  "border-amber-200 dark:border-amber-800",
  "border-rose-200 dark:border-rose-800",
];

interface LeaveBalanceCardsProps {
  balances: BalanceWithType[];
}

export function LeaveBalanceCards({ balances }: LeaveBalanceCardsProps) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
      {balances.map((b, i) => {
        const remaining = b.totalDays - b.usedDays;
        const pct = b.totalDays > 0 ? (b.usedDays / b.totalDays) * 100 : 0;
        return (
          <div
            key={b.id}
            className={`rounded-xl border-2 ${colors[i % colors.length]} bg-white dark:bg-slate-900 p-4`}
          >
            <p className="text-xs font-medium text-slate-500 mb-2 truncate">{b.leaveType.name}</p>
            <p className="text-3xl font-bold text-slate-900 dark:text-white">{remaining}</p>
            <p className="text-xs text-slate-400 mb-3">of {b.totalDays} days remaining</p>
            <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-indigo-500 transition-all"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
