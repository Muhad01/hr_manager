import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/rbac";
import { notifyReviewDue } from "@/lib/notification-events";

// GET /api/review-cycles
export async function GET() {
  const { error } = await requireRole([
    "ADMIN",
    "HR_MANAGER",
    "DEPT_MANAGER",
    "EMPLOYEE",
  ]);
  if (error) return error;

  const cycles = await prisma.reviewCycle.findMany({
    include: {
      _count: { select: { reviews: true } },
    },
    orderBy: { startDate: "desc" },
  });

  return NextResponse.json(cycles);
}

// POST /api/review-cycles — HR creates a cycle and opens reviews for active employees
export async function POST(req: NextRequest) {
  const { error } = await requireRole(["ADMIN", "HR_MANAGER"]);
  if (error) return error;

  const body = await req.json();
  const { label, startDate, endDate } = body;

  if (!label || !startDate || !endDate) {
    return NextResponse.json(
      { error: "label, startDate, and endDate are required" },
      { status: 400 }
    );
  }

  const cycle = await prisma.$transaction(async (tx) => {
    const created = await tx.reviewCycle.create({
      data: {
        label,
        startDate: new Date(startDate),
        endDate: new Date(endDate),
        status: "OPEN",
      },
    });

    const employees = await tx.employee.findMany({
      where: { status: "ACTIVE" },
      select: { id: true, userId: true },
    });

    if (employees.length > 0) {
      await tx.performanceReview.createMany({
        data: employees.map((e) => ({
          cycleId: created.id,
          employeeId: e.id,
          status: "DRAFT",
        })),
      });
    }

    return { created, employees };
  });

  for (const emp of cycle.employees) {
    void notifyReviewDue(emp.userId, label);
  }

  return NextResponse.json(cycle.created, { status: 201 });
}
