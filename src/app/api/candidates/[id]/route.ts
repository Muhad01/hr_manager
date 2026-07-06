import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/rbac";
import { notifyInterviewScheduled } from "@/lib/notification-events";

const VALID_STATUSES = ["APPLIED", "INTERVIEW", "OFFER", "HIRED", "REJECTED"] as const;

// PATCH /api/candidates/[id] — update stage, schedule interview
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { error } = await requireRole(["ADMIN", "HR_MANAGER"]);
  if (error) return error;

  const { id } = await params;
  const body = await req.json();
  const { status, interviewAt, notes } = body;

  const existing = await prisma.candidate.findUnique({
    where: { id },
    include: { jobPosting: { select: { title: true } } },
  });

  if (!existing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (status && !VALID_STATUSES.includes(status)) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }

  const parsedInterview = interviewAt ? new Date(interviewAt) : undefined;
  if (parsedInterview && isNaN(parsedInterview.getTime())) {
    return NextResponse.json({ error: "Invalid interviewAt date" }, { status: 400 });
  }

  const candidate = await prisma.candidate.update({
    where: { id },
    data: {
      ...(status !== undefined && { status }),
      ...(parsedInterview !== undefined && {
        interviewAt: parsedInterview,
        ...(status === undefined ? { status: "INTERVIEW" as const } : {}),
      }),
      ...(notes !== undefined && { notes }),
    },
    include: { jobPosting: { select: { id: true, title: true } } },
  });

  if (parsedInterview) {
    void notifyInterviewScheduled(
      candidate.email,
      candidate.name,
      candidate.jobPosting.title,
      parsedInterview
    );
  }

  return NextResponse.json(candidate);
}
