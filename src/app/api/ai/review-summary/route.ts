import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/rbac";
import { canAccessPerformanceReview } from "@/lib/performance-review-access";
import { summarizeReview } from "@/lib/ai/reviewSummarizer";

// POST /api/ai/review-summary — generate editable AI draft (not auto-published as final)
export async function POST(req: NextRequest) {
  const { error, session } = await requireRole([
    "ADMIN",
    "HR_MANAGER",
    "DEPT_MANAGER",
  ]);
  if (error) return error;

  const body = await req.json();
  const { reviewId } = body;

  if (!reviewId) {
    return NextResponse.json({ error: "reviewId is required" }, { status: 400 });
  }

  const review = await prisma.performanceReview.findUnique({
    where: { id: reviewId },
  });

  if (!review) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const allowed = await canAccessPerformanceReview(
    session.user.role,
    session.user.id,
    review.employeeId
  );
  if (!allowed) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (!review.selfReview?.trim() || !review.managerReview?.trim()) {
    return NextResponse.json(
      { error: "Both self-review and manager review must be submitted first" },
      { status: 400 }
    );
  }

  const result = await summarizeReview(review.selfReview, review.managerReview);
  if (!result) {
    return NextResponse.json(
      { error: "AI summarization failed — try again later" },
      { status: 502 }
    );
  }

  const updated = await prisma.performanceReview.update({
    where: { id: reviewId },
    data: { aiSummaryDraft: result.summary },
    include: {
      cycle: { select: { label: true } },
      employee: { select: { firstName: true, lastName: true } },
    },
  });

  return NextResponse.json({
    aiSummaryDraft: result.summary,
    review: updated,
  });
}
