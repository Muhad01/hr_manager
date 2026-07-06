import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { scopeQueryToUser } from "@/lib/rbac";
import { PerformanceReviewPanel } from "@/components/reviews/performance-review-panel";

export default async function ManagerReviewsPage() {
  const session = await auth();
  if (!session?.user || session.user.role !== "DEPT_MANAGER") redirect("/login");

  const employeeWhere = await scopeQueryToUser("DEPT_MANAGER", session.user.id);

  const reviews = await prisma.performanceReview.findMany({
    where: { employee: employeeWhere as Record<string, unknown> },
    include: {
      cycle: { select: { label: true, status: true } },
      employee: {
        select: { id: true, firstName: true, lastName: true, jobTitle: true },
      },
    },
    orderBy: [{ cycle: { startDate: "desc" } }, { employee: { lastName: "asc" } }],
  });

  return (
    <div className="p-8 max-w-4xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Team Reviews</h1>
        <p className="text-slate-500 mt-1">Submit manager reviews for your direct reports.</p>
      </div>

      <PerformanceReviewPanel reviews={reviews} mode="manager" />
    </div>
  );
}
