import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { CandidateUploadForm } from "@/components/recruitment/candidate-upload-form";
import { CandidateTable } from "@/components/recruitment/candidate-table";

export default async function HRRecruitmentPage({
  searchParams,
}: {
  searchParams: Promise<{ jobId?: string }>;
}) {
  const session = await auth();
  if (!session?.user || session.user.role !== "HR_MANAGER") redirect("/login");

  const params = await searchParams;

  const [jobPostings, candidates] = await Promise.all([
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
    <div className="p-8 max-w-6xl">
      <div className="mb-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              AI Resume Screener
            </h1>
            <p className="text-slate-500 mt-1">
              Upload resumes to get instant match scores and screening summaries.
            </p>
          </div>
          <span
            className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium border ${
              aiEnabled
                ? "bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400"
                : "bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-400"
            }`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${aiEnabled ? "bg-emerald-500" : "bg-amber-500"}`} />
            {aiEnabled ? "Claude AI active" : "Keyword fallback (set ANTHROPIC_API_KEY for Claude)"}
          </span>
        </div>
      </div>

      {/* Job postings overview */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        {jobPostings.map((jp) => (
          <div
            key={jp.id}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4"
          >
            <p className="font-medium text-slate-900 dark:text-white text-sm">{jp.title}</p>
            <p className="text-xs text-slate-500 mt-1 line-clamp-2">{jp.description}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1">
          <CandidateUploadForm
            jobPostings={jobPostings}
            selectedJobId={params.jobId}
          />
        </div>
        <div className="lg:col-span-2">
          <CandidateTable candidates={candidates} />
        </div>
      </div>
    </div>
  );
}
