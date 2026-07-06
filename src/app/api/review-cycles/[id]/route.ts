import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/rbac";

// PATCH /api/review-cycles/[id] — close or reopen a cycle (HR only)
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { error } = await requireRole(["ADMIN", "HR_MANAGER"]);
  if (error) return error;

  const { id } = await params;
  const body = await req.json();
  const { status } = body;

  if (status !== "OPEN" && status !== "CLOSED") {
    return NextResponse.json({ error: "status must be OPEN or CLOSED" }, { status: 400 });
  }

  const cycle = await prisma.reviewCycle.update({
    where: { id },
    data: { status },
  });

  return NextResponse.json(cycle);
}
