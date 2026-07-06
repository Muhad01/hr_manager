"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

interface AttendanceDateFilterProps {
  defaultStart?: string;
  defaultEnd?: string;
}

export function AttendanceDateFilter({
  defaultStart,
  defaultEnd,
}: AttendanceDateFilterProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [startDate, setStartDate] = useState(
    defaultStart ?? searchParams.get("startDate") ?? ""
  );
  const [endDate, setEndDate] = useState(
    defaultEnd ?? searchParams.get("endDate") ?? ""
  );

  function apply() {
    const params = new URLSearchParams();
    if (startDate) params.set("startDate", startDate);
    if (endDate) params.set("endDate", endDate);
    router.push(`?${params.toString()}`);
  }

  function reset() {
    setStartDate("");
    setEndDate("");
    router.push("?");
  }

  return (
    <div className="flex flex-wrap items-end gap-3 mb-6">
      <div>
        <label className="block text-xs font-medium text-slate-500 mb-1">From</label>
        <input
          type="date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
          className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </div>
      <div>
        <label className="block text-xs font-medium text-slate-500 mb-1">To</label>
        <input
          type="date"
          value={endDate}
          min={startDate}
          onChange={(e) => setEndDate(e.target.value)}
          className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </div>
      <button
        onClick={apply}
        className="rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-medium px-4 py-2 text-sm transition-colors"
      >
        Filter
      </button>
      {(startDate || endDate) && (
        <button
          onClick={reset}
          className="rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 px-4 py-2 text-sm transition-colors hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          Clear
        </button>
      )}
    </div>
  );
}
