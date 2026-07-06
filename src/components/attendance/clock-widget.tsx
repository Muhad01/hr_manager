"use client";

import { useState, useTransition } from "react";
import type { Attendance } from "@/generated/prisma/client";

type AttendanceRecord = Pick<Attendance, "id" | "clockIn" | "clockOut" | "status">;

function formatTime(d: Date | string | null | undefined): string {
  if (!d) return "—";
  return new Date(d).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

interface ClockWidgetProps {
  initialRecord: AttendanceRecord | null;
}

export function ClockWidget({ initialRecord }: ClockWidgetProps) {
  const [record, setRecord] = useState<AttendanceRecord | null>(initialRecord);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const clockedIn = !!record?.clockIn;
  const clockedOut = !!record?.clockOut;
  const canClock = !clockedOut;

  const label = !clockedIn ? "Clock In" : !clockedOut ? "Clock Out" : "Done for today";

  async function handleClock() {
    setError(null);
    startTransition(async () => {
      const res = await fetch("/api/attendance/clock", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Something went wrong");
      } else {
        setRecord(data.record);
      }
    });
  }

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm max-w-sm">
      <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-4">
        Today — {new Date().toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" })}
      </p>

      <div className="flex gap-8 mb-6">
        <div>
          <p className="text-xs text-slate-400 mb-1">Clock In</p>
          <p className="text-xl font-semibold text-slate-900 dark:text-white">
            {formatTime(record?.clockIn)}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-400 mb-1">Clock Out</p>
          <p className="text-xl font-semibold text-slate-900 dark:text-white">
            {formatTime(record?.clockOut)}
          </p>
        </div>
      </div>

      {error && (
        <p className="text-sm text-red-500 mb-3">{error}</p>
      )}

      <button
        onClick={handleClock}
        disabled={isPending || !canClock}
        className={`w-full rounded-xl py-3 text-sm font-semibold transition-colors ${
          !canClock
            ? "bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-not-allowed"
            : clockedIn
            ? "bg-rose-600 hover:bg-rose-500 text-white"
            : "bg-indigo-600 hover:bg-indigo-500 text-white"
        }`}
      >
        {isPending ? "…" : label}
      </button>

      {record?.status && (
        <p className="text-xs text-center text-slate-400 mt-3">Status: {record.status}</p>
      )}
    </div>
  );
}
