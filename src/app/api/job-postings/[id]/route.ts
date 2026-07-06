import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/rbac";

// GET /api/job-postings/[id]
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { error } = await requireRole(["ADMIN", "HR_MANAGER"]);
  if (error) return error;

  const { id } = await params;

  const posting = await prisma.jobPosting.findUnique({
    where: { id },
    include: {
      department: { select: { id: true, name: true } },
      _count: { select: { candidates: true } },
    },
  });

  if (!posting) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json(posting);
}

// PATCH /api/job-postings/[id]
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { error } = await requireRole(["ADMIN", "HR_MANAGER"]);
  if (error) return error;

  const { id } = await params;
  const body = await req.json();
  const { title, description, requirements, departmentId, status } = body;

  const posting = await prisma.jobPosting.update({
    where: { id },
    data: {
      ...(title !== undefined && { title }),
      ...(description !== undefined && { description }),
      ...(requirements !== undefined && { requirements }),
      ...(departmentId !== undefined && { departmentId }),
      ...(status !== undefined && { status }),
    },
    include: {
      department: { select: { name: true } },
      _count: { select: { candidates: true } },
    },
  });

  return NextResponse.json(posting);
}

// DELETE /api/job-postings/[id] — soft-close
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { error } = await requireRole(["ADMIN", "HR_MANAGER"]);
  if (error) return error;

  const { id } = await params;

  const posting = await prisma.jobPosting.update({
    where: { id },
    data: { status: "CLOSED" },
  });

  return NextResponse.json(posting);
}
