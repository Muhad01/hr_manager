import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { requireRole } from "@/lib/rbac";
import { prisma } from "@/lib/db";
import { screenCandidate } from "@/lib/ai/screenCandidate";

export const runtime = "nodejs";

// POST /api/ai/resume-screen — re-run AI screening for a candidate
export async function POST(req: NextRequest) {
  const { error } = await requireRole(["ADMIN", "HR_MANAGER"]);
  if (error) return error;

  const body = await req.json();
  const { candidateId } = body as { candidateId?: string };

  if (!candidateId) {
    return NextResponse.json({ error: "candidateId is required" }, { status: 400 });
  }

  const candidate = await prisma.candidate.findUnique({ where: { id: candidateId } });
  if (!candidate) {
    return NextResponse.json({ error: "Candidate not found" }, { status: 404 });
  }

  if (!candidate.resumeText) {
    return NextResponse.json(
      { error: "No resume text available for screening" },
      { status: 422 }
    );
  }

  const success = await screenCandidate(candidateId);

  const updated = await prisma.candidate.findUnique({
    where: { id: candidateId },
    include: { jobPosting: { select: { id: true, title: true } } },
  });

  return NextResponse.json({ success, candidate: updated });
}
