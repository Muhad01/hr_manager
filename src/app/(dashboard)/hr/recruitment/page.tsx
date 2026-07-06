import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { CandidateUploadForm } from "@/components/recruitment/candidate-upload-form";
import { CandidateTable } from "@/components/recruitment/candidate-table";
import { CandidateKanban } from "@/components/recruitment/candidate-kanban";
import { JobPostingManager } from "@/components/recruitment/job-posting-manager";

export default async function HRRecruitmentPage({
  searchParams,
}: {
  searchParams: Promise<{ jobId?: string; view?: string }>;
}) {
  const session = await auth();
  if (!session?.user || !["HR_MANAGER", "ADMIN"].includes(session.user.role)) redirect("/login");

  const params = await searchParams;
  const view = params.view ?? "kanban";

  const [departments, allPostings, openPostings, candidates] = await Promise.all([
    prisma.department.findMany({ orderBy: { name: "asc" } }),
    prisma.jobPosting.findMany({
      include: {
        department: { select: { name: true } },
        _count: { select: { candidates: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.jobPosting.findMany({
      where: { status: "OPEN" },
      orderBy: { createdAt: "desc" },
    }),
    prisma.candidate.findMany({
      where: params.jobId ? { jobPostingId: params.jobId } : undefined,
      include: { jobPosting: { select: { id: true, title: true } } },
      orderBy: [{ aiMatchScore: "desc" }, { createdAt: "desc" }],
    }),
  ]);

  const aiEnabled = !!process.env.ANTHROPIC_API_KEY;

  return (
    <div className="p-8 max-w-7xl">
      <div className="mb-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Recruitment</h1>
            <p className="text-slate-500 mt-1">
              Manage job postings, track candidates, and screen resumes with AI.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <a
              href="/careers"
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-indigo-600 hover:underline"
            >
              Public careers page ↗
            </a>
            <span
              className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium border ${
                aiEnabled
                  ? "bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400"
                  : "bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-400"
              }`}
            >
              {aiEnabled ? "Claude AI active" : "Keyword fallback"}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-10">
        <div className="lg:col-span-1">
          <JobPostingManager departments={departments} postings={allPostings} />
        </div>
        <div className="lg:col-span-2">
          <CandidateUploadForm jobPostings={openPostings} selectedJobId={params.jobId} />
        </div>
      </div>

      <div className="mb-4 flex items-center gap-4">
        <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100">
          Pipeline ({candidates.length})
        </h2>
        <div className="flex gap-2 text-xs">
          <a
            href="?view=kanban"
            className={`px-2 py-1 rounded ${view === "kanban" ? "bg-indigo-600 text-white" : "bg-slate-100 dark:bg-slate-800 text-slate-600"}`}
          >
            Kanban
          </a>
          <a
            href="?view=table"
            className={`px-2 py-1 rounded ${view === "table" ? "bg-indigo-600 text-white" : "bg-slate-100 dark:bg-slate-800 text-slate-600"}`}
          >
            Table
          </a>
        </div>
      </div>

      {view === "kanban" ? (
        <CandidateKanban candidates={candidates} />
      ) : (
        <CandidateTable candidates={candidates} />
      )}
    </div>
  );
}
