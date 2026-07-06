import { prisma } from "@/lib/db";
import { calculatePayroll } from "@/lib/payroll/calculatePayroll";
import { generatePayslipPdf } from "@/lib/payroll/generatePayslipPdf";

export async function generatePayrollForEmployee(input: {
  employeeId: string;
  monthYear: string;
  bonus?: number;
  generatedBy: string;
}) {
  const { employeeId, monthYear, bonus = 0, generatedBy } = input;

  const employee = await prisma.employee.findUnique({
    where: { id: employeeId },
    include: {
      user: { select: { email: true } },
      department: { select: { name: true } },
    },
  });

  if (!employee) throw new Error("Employee not found");
  if (!employee.salaryBase || employee.salaryBase <= 0) {
    throw new Error("Employee has no base salary configured");
  }

  const [year, month] = monthYear.split("-").map(Number);
  const monthStart = new Date(Date.UTC(year, month - 1, 1));
  const monthEnd = new Date(Date.UTC(year, month, 0, 23, 59, 59, 999));

  const [leaveRequests, attendance] = await Promise.all([
    prisma.leaveRequest.findMany({
      where: {
        employeeId,
        status: "APPROVED",
        startDate: { lte: monthEnd },
        endDate: { gte: monthStart },
      },
      include: { leaveType: { select: { name: true } } },
    }),
    prisma.attendance.findMany({
      where: {
        employeeId,
        date: { gte: monthStart, lte: monthEnd },
      },
    }),
  ]);

  const calc = calculatePayroll({
    monthYear,
    baseSalary: employee.salaryBase,
    bonus,
    leaveRequests,
    attendance,
  });

  const payroll = await prisma.payroll.upsert({
    where: {
      employeeId_monthYear: { employeeId, monthYear },
    },
    create: {
      employeeId,
      monthYear,
      baseSalary: calc.baseSalary,
      deductions: calc.deductions,
      bonuses: calc.bonuses,
      netSalary: calc.netSalary,
      unpaidLeaveDays: calc.unpaidLeaveDays,
      absentDays: calc.absentDays,
      generatedBy,
    },
    update: {
      baseSalary: calc.baseSalary,
      deductions: calc.deductions,
      bonuses: calc.bonuses,
      netSalary: calc.netSalary,
      unpaidLeaveDays: calc.unpaidLeaveDays,
      absentDays: calc.absentDays,
      generatedBy,
    },
  });

  const filePath = await generatePayslipPdf(payroll.id, {
    employeeName: `${employee.firstName} ${employee.lastName}`,
    employeeEmail: employee.user.email,
    jobTitle: employee.jobTitle,
    department: employee.department?.name ?? null,
    monthYear,
    baseSalary: calc.baseSalary,
    deductions: calc.deductions,
    bonuses: calc.bonuses,
    netSalary: calc.netSalary,
    unpaidLeaveDays: calc.unpaidLeaveDays,
    absentDays: calc.absentDays,
  });

  const payslipUrl = `/api/payroll/${payroll.id}/payslip`;

  return prisma.payroll.update({
    where: { id: payroll.id },
    data: { payslipUrl },
    include: {
      employee: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          department: { select: { id: true, name: true } },
        },
      },
    },
  });
}
