import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/rbac";

// GET /api/leave-types — all authenticated roles
export async function GET() {
  const { error } = await requireRole(["ADMIN", "HR_MANAGER", "DEPT_MANAGER", "EMPLOYEE"]);
  if (error) return error;

  const types = await prisma.leaveType.findMany({ orderBy: { name: "asc" } });
  return NextResponse.json(types);
}
