import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { JobApplyForm } from "@/components/careers/job-apply-form";

export default async function CareerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const job = await prisma.jobPosting.findUnique({
    where: { id },
    include: { department: { select: { name: true } } },
  });

  if (!job || job.status !== "OPEN") notFound();

  return (
    <div className="max-w-5xl mx-auto px-6 py-12">
      <Link href="/careers" className="text-sm text-slate-500 hover:text-slate-300 mb-6 inline-block">
        ← All positions
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <div>
            <h1 className="text-3xl font-bold text-white">{job.title}</h1>
            {job.department && (
              <p className="text-indigo-400 mt-2">{job.department.name}</p>
            )}
          </div>

          <div>
            <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-2">Description</h2>
            <p className="text-slate-300 leading-relaxed whitespace-pre-wrap">{job.description}</p>
          </div>

          {job.requirements && (
            <div>
              <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-2">Requirements</h2>
              <p className="text-slate-300 leading-relaxed whitespace-pre-wrap">{job.requirements}</p>
            </div>
          )}
        </div>

        <div className="lg:col-span-1">
          <JobApplyForm jobId={job.id} jobTitle={job.title} />
        </div>
      </div>
    </div>
  );
}
