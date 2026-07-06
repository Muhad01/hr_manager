"use client";

import { useState, useTransition } from "react";
import Link from "next/link";

interface JobApplyFormProps {
  jobId: string;
  jobTitle: string;
}

export function JobApplyForm({ jobId, jobTitle }: JobApplyFormProps) {
  const [isPending, startTransition] = useTransition();
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    const form = e.currentTarget;
    const formData = new FormData(form);

    startTransition(async () => {
      const res = await fetch(`/api/public/jobs/${jobId}/apply`, {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Application failed");
        return;
      }

      setSuccess(true);
      form.reset();
    });
  }

  if (success) {
    return (
      <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/30 p-6 text-center">
        <p className="text-emerald-400 font-medium">Application submitted!</p>
        <p className="text-sm text-slate-400 mt-2">
          Thank you for applying to {jobTitle}. Our HR team will review your resume.
        </p>
        <Link href="/careers" className="inline-block mt-4 text-sm text-indigo-400 hover:underline">
          ← Back to all jobs
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-xl border border-slate-800 bg-slate-900/50 p-6 space-y-4">
      <h2 className="text-lg font-semibold text-white">Apply for this role</h2>

      <label className="block">
        <span className="text-xs font-medium text-slate-500 uppercase">Full name</span>
        <input
          name="name"
          required
          className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
        />
      </label>

      <label className="block">
        <span className="text-xs font-medium text-slate-500 uppercase">Email</span>
        <input
          name="email"
          type="email"
          required
          className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
        />
      </label>

      <label className="block">
        <span className="text-xs font-medium text-slate-500 uppercase">Resume (PDF)</span>
        <input
          name="file"
          type="file"
          accept="application/pdf"
          required
          className="mt-1 w-full text-sm text-slate-400 file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-600 file:px-3 file:py-1.5 file:text-white file:text-sm"
        />
      </label>

      {error && <p className="text-sm text-red-400">{error}</p>}

      <button
        type="submit"
        disabled={isPending}
        className="w-full rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-medium py-2.5 text-sm transition-colors"
      >
        {isPending ? "Submitting…" : "Submit application"}
      </button>
    </form>
  );
}
