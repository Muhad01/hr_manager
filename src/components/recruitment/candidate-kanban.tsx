"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { Candidate, JobPosting } from "@/generated/prisma/client";

type CandidateRow = Candidate & {
  jobPosting: Pick<JobPosting, "id" | "title">;
};

const STAGES = ["APPLIED", "INTERVIEW", "OFFER", "HIRED", "REJECTED"] as const;

const stageLabels: Record<string, string> = {
  APPLIED: "Applied",
  INTERVIEW: "Interview",
  OFFER: "Offer",
  HIRED: "Hired",
  REJECTED: "Rejected",
};

const stageColors: Record<string, string> = {
  APPLIED: "border-blue-500/30 bg-blue-950/20",
  INTERVIEW: "border-amber-500/30 bg-amber-950/20",
  OFFER: "border-purple-500/30 bg-purple-950/20",
  HIRED: "border-emerald-500/30 bg-emerald-950/20",
  REJECTED: "border-red-500/30 bg-red-950/20",
};

interface CandidateKanbanProps {
  candidates: CandidateRow[];
}

export function CandidateKanban({ candidates }: CandidateKanbanProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [scheduling, setScheduling] = useState<string | null>(null);
  const [interviewAt, setInterviewAt] = useState("");

  function moveCandidate(id: string, status: string) {
    startTransition(async () => {
      await fetch(`/api/candidates/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      router.refresh();
    });
  }

  function scheduleInterview(id: string) {
    if (!interviewAt) return;
    startTransition(async () => {
      await fetch(`/api/candidates/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ interviewAt, status: "INTERVIEW" }),
      });
      setScheduling(null);
      setInterviewAt("");
      router.refresh();
    });
  }

  const byStage = STAGES.reduce(
    (acc, stage) => {
      acc[stage] = candidates.filter((c) => c.status === stage);
      return acc;
    },
    {} as Record<string, CandidateRow[]>
  );

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
      {STAGES.map((stage) => (
        <div
          key={stage}
          className={`rounded-xl border p-3 min-h-[200px] ${stageColors[stage]}`}
        >
          <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">
            {stageLabels[stage]} ({byStage[stage].length})
          </h3>
          <div className="space-y-2">
            {byStage[stage].map((c) => (
              <div
                key={c.id}
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 text-sm"
              >
                <p className="font-medium text-slate-900 dark:text-white truncate">{c.name}</p>
                <p className="text-xs text-slate-500 truncate">{c.jobPosting.title}</p>
                {c.aiMatchScore != null && (
                  <p className="text-xs text-indigo-500 mt-1">Score: {Math.round(c.aiMatchScore)}</p>
                )}
                {c.interviewAt && (
                  <p className="text-xs text-amber-600 mt-1">
                    📅 {new Date(c.interviewAt).toLocaleString([], { dateStyle: "short", timeStyle: "short" })}
                  </p>
                )}
                <div className="flex flex-wrap gap-1 mt-2">
                  {STAGES.filter((s) => s !== stage).map((s) => (
                    <button
                      key={s}
                      onClick={() => moveCandidate(c.id, s)}
                      disabled={isPending}
                      className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-indigo-100 dark:hover:bg-indigo-900/30 disabled:opacity-50"
                    >
                      → {stageLabels[s]}
                    </button>
                  ))}
                  {stage !== "INTERVIEW" && (
                    <button
                      onClick={() => setScheduling(scheduling === c.id ? null : c.id)}
                      className="text-[10px] px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400"
                    >
                      Schedule
                    </button>
                  )}
                </div>
                {scheduling === c.id && (
                  <div className="mt-2 space-y-1">
                    <input
                      type="datetime-local"
                      value={interviewAt}
                      onChange={(e) => setInterviewAt(e.target.value)}
                      className="w-full text-xs rounded border border-slate-200 dark:border-slate-700 px-2 py-1"
                    />
                    <button
                      onClick={() => scheduleInterview(c.id)}
                      disabled={isPending || !interviewAt}
                      className="text-xs text-indigo-600 disabled:opacity-50"
                    >
                      Confirm interview
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
