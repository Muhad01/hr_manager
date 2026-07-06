import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/rbac";
import { logAudit } from "@/lib/audit";

export const runtime = "nodejs";

// GET /api/payroll/[id]/payslip — download payslip PDF
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { error, session } = await requireRole([
    "ADMIN",
    "HR_MANAGER",
    "EMPLOYEE",
  ]);
  if (error) return error;

  const { id } = await params;

  const payroll = await prisma.payroll.findUnique({
    where: { id },
    include: { employee: { select: { userId: true } } },
  });

  if (!payroll) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (session.user.role === "EMPLOYEE") {
    const own = await prisma.employee.findUnique({
      where: { userId: session.user.id },
      select: { id: true },
    });
    if (own?.id !== payroll.employeeId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  }

  void logAudit({
    userId: session.user.id,
    action: "PAYSLIP_VIEWED",
    entity: "payroll",
    entityId: payroll.id,
    metadata: { monthYear: payroll.monthYear },
  });

  const filePath = path.join(process.cwd(), "uploads", "payslips", `${id}.pdf`);

  try {
    const buffer = await readFile(filePath);
    return new NextResponse(buffer, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="payslip-${payroll.monthYear}.pdf"`,
      },
    });
  } catch {
    return NextResponse.json({ error: "Payslip file not found" }, { status: 404 });
  }
}
