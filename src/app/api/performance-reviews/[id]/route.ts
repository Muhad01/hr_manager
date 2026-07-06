import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/rbac";
import { canAccessPerformanceReview } from "@/lib/performance-review-access";

// GET /api/performance-reviews/[id]
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { error, session } = await requireRole([
    "ADMIN",
    "HR_MANAGER",
    "DEPT_MANAGER",
    "EMPLOYEE",
  ]);
  if (error) return error;

  const { id } = await params;

  const review = await prisma.performanceReview.findUnique({
    where: { id },
    include: {
      cycle: true,
      employee: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          jobTitle: true,
          department: { select: { name: true } },
        },
      },
    },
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

  return NextResponse.json(review);
}

// PATCH /api/performance-reviews/[id]
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { error, session } = await requireRole([
    "ADMIN",
    "HR_MANAGER",
    "DEPT_MANAGER",
    "EMPLOYEE",
  ]);
  if (error) return error;

  const { id } = await params;
  const body = await req.json();

  const review = await prisma.performanceReview.findUnique({
    where: { id },
    include: { cycle: { select: { status: true } } },
  });

  if (!review) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (review.cycle.status === "CLOSED") {
    return NextResponse.json({ error: "Review cycle is closed" }, { status: 400 });
  }

  const allowed = await canAccessPerformanceReview(
    session.user.role,
    session.user.id,
    review.employeeId
  );
  if (!allowed) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const role = session.user.role;
  const data: Record<string, unknown> = {};

  // Employee self-review
  if (body.selfReview !== undefined) {
    if (role !== "EMPLOYEE" && role !== "ADMIN" && role !== "HR_MANAGER") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    if (role === "EMPLOYEE") {
      const own = await prisma.employee.findUnique({
        where: { userId: session.user.id },
        select: { id: true },
      });
      if (own?.id !== review.employeeId) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    }
    data.selfReview = body.selfReview;
    data.status = "SELF_SUBMITTED";
  }

  // Manager review
  if (body.managerReview !== undefined) {
    if (role !== "DEPT_MANAGER" && role !== "ADMIN" && role !== "HR_MANAGER") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    if (role === "DEPT_MANAGER") {
      const mgrAllowed = await canAccessPerformanceReview(role, session.user.id, review.employeeId);
      if (!mgrAllowed) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    }
    data.managerReview = body.managerReview;
    data.reviewedBy = session.user.id;
    data.status = "MANAGER_SUBMITTED";
  }

  // HR edits AI draft or finalizes
  if (body.aiSummaryDraft !== undefined) {
    if (role !== "ADMIN" && role !== "HR_MANAGER" && role !== "DEPT_MANAGER") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    data.aiSummaryDraft = body.aiSummaryDraft;
  }

  if (body.finalSummary !== undefined || body.rating !== undefined) {
    if (role !== "ADMIN" && role !== "HR_MANAGER" && role !== "DEPT_MANAGER") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    if (body.finalSummary !== undefined) data.finalSummary = body.finalSummary;
    if (body.rating !== undefined) {
      const rating = Number(body.rating);
      if (rating < 1 || rating > 5) {
        return NextResponse.json({ error: "rating must be 1–5" }, { status: 400 });
      }
      data.rating = rating;
    }
    if (body.finalSummary !== undefined && body.rating !== undefined) {
      data.status = "FINALIZED";
    }
  }

  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: "No valid fields to update" }, { status: 400 });
  }

  const updated = await prisma.performanceReview.update({
    where: { id },
    data,
    include: {
      cycle: { select: { id: true, label: true, status: true } },
      employee: {
        select: { id: true, firstName: true, lastName: true },
      },
    },
  });

  return NextResponse.json(updated);
}
