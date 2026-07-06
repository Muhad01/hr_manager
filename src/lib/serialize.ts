import type { Role } from "@/generated/prisma/client";

/** Roles allowed to see salary/payroll financial fields in API responses. */
export function canViewSalary(role: Role): boolean {
  return role === "ADMIN" || role === "HR_MANAGER";
}

/** Strip salaryBase from employee objects for unauthorized roles. */
export function stripEmployeeSalary<T extends { salaryBase?: number | null }>(
  role: Role,
  employee: T
): Omit<T, "salaryBase"> | T {
  if (canViewSalary(role)) return employee;
  const { salaryBase: _, ...rest } = employee;
  return rest;
}

/** Strip payroll financial breakdown for employees — they only see net + month. */
export function serializePayrollForRole(
  role: Role,
  payroll: {
    id: string;
    employeeId: string;
    monthYear: string;
    baseSalary: number;
    deductions: number;
    bonuses: number;
    netSalary: number;
    unpaidLeaveDays: number;
    absentDays: number;
    payslipUrl: string | null;
    createdAt: Date;
    employee?: unknown;
  }
) {
  if (canViewSalary(role)) return payroll;

  return {
    id: payroll.id,
    employeeId: payroll.employeeId,
    monthYear: payroll.monthYear,
    netSalary: payroll.netSalary,
    payslipUrl: payroll.payslipUrl,
    createdAt: payroll.createdAt,
    employee: payroll.employee,
  };
}
