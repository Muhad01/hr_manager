import { NextResponse } from "next/server";
import { requireRole } from "@/lib/rbac";
import { prisma } from "@/lib/db";

// GET /api/audit-logs?entity=employee&limit=50
export async function GET(req: Request) {
  const { error } = await requireRole(["ADMIN", "HR_MANAGER"]);
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const entity = searchParams.get("entity");
  const limit = Math.min(Number(searchParams.get("limit") ?? 50), 100);

  const logs = await prisma.auditLog.findMany({
    where: entity ? { entity } : undefined,
    orderBy: { createdAt: "desc" },
    take: limit,
  });

  return NextResponse.json(logs);
}
