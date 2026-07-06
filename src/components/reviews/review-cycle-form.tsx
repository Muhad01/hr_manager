"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

interface ReviewCycle {
  id: string;
  label: string;
  status: string;
  startDate: Date | string;
  endDate: Date | string;
}

export function ReviewCycleForm() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [label, setLabel] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    startTransition(async () => {
      const res = await fetch("/api/review-cycles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ label, startDate, endDate }),
      });

      if (!res.ok) {
        const data = await res.json();
        setError(data.error ?? "Failed to create cycle");
        return;
      }

      setLabel("");
      setStartDate("");
      setEndDate("");
      router.refresh();
    });
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
      <h2 className="text-base font-semibold text-slate-800 dark:text-slate-100">New Review Cycle</h2>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <label className="block">
          <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">Label</span>
          <input
            type="text"
            placeholder="2026-H1"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
            required
          />
        </label>
        <label className="block">
          <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">Start</span>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
            required
          />
        </label>
        <label className="block">
          <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">End</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
            required
          />
        </label>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button
        type="submit"
        disabled={isPending}
        className="rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-medium px-4 py-2"
      >
        {isPending ? "Creating…" : "Open cycle for all active employees"}
      </button>
    </form>
  );
}

interface CycleListProps {
  cycles: ReviewCycle[];
}

export function ReviewCycleList({ cycles }: CycleListProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function closeCycle(id: string) {
    startTransition(async () => {
      await fetch(`/api/review-cycles/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "CLOSED" }),
      });
      router.refresh();
    });
  }

  if (cycles.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 p-10 text-center text-slate-400 text-sm">
        No review cycles yet.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {cycles.map((c) => (
        <div key={c.id} className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 px-4 py-3">
          <div>
            <p className="font-medium text-slate-900 dark:text-white">{c.label}</p>
            <p className="text-xs text-slate-500">
              {new Date(c.startDate).toLocaleDateString()} — {new Date(c.endDate).toLocaleDateString()}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${c.status === "OPEN" ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>
              {c.status}
            </span>
            {c.status === "OPEN" && (
              <button
                onClick={() => closeCycle(c.id)}
                disabled={isPending}
                className="text-xs text-red-600 hover:text-red-700 disabled:opacity-50"
              >
                Close
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
