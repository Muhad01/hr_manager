import Link from "next/link";
import { prisma } from "@/lib/db";

export default async function CareersPage() {
  const jobs = await prisma.jobPosting.findMany({
    where: { status: "OPEN" },
    include: {
      department: { select: { name: true } },
      _count: { select: { candidates: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="max-w-5xl mx-auto px-6 py-12">
      <div className="mb-10">
        <h1 className="text-3xl font-bold text-white mb-2">Open Positions</h1>
        <p className="text-slate-400">
          Join our team — no account needed to apply. Upload your resume and we will get back to you.
        </p>
      </div>

      {jobs.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-700 p-12 text-center text-slate-500">
          No open positions at the moment. Check back soon.
        </div>
      ) : (
        <div className="space-y-4">
          {jobs.map((job) => (
            <Link
              key={job.id}
              href={`/careers/${job.id}`}
              className="block rounded-xl border border-slate-800 bg-slate-900/50 p-6 hover:border-indigo-500/50 hover:bg-slate-900 transition-colors"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-lg font-semibold text-white">{job.title}</h2>
                  {job.department && (
                    <p className="text-sm text-indigo-400 mt-1">{job.department.name}</p>
                  )}
                  <p className="text-sm text-slate-400 mt-2 line-clamp-2">{job.description}</p>
                </div>
                <span className="shrink-0 text-xs text-slate-500">
                  {job._count.candidates} applicant{job._count.candidates !== 1 ? "s" : ""}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
