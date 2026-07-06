import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { PayrollGenerateForm } from "@/components/payroll/payroll-generate-form";
import { PayrollTable } from "@/components/payroll/payroll-table";

export default async function HRPayrollPage() {
  const session = await auth();
  if (!session?.user || !["HR_MANAGER", "ADMIN"].includes(session.user.role)) redirect("/login");

  const [payrolls, departments] = await Promise.all([
    prisma.payroll.findMany({
      include: {
        employee: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            department: { select: { name: true } },
          },
        },
      },
      orderBy: [{ monthYear: "desc" }, { createdAt: "desc" }],
    }),
    prisma.department.findMany({ orderBy: { name: "asc" } }),
  ]);

  const now = new Date();
  const defaultMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

  return (
    <div className="p-8 max-w-6xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Payroll</h1>
        <p className="text-slate-500 mt-1">
          Generate monthly payslips with attendance and unpaid-leave deductions.
        </p>
      </div>

      <div className="mb-8">
        <PayrollGenerateForm departments={departments} defaultMonth={defaultMonth} />
      </div>

      <div>
        <h2 className="text-base font-semibold text-slate-800 dark:text-slate-100 mb-4">
          All Payslips ({payrolls.length})
        </h2>
        <PayrollTable payrolls={payrolls} showDetails />
      </div>
    </div>
  );
}
