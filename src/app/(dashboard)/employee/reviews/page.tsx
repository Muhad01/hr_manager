import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { PerformanceReviewPanel } from "@/components/reviews/performance-review-panel";

export default async function EmployeeReviewsPage() {
  const session = await auth();
  if (!session?.user || session.user.role !== "EMPLOYEE") redirect("/login");

  const employee = await prisma.employee.findUnique({
    where: { userId: session.user.id },
    select: { id: true },
  });

  if (!employee) redirect("/login");

  const reviews = await prisma.performanceReview.findMany({
    where: { employeeId: employee.id },
    include: {
      cycle: { select: { label: true, status: true } },
      employee: { select: { id: true, firstName: true, lastName: true } },
    },
    orderBy: [{ cycle: { startDate: "desc" } }],
  });

  return (
    <div className="p-8 max-w-3xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Performance Reviews</h1>
        <p className="text-slate-500 mt-1">Submit self-reviews and view finalized feedback.</p>
      </div>

      <PerformanceReviewPanel reviews={reviews} mode="employee" />
    </div>
  );
}
