import { NextResponse } from "next/server";
import { requireRole } from "@/lib/rbac";
import { getHRAnalytics } from "@/lib/reports/analytics";
import { summarizeHRTrends } from "@/lib/ai/hrTrendsSummarizer";

// GET /api/reports/analytics?ai=true
export async function GET(req: Request) {
  const { error } = await requireRole(["ADMIN", "HR_MANAGER"]);
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const includeAi = searchParams.get("ai") === "true";

  const analytics = await getHRAnalytics();

  if (includeAi) {
    const aiSummary = await summarizeHRTrends(analytics);
    return NextResponse.json({ ...analytics, aiSummary: aiSummary.summary });
  }

  return NextResponse.json(analytics);
}
