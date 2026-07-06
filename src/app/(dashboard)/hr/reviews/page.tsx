import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { ReviewCycleForm, ReviewCycleList } from "@/components/reviews/review-cycle-form";
import { PerformanceReviewPanel } from "@/components/reviews/performance-review-panel";

export default async function HRReviewsPage() {
  const session = await auth();
  if (!session?.user || !["HR_MANAGER", "ADMIN"].includes(session.user.role)) redirect("/login");

  const [cycles, reviews] = await Promise.all([
    prisma.reviewCycle.findMany({ orderBy: { startDate: "desc" } }),
    prisma.performanceReview.findMany({
      include: {
        cycle: { select: { label: true, status: true } },
        employee: {
          select: { id: true, firstName: true, lastName: true, jobTitle: true },
        },
      },
      orderBy: [{ cycle: { startDate: "desc" } }, { updatedAt: "desc" }],
    }),
  ]);

  return (
    <div className="p-8 max-w-4xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Performance Reviews</h1>
        <p className="text-slate-500 mt-1">Create review cycles and finalize employee assessments.</p>
      </div>

      <div className="mb-8 space-y-6">
        <ReviewCycleForm />
        <div>
          <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-3">Cycles</h2>
          <ReviewCycleList cycles={cycles} />
        </div>
      </div>

      <div>
        <h2 className="text-base font-semibold text-slate-800 dark:text-slate-100 mb-4">
          All Reviews ({reviews.length})
        </h2>
        <PerformanceReviewPanel reviews={reviews} mode="hr" />
      </div>
    </div>
  );
}
