"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

interface Department {
  id: string;
  name: string;
}

interface PayrollGenerateFormProps {
  departments: Department[];
  defaultMonth: string;
}

export function PayrollGenerateForm({ departments, defaultMonth }: PayrollGenerateFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [monthYear, setMonthYear] = useState(defaultMonth);
  const [departmentId, setDepartmentId] = useState("");
  const [bonus, setBonus] = useState("0");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    setError(null);

    startTransition(async () => {
      const res = await fetch("/api/payroll/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          monthYear,
          departmentId: departmentId || undefined,
          bonus: Number(bonus) || 0,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Generation failed");
        return;
      }

      setMessage(`Generated ${data.generated} payslip(s).${data.errors?.length ? ` ${data.errors.length} skipped.` : ""}`);
      router.refresh();
    });
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
      <h2 className="text-base font-semibold text-slate-800 dark:text-slate-100">Generate Payroll</h2>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <label className="block">
          <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">Month</span>
          <input
            type="month"
            value={monthYear}
            onChange={(e) => setMonthYear(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
            required
          />
        </label>

        <label className="block">
          <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">Department</span>
          <select
            value={departmentId}
            onChange={(e) => setDepartmentId(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
          >
            <option value="">All departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">Bonus (all)</span>
          <input
            type="number"
            min="0"
            step="0.01"
            value={bonus}
            onChange={(e) => setBonus(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
          />
        </label>
      </div>

      {message && <p className="text-sm text-emerald-600">{message}</p>}
      {error && <p className="text-sm text-red-600">{error}</p>}

      <button
        type="submit"
        disabled={isPending}
        className="rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-medium px-4 py-2 transition-colors"
      >
        {isPending ? "Generating…" : "Generate for active employees"}
      </button>
    </form>
  );
}
