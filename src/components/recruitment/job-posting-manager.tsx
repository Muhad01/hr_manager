"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

interface Department {
  id: string;
  name: string;
}

interface JobPostingRow {
  id: string;
  title: string;
  description: string;
  status: string;
  department: { name: string } | null;
  _count: { candidates: number };
}

interface JobPostingManagerProps {
  departments: Department[];
  postings: JobPostingRow[];
}

export function JobPostingManager({ departments, postings }: JobPostingManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [requirements, setRequirements] = useState("");
  const [departmentId, setDepartmentId] = useState("");

  async function createJob(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      await fetch("/api/job-postings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, description, requirements, departmentId: departmentId || undefined }),
      });
      setTitle("");
      setDescription("");
      setRequirements("");
      setDepartmentId("");
      setShowForm(false);
      router.refresh();
    });
  }

  function closeJob(id: string) {
    startTransition(async () => {
      await fetch(`/api/job-postings/${id}`, { method: "DELETE" });
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-slate-800 dark:text-slate-100">Job Postings</h2>
        <button
          onClick={() => setShowForm(!showForm)}
          className="text-sm text-indigo-600 hover:text-indigo-700 font-medium"
        >
          {showForm ? "Cancel" : "+ New posting"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={createJob} className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
          <input
            placeholder="Job title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm"
          />
          <textarea
            placeholder="Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
            rows={3}
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm"
          />
          <textarea
            placeholder="Requirements (optional)"
            value={requirements}
            onChange={(e) => setRequirements(e.target.value)}
            rows={2}
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm"
          />
          <select
            value={departmentId}
            onChange={(e) => setDepartmentId(e.target.value)}
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm"
          >
            <option value="">No department</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>
          <button
            type="submit"
            disabled={isPending}
            className="rounded-lg bg-indigo-600 text-white text-sm px-4 py-2 disabled:opacity-50"
          >
            Create posting
          </button>
        </form>
      )}

      <div className="space-y-2">
        {postings.map((p) => (
          <div
            key={p.id}
            className="flex items-center justify-between rounded-lg border border-slate-200 dark:border-slate-800 px-4 py-3"
          >
            <div>
              <p className="font-medium text-slate-900 dark:text-white text-sm">{p.title}</p>
              <p className="text-xs text-slate-500">
                {p.department?.name ?? "—"} · {p._count.candidates} candidates · {p.status}
              </p>
            </div>
            {p.status === "OPEN" && (
              <button
                onClick={() => closeJob(p.id)}
                disabled={isPending}
                className="text-xs text-red-600 hover:text-red-700 disabled:opacity-50"
              >
                Close
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
