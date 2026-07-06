import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

// GET /api/public/jobs — open job listings (no auth)
export async function GET() {
  const jobs = await prisma.jobPosting.findMany({
    where: { status: "OPEN" },
    select: {
      id: true,
      title: true,
      description: true,
      requirements: true,
      createdAt: true,
      department: { select: { name: true } },
      _count: { select: { candidates: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(jobs);
}
