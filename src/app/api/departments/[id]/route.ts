import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/rbac";

// GET /api/departments/[id]
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { error } = await requireRole([
    "ADMIN",
    "HR_MANAGER",
    "DEPT_MANAGER",
    "EMPLOYEE",
  ]);
  if (error) return error;

  const { id } = await params;

  const department = await prisma.department.findUnique({
    where: { id },
    include: {
      manager: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          jobTitle: true,
          user: { select: { email: true } },
        },
      },
      employees: {
        where: { status: "ACTIVE" },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          jobTitle: true,
          status: true,
        },
        orderBy: { firstName: "asc" },
      },
    },
  });

  if (!department) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json(department);
}

// PATCH /api/departments/[id] — Admin only
// Supports updating name and/or assigning a manager (the nullable two-step pattern)
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { error } = await requireRole(["ADMIN"]);
  if (error) return error;

  const { id } = await params;
  const body = await req.json();
  const { name, managerId } = body;

  const department = await prisma.department.update({
    where: { id },
    data: {
      ...(name !== undefined && { name }),
      // managerId can be set to null to unassign, or a string to assign
      ...(managerId !== undefined && { managerId }),
    },
    include: {
      manager: {
        select: { id: true, firstName: true, lastName: true },
      },
      _count: { select: { employees: true } },
    },
  });

  return NextResponse.json(department);
}
