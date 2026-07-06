"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

export function AnnouncementForm() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    startTransition(async () => {
      const res = await fetch("/api/announcements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, message }),
      });

      if (!res.ok) {
        const data = await res.json();
        setError(data.error ?? "Failed to post");
        return;
      }

      setTitle("");
      setMessage("");
      router.refresh();
    });
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
      <h2 className="text-base font-semibold text-slate-800 dark:text-slate-100">Post Announcement</h2>
      <input
        placeholder="Title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        required
        className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm"
      />
      <textarea
        placeholder="Message (visible on all dashboards)"
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        required
        rows={3}
        className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm"
      />
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button
        type="submit"
        disabled={isPending}
        className="rounded-lg bg-indigo-600 text-white text-sm px-4 py-2 disabled:opacity-50"
      >
        {isPending ? "Posting…" : "Post to all employees"}
      </button>
    </form>
  );
}
