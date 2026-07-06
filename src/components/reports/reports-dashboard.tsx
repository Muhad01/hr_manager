"use client";

import { useState, useTransition } from "react";
import type { HRAnalytics } from "@/lib/reports/analytics";

interface ReportsDashboardProps {
  initialData: HRAnalytics;
}

function BarChart({ items, labelKey, valueKey }: { items: Record<string, string | number>[]; labelKey: string; valueKey: string }) {
  const max = Math.max(...items.map((i) => Number(i[valueKey])), 1);

  return (
    <div className="space-y-2">
      {items.map((item) => (
        <div key={String(item[labelKey])}>
          <div className="flex justify-between text-xs text-slate-500 mb-1">
            <span>{item[labelKey]}</span>
            <span>{item[valueKey]}</span>
          </div>
          <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-indigo-500 transition-all"
              style={{ width: `${(Number(item[valueKey]) / max) * 100}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ReportsDashboard({ initialData }: ReportsDashboardProps) {
  const [data, setData] = useState(initialData);
  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function loadAiSummary() {
    startTransition(async () => {
      const res = await fetch("/api/reports/analytics?ai=true");
      if (res.ok) {
        const json = await res.json();
        setData(json);
        setAiSummary(json.aiSummary ?? null);
      }
    });
  }

  const att = data.attendanceThisMonth;
  const attTotal = att.present + att.absent + att.onLeave + att.halfDay;

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Active Employees", value: data.totalActiveEmployees },
          { label: "Pending Leaves", value: data.pendingLeaveRequests },
          { label: "Open Roles", value: data.openJobPostings },
          { label: "Attendance Records", value: attTotal },
        ].map((s) => (
          <div key={s.label} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <p className="text-xs text-slate-500 uppercase tracking-wider">{s.label}</p>
            <p className="text-3xl font-bold text-slate-900 dark:text-white mt-1">{s.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100 mb-4">Headcount by Department</h3>
          <BarChart items={data.headcountByDepartment.map((d) => ({ department: d.department, count: d.count }))} labelKey="department" valueKey="count" />
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100 mb-4">Leave Usage This Month</h3>
          {data.leaveUsageThisMonth.length === 0 ? (
            <p className="text-sm text-slate-400">No approved leave this month.</p>
          ) : (
            <BarChart items={data.leaveUsageThisMonth.map((l) => ({ type: l.type, days: l.days }))} labelKey="type" valueKey="days" />
          )}
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100 mb-4">Attendance This Month</h3>
          <BarChart
            items={[
              { status: "Present", count: att.present },
              { status: "Absent", count: att.absent },
              { status: "On Leave", count: att.onLeave },
              { status: "Half Day", count: att.halfDay },
            ]}
            labelKey="status"
            valueKey="count"
          />
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100 mb-4">Candidates by Stage</h3>
          {data.candidatesByStage.length === 0 ? (
            <p className="text-sm text-slate-400">No candidates yet.</p>
          ) : (
            <BarChart items={data.candidatesByStage.map((c) => ({ stage: c.stage, count: c.count }))} labelKey="stage" valueKey="count" />
          )}
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">AI Trends Summary</h3>
          <button
            onClick={loadAiSummary}
            disabled={isPending}
            className="text-xs rounded-lg bg-indigo-600 text-white px-3 py-1.5 disabled:opacity-50"
          >
            {isPending ? "Generating…" : "Generate summary"}
          </button>
        </div>
        {aiSummary ? (
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{aiSummary}</p>
        ) : (
          <p className="text-sm text-slate-400">Click to generate a natural-language summary of this month&apos;s HR trends.</p>
        )}
      </div>
    </div>
  );
}
