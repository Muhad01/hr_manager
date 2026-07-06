import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/rbac";
import { generatePayrollForEmployee } from "@/lib/payroll/generatePayrollForEmployee";
import { serializePayrollForRole } from "@/lib/serialize";
import { logAudit } from "@/lib/audit";
import { notifyPayslipReady } from "@/lib/notification-events";

// POST /api/payroll/generate — Admin/HR only
export async function POST(req: NextRequest) {
  const { error, session } = await requireRole(["ADMIN", "HR_MANAGER"]);
  if (error) return error;

  const body = await req.json();
  const { monthYear, employeeIds, departmentId, bonus = 0 } = body;

  if (!monthYear || !/^\d{4}-\d{2}$/.test(monthYear)) {
    return NextResponse.json(
      { error: "monthYear is required in YYYY-MM format" },
      { status: 400 }
    );
  }

  let targetIds: string[] = employeeIds ?? [];

  if (targetIds.length === 0) {
    const employees = await prisma.employee.findMany({
      where: {
        status: "ACTIVE",
        salaryBase: { gt: 0 },
        ...(departmentId && { departmentId }),
      },
      select: { id: true },
    });
    targetIds = employees.map((e) => e.id);
  }

  if (targetIds.length === 0) {
    return NextResponse.json(
      { error: "No eligible employees found for payroll generation" },
      { status: 400 }
    );
  }

  const results: unknown[] = [];
  const errors: { employeeId: string; error: string }[] = [];

  for (const employeeId of targetIds) {
    try {
      const payroll = await generatePayrollForEmployee({
        employeeId,
        monthYear,
        bonus: Number(bonus) || 0,
        generatedBy: session.user.id,
      });
      results.push(serializePayrollForRole(session.user.role, payroll));

      const emp = await prisma.employee.findUnique({
        where: { id: employeeId },
        select: { userId: true },
      });
      if (emp) {
        void notifyPayslipReady(emp.userId, monthYear);
      }

      void logAudit({
        userId: session.user.id,
        action: "PAYROLL_GENERATED",
        entity: "payroll",
        entityId: payroll.id,
        metadata: { employeeId, monthYear },
      });
    } catch (err) {
      errors.push({
        employeeId,
        error: err instanceof Error ? err.message : "Unknown error",
      });
    }
  }

  return NextResponse.json({
    generated: results.length,
    payrolls: results,
    errors,
  });
}
