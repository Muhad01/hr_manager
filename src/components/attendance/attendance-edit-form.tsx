"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { Attendance, AttendanceStatus, Employee } from "@/generated/prisma/client";

type AttendanceRow = Attendance & {
  employee: Pick<Employee, "firstName" | "lastName">;
};

const statuses: AttendanceStatus[] = [
  "PRESENT",
  "ABSENT",
  "ON_LEAVE",
  "HALF_DAY",
  "HOLIDAY",
];

function toInputValue(d: Date | string | null | undefined): string {
  if (!d) return "";
  const date = new Date(d);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

interface AttendanceEditFormProps {
  record: AttendanceRow;
}

export function AttendanceEditForm({ record }: AttendanceEditFormProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    clockIn: toInputValue(record.clockIn),
    clockOut: toInputValue(record.clockOut),
    status: record.status,
    notes: record.notes ?? "",
  });

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    startTransition(async () => {
      const res = await fetch(`/api/attendance/${record.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clockIn: form.clockIn || null,
          clockOut: form.clockOut || null,
          status: form.status,
          notes: form.notes || null,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        setError(data.error ?? "Update failed");
        return;
      }

      setOpen(false);
      router.refresh();
    });
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="text-indigo-600 dark:text-indigo-400 hover:underline text-xs font-medium"
      >
        Edit
      </button>
    );
  }

  return (
    <form
      onSubmit={handleSave}
      className="mt-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 p-3 space-y-2 min-w-[220px]"
    >
      <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
        Correcting: {record.employee.firstName} {record.employee.lastName}
      </p>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="block text-xs text-slate-500 mb-0.5">Clock In</label>
          <input
            type="datetime-local"
            value={form.clockIn}
            onChange={(e) => setForm((f) => ({ ...f, clockIn: e.target.value }))}
            className="w-full rounded border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-2 py-1 text-xs"
          />
        </div>
        <div>
          <label className="block text-xs text-slate-500 mb-0.5">Clock Out</label>
          <input
            type="datetime-local"
            value={form.clockOut}
            onChange={(e) => setForm((f) => ({ ...f, clockOut: e.target.value }))}
            className="w-full rounded border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-2 py-1 text-xs"
          />
        </div>
      </div>
      <div>
        <label className="block text-xs text-slate-500 mb-0.5">Status</label>
        <select
          value={form.status}
          onChange={(e) =>
            setForm((f) => ({ ...f, status: e.target.value as AttendanceStatus }))
          }
          className="w-full rounded border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-2 py-1 text-xs"
        >
          {statuses.map((s) => (
            <option key={s} value={s}>
              {s.replace("_", " ")}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="block text-xs text-slate-500 mb-0.5">Notes</label>
        <input
          type="text"
          value={form.notes}
          onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
          className="w-full rounded border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-2 py-1 text-xs"
        />
      </div>
      {error && <p className="text-xs text-red-500">{error}</p>}
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={isPending}
          className="rounded bg-indigo-600 hover:bg-indigo-500 text-white px-2.5 py-1 text-xs font-medium disabled:opacity-50"
        >
          {isPending ? "Saving…" : "Save"}
        </button>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="rounded border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 px-2.5 py-1 text-xs"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
