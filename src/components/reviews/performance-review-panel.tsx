"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

interface ReviewRow {
  id: string;
  status: string;
  selfReview: string | null;
  managerReview: string | null;
  aiSummaryDraft: string | null;
  finalSummary: string | null;
  rating: number | null;
  employee: { id: string; firstName: string; lastName: string; jobTitle?: string | null };
  cycle: { label: string; status: string };
}

const statusStyle: Record<string, string> = {
  DRAFT: "bg-slate-100 text-slate-600",
  SELF_SUBMITTED: "bg-blue-100 text-blue-700",
  MANAGER_SUBMITTED: "bg-amber-100 text-amber-700",
  FINALIZED: "bg-emerald-100 text-emerald-700",
};

interface PerformanceReviewPanelProps {
  reviews: ReviewRow[];
  mode: "employee" | "manager" | "hr";
}

export function PerformanceReviewPanel({ reviews, mode }: PerformanceReviewPanelProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [expanded, setExpanded] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  if (reviews.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 p-10 text-center text-slate-400 text-sm">
        No performance reviews found.
      </div>
    );
  }

  function setDraft(id: string, field: string, value: string) {
    setDrafts((d) => ({ ...d, [`${id}:${field}`]: value }));
  }

  function getDraft(id: string, field: string, fallback: string) {
    return drafts[`${id}:${field}`] ?? fallback;
  }

  async function patchReview(id: string, body: Record<string, unknown>) {
    startTransition(async () => {
      await fetch(`/api/performance-reviews/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      router.refresh();
    });
  }

  async function generateAiDraft(id: string) {
    startTransition(async () => {
      await fetch("/api/ai/review-summary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reviewId: id }),
      });
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      {reviews.map((r) => {
        const isOpen = r.cycle.status === "OPEN";
        const isExpanded = expanded === r.id;

        return (
          <div key={r.id} className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <button
              type="button"
              onClick={() => setExpanded(isExpanded ? null : r.id)}
              className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/30"
            >
              <div>
                <p className="font-medium text-slate-900 dark:text-white">
                  {mode !== "employee" && `${r.employee.firstName} ${r.employee.lastName} — `}
                  {r.cycle.label}
                </p>
                {r.rating && (
                  <p className="text-xs text-slate-500">Rating: {r.rating}/5</p>
                )}
              </div>
              <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${statusStyle[r.status] ?? ""}`}>
                {r.status.replace(/_/g, " ")}
              </span>
            </button>

            {isExpanded && (
              <div className="px-4 pb-4 space-y-4 border-t border-slate-100 dark:border-slate-800 pt-4">
                {mode === "employee" && isOpen && (
                  <div>
                    <label className="block text-xs font-medium text-slate-500 uppercase mb-1">Self Review</label>
                    <textarea
                      rows={4}
                      defaultValue={r.selfReview ?? ""}
                      onChange={(e) => setDraft(r.id, "selfReview", e.target.value)}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                      placeholder="Describe your achievements, challenges, and goals…"
                    />
                    <button
                      onClick={() => patchReview(r.id, { selfReview: getDraft(r.id, "selfReview", r.selfReview ?? "") })}
                      disabled={isPending}
                      className="mt-2 rounded-lg bg-indigo-600 text-white text-sm px-3 py-1.5 disabled:opacity-50"
                    >
                      Submit self-review
                    </button>
                  </div>
                )}

                {mode === "manager" && isOpen && (
                  <div>
                    {r.selfReview && (
                      <div className="mb-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50 text-sm text-slate-600">
                        <p className="text-xs font-medium text-slate-400 mb-1">Employee self-review</p>
                        {r.selfReview}
                      </div>
                    )}
                    <label className="block text-xs font-medium text-slate-500 uppercase mb-1">Manager Review</label>
                    <textarea
                      rows={4}
                      defaultValue={r.managerReview ?? ""}
                      onChange={(e) => setDraft(r.id, "managerReview", e.target.value)}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                      placeholder="Provide your assessment…"
                    />
                    <button
                      onClick={() => patchReview(r.id, { managerReview: getDraft(r.id, "managerReview", r.managerReview ?? "") })}
                      disabled={isPending}
                      className="mt-2 rounded-lg bg-indigo-600 text-white text-sm px-3 py-1.5 disabled:opacity-50"
                    >
                      Submit manager review
                    </button>
                  </div>
                )}

                {(mode === "hr" || mode === "manager") && r.selfReview && (
                  <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50 text-sm">
                    <p className="text-xs font-medium text-slate-400 mb-1">Self-review</p>
                    {r.selfReview}
                  </div>
                )}

                {(mode === "hr" || mode === "employee") && r.managerReview && (
                  <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50 text-sm">
                    <p className="text-xs font-medium text-slate-400 mb-1">Manager review</p>
                    {r.managerReview}
                  </div>
                )}

                {(mode === "hr" || mode === "manager") && isOpen && r.selfReview && r.managerReview && (
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <button
                        onClick={() => generateAiDraft(r.id)}
                        disabled={isPending}
                        className="text-xs rounded-lg border border-indigo-200 text-indigo-600 px-2 py-1 disabled:opacity-50"
                      >
                        Generate AI draft
                      </button>
                      <span className="text-xs text-slate-400">Draft only — edit before finalizing</span>
                    </div>
                    <label className="block text-xs font-medium text-slate-500 uppercase mb-1">Summary draft</label>
                    <textarea
                      rows={3}
                      defaultValue={r.aiSummaryDraft ?? r.finalSummary ?? ""}
                      onChange={(e) => setDraft(r.id, "finalSummary", e.target.value)}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                    />
                    <div className="flex items-center gap-3 mt-2">
                      <label className="text-xs text-slate-500">
                        Rating (1–5):
                        <input
                          type="number"
                          min={1}
                          max={5}
                          defaultValue={r.rating ?? 3}
                          onChange={(e) => setDraft(r.id, "rating", e.target.value)}
                          className="ml-2 w-16 rounded border border-slate-200 dark:border-slate-700 px-2 py-1 text-sm"
                        />
                      </label>
                      <button
                        onClick={() =>
                          patchReview(r.id, {
                            finalSummary: getDraft(r.id, "finalSummary", r.aiSummaryDraft ?? r.finalSummary ?? ""),
                            rating: Number(getDraft(r.id, "rating", String(r.rating ?? 3))),
                            aiSummaryDraft: getDraft(r.id, "finalSummary", r.aiSummaryDraft ?? ""),
                          })
                        }
                        disabled={isPending}
                        className="rounded-lg bg-emerald-600 text-white text-sm px-3 py-1.5 disabled:opacity-50"
                      >
                        Finalize
                      </button>
                    </div>
                  </div>
                )}

                {r.finalSummary && r.status === "FINALIZED" && (
                  <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-900/20 text-sm">
                    <p className="text-xs font-medium text-emerald-600 mb-1">Final summary · {r.rating}/5</p>
                    {r.finalSummary}
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
