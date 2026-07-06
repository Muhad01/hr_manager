"use client";

import { Fragment, useState } from "react";
import type { Candidate, JobPosting } from "@/generated/prisma/client";

type CandidateRow = Candidate & {
  jobPosting: Pick<JobPosting, "id" | "title">;
};

function scoreColor(score: number | null): string {
  if (score == null) return "text-slate-400";
  if (score >= 75) return "text-emerald-600 dark:text-emerald-400";
  if (score >= 50) return "text-amber-600 dark:text-amber-400";
  return "text-red-600 dark:text-red-400";
}

function scoreBg(score: number | null): string {
  if (score == null) return "bg-slate-100 dark:bg-slate-800";
  if (score >= 75) return "bg-emerald-100 dark:bg-emerald-900/30";
  if (score >= 50) return "bg-amber-100 dark:bg-amber-900/30";
  return "bg-red-100 dark:bg-red-900/30";
}

interface CandidateTableProps {
  candidates: CandidateRow[];
}

export function CandidateTable({ candidates }: CandidateTableProps) {
  const [expanded, setExpanded] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<"score" | "date">("score");

  const sorted = [...candidates].sort((a, b) => {
    if (sortBy === "date") {
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    }
    const sa = a.aiMatchScore ?? -1;
    const sb = b.aiMatchScore ?? -1;
    return sb - sa;
  });

  if (candidates.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 p-10 text-center text-slate-400 text-sm">
        No candidates yet. Upload a resume to get started.
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100">
          Candidates ({candidates.length})
        </h2>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as "score" | "date")}
          className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <option value="score">Sort by Match Score</option>
          <option value="date">Sort by Date</option>
        </select>
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 dark:bg-slate-800/50">
            <tr>
              {["Score", "Name", "Email", "Role", "Experience", "Status", ""].map((h) => (
                <th
                  key={h || "actions"}
                  className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {sorted.map((c) => {
              const skills: string[] = c.aiSkills ? JSON.parse(c.aiSkills) : [];
              const isOpen = expanded === c.id;

              return (
                <Fragment key={c.id}>
                  <tr
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors cursor-pointer"
                    onClick={() => setExpanded(isOpen ? null : c.id)}
                  >
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center justify-center w-10 h-10 rounded-full text-sm font-bold ${scoreBg(c.aiMatchScore)} ${scoreColor(c.aiMatchScore)}`}
                      >
                        {c.aiMatchScore != null ? Math.round(c.aiMatchScore) : "—"}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">
                      {c.name}
                    </td>
                    <td className="px-4 py-3 text-slate-500">{c.email}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                      {c.jobPosting.title}
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                      {c.aiExperienceYears != null ? `${c.aiExperienceYears} yrs` : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        {c.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {c.resumeUrl && (
                        <a
                          href={c.resumeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="text-indigo-600 dark:text-indigo-400 hover:underline text-xs font-medium"
                        >
                          PDF
                        </a>
                      )}
                    </td>
                  </tr>
                  {isOpen && (
                    <tr className="bg-slate-50/50 dark:bg-slate-800/20">
                      <td colSpan={7} className="px-4 py-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                          <div>
                            <p className="text-xs font-medium text-slate-500 uppercase mb-1">
                              AI Summary
                            </p>
                            <p className="text-slate-700 dark:text-slate-300">
                              {c.aiSummary ?? "Not screened yet"}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs font-medium text-slate-500 uppercase mb-1">
                              Education
                            </p>
                            <p className="text-slate-700 dark:text-slate-300">
                              {c.aiEducation ?? "—"}
                            </p>
                            {skills.length > 0 && (
                              <>
                                <p className="text-xs font-medium text-slate-500 uppercase mt-3 mb-1">
                                  Skills
                                </p>
                                <div className="flex flex-wrap gap-1.5">
                                  {skills.map((s) => (
                                    <span
                                      key={s}
                                      className="rounded-full bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 px-2 py-0.5 text-xs"
                                    >
                                      {s}
                                    </span>
                                  ))}
                                </div>
                              </>
                            )}
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
