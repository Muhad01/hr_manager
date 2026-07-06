import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/rbac";

// GET /api/job-postings?status=OPEN
export async function GET(req: NextRequest) {
  const { error } = await requireRole(["ADMIN", "HR_MANAGER"]);
  if (error) return error;

  const status = req.nextUrl.searchParams.get("status");

  const postings = await prisma.jobPosting.findMany({
    where: status ? { status: status as "OPEN" | "CLOSED" } : undefined,
    include: {
      department: { select: { name: true } },
      _count: { select: { candidates: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(postings);
}

// POST /api/job-postings
export async function POST(req: NextRequest) {
  const { error } = await requireRole(["ADMIN", "HR_MANAGER"]);
  if (error) return error;

  const body = await req.json();
  const { title, description, requirements, departmentId } = body;

  if (!title || !description) {
    return NextResponse.json(
      { error: "title and description are required" },
      { status: 400 }
    );
  }

  const posting = await prisma.jobPosting.create({
    data: { title, description, requirements, departmentId },
    include: { department: { select: { name: true } } },
  });

  return NextResponse.json(posting, { status: 201 });
}
