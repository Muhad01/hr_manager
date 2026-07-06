import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { PayrollTable } from "@/components/payroll/payroll-table";

export default async function EmployeePayslipsPage() {
  const session = await auth();
  if (!session?.user || session.user.role !== "EMPLOYEE") redirect("/login");

  const employee = await prisma.employee.findUnique({
    where: { userId: session.user.id },
    select: { id: true },
  });

  if (!employee) redirect("/login");

  const payrolls = await prisma.payroll.findMany({
    where: { employeeId: employee.id },
    orderBy: { monthYear: "desc" },
  });

  const safePayrolls = payrolls.map((p) => ({
    id: p.id,
    monthYear: p.monthYear,
    netSalary: p.netSalary,
    payslipUrl: p.payslipUrl,
  }));

  return (
    <div className="p-8 max-w-3xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">My Payslips</h1>
        <p className="text-slate-500 mt-1">View and download your monthly payslips.</p>
      </div>

      <PayrollTable payrolls={safePayrolls} />
    </div>
  );
}
