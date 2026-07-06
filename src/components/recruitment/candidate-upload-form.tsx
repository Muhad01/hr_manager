"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

interface JobPosting {
  id: string;
  title: string;
}

interface CandidateUploadFormProps {
  jobPostings: JobPosting[];
  selectedJobId?: string;
}

export function CandidateUploadForm({
  jobPostings,
  selectedJobId,
}: CandidateUploadFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [form, setForm] = useState({
    jobPostingId: selectedJobId ?? jobPostings[0]?.id ?? "",
    name: "",
    email: "",
  });

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const formEl = e.currentTarget;
    const fileInput = formEl.elements.namedItem("file") as HTMLInputElement;
    const file = fileInput?.files?.[0];

    if (!file) {
      setError("Please select a PDF resume");
      return;
    }

    const data = new FormData();
    data.append("file", file);
    data.append("jobPostingId", form.jobPostingId);
    data.append("name", form.name);
    data.append("email", form.email);

    startTransition(async () => {
      const res = await fetch("/api/candidates", { method: "POST", body: data });
      const json = await res.json();

      if (!res.ok) {
        setError(json.error ?? "Upload failed");
        return;
      }

      const score = json.aiMatchScore;
      setSuccess(
        score != null
          ? `Candidate saved — AI match score: ${Math.round(score)}%`
          : "Candidate saved — AI screening unavailable (score pending manual review)"
      );
      formEl.reset();
      setForm((f) => ({ ...f, name: "", email: "" }));
      router.refresh();
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
    >
      <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
        Upload Resume
      </h2>

      <div>
        <label className="block text-xs font-medium text-slate-500 mb-1">Job Posting</label>
        <select
          required
          value={form.jobPostingId}
          onChange={(e) => setForm((f) => ({ ...f, jobPostingId: e.target.value }))}
          className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          {jobPostings.map((jp) => (
            <option key={jp.id} value={jp.id}>
              {jp.title}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">Candidate Name</label>
          <input
            required
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">Email</label>
          <input
            type="email"
            required
            value={form.email}
            onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-500 mb-1">Resume (PDF)</label>
        <input
          name="file"
          type="file"
          accept=".pdf,application/pdf"
          required
          className="w-full text-sm text-slate-600 dark:text-slate-300 file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-50 dark:file:bg-indigo-900/30 file:text-indigo-700 dark:file:text-indigo-400 file:px-3 file:py-1.5 file:text-xs file:font-medium"
        />
      </div>

      {error && <p className="text-sm text-red-500">{error}</p>}
      {success && <p className="text-sm text-emerald-600 dark:text-emerald-400">{success}</p>}

      <button
        type="submit"
        disabled={isPending || jobPostings.length === 0}
        className="w-full rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-800 text-white font-medium py-2 text-sm transition-colors"
      >
        {isPending ? "Uploading & screening…" : "Upload & Screen with AI"}
      </button>
    </form>
  );
}
