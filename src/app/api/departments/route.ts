import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/rbac";

// GET /api/departments — all roles can list departments
export async function GET() {
  const { error } = await requireRole([
    "ADMIN",
    "HR_MANAGER",
    "DEPT_MANAGER",
    "EMPLOYEE",
  ]);
  if (error) return error;

  const departments = await prisma.department.findMany({
    include: {
      manager: {
        select: { id: true, firstName: true, lastName: true, jobTitle: true },
      },
      _count: { select: { employees: true } },
    },
    orderBy: { name: "asc" },
  });

  return NextResponse.json(departments);
}

// POST /api/departments — Admin only
// Two-step pattern: create without manager → assign manager via PATCH
export async function POST(req: NextRequest) {
  const { error } = await requireRole(["ADMIN"]);
  if (error) return error;

  const body = await req.json();
  const { name } = body;

  if (!name) {
    return NextResponse.json({ error: "name is required" }, { status: 400 });
  }

  const department = await prisma.department.create({
    data: { name },
    include: {
      manager: {
        select: { id: true, firstName: true, lastName: true },
      },
      _count: { select: { employees: true } },
    },
  });

  return NextResponse.json(department, { status: 201 });
}
