interface PayrollRow {
  id: string;
  monthYear: string;
  baseSalary?: number;
  deductions?: number;
  bonuses?: number;
  netSalary: number;
  unpaidLeaveDays?: number;
  absentDays?: number;
  payslipUrl: string | null;
  employee?: {
    id: string;
    firstName: string;
    lastName: string;
    department?: { name: string } | null;
  };
}

interface PayrollTableProps {
  payrolls: PayrollRow[];
  showDetails?: boolean;
}

function fmtMoney(n: number): string {
  return `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function PayrollTable({ payrolls, showDetails = false }: PayrollTableProps) {
  if (payrolls.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 p-10 text-center text-slate-400 text-sm">
        No payroll records found.
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-slate-50 dark:bg-slate-800/50">
          <tr>
            {showDetails && (
              <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Employee</th>
            )}
            <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Period</th>
            {showDetails && (
              <>
                <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Base</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Deductions</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Bonus</th>
              </>
            )}
            <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Net</th>
            <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Payslip</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {payrolls.map((p) => (
            <tr key={p.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
              {showDetails && (
                <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">
                  {p.employee ? `${p.employee.firstName} ${p.employee.lastName}` : "—"}
                  {p.employee?.department && (
                    <span className="block text-xs text-slate-400">{p.employee.department.name}</span>
                  )}
                </td>
              )}
              <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{p.monthYear}</td>
              {showDetails && (
                <>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{p.baseSalary != null ? fmtMoney(p.baseSalary) : "—"}</td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                    {p.deductions != null ? (
                      <>
                        {fmtMoney(p.deductions)}
                        {(p.unpaidLeaveDays ?? 0) + (p.absentDays ?? 0) > 0 && (
                          <span className="block text-xs text-amber-600">
                            {p.unpaidLeaveDays ?? 0} unpaid + {p.absentDays ?? 0} absent
                          </span>
                        )}
                      </>
                    ) : "—"}
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{p.bonuses != null ? fmtMoney(p.bonuses) : "—"}</td>
                </>
              )}
              <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">{fmtMoney(p.netSalary)}</td>
              <td className="px-4 py-3">
                {p.payslipUrl ? (
                  <a
                    href={p.payslipUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-indigo-600 hover:text-indigo-700 text-xs font-medium"
                  >
                    Download PDF
                  </a>
                ) : (
                  <span className="text-slate-400 text-xs">—</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
