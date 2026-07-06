import { businessDays } from "@/lib/leave-utils";

export interface PayrollCalculation {
  baseSalary: number;
  deductions: number;
  bonuses: number;
  netSalary: number;
  unpaidLeaveDays: number;
  absentDays: number;
  workingDaysInMonth: number;
  dailyRate: number;
}

function parseMonthYear(monthYear: string): { year: number; month: number } {
  const [y, m] = monthYear.split("-").map(Number);
  if (!y || !m || m < 1 || m > 12) {
    throw new Error("monthYear must be in YYYY-MM format");
  }
  return { year: y, month: m };
}

function monthRange(monthYear: string): { start: Date; end: Date } {
  const { year, month } = parseMonthYear(monthYear);
  const start = new Date(Date.UTC(year, month - 1, 1));
  const end = new Date(Date.UTC(year, month, 0));
  return { start, end };
}

function workingDaysInMonth(monthYear: string): number {
  const { start, end } = monthRange(monthYear);
  return businessDays(start, end).length;
}

function daysInMonthRange(
  start: Date,
  end: Date,
  monthYear: string
): number {
  const { start: mStart, end: mEnd } = monthRange(monthYear);
  const rangeStart = start < mStart ? mStart : start;
  const rangeEnd = end > mEnd ? mEnd : end;
  if (rangeEnd < rangeStart) return 0;
  return businessDays(rangeStart, rangeEnd).length;
}

interface LeaveRequestInput {
  startDate: Date;
  endDate: Date;
  days: number;
  status: string;
  leaveType: { name: string };
}

interface AttendanceInput {
  date: Date;
  status: string;
}

export function calculatePayroll(input: {
  monthYear: string;
  baseSalary: number;
  bonus?: number;
  leaveRequests: LeaveRequestInput[];
  attendance: AttendanceInput[];
}): PayrollCalculation {
  const { monthYear, baseSalary, bonus = 0 } = input;
  const workingDays = workingDaysInMonth(monthYear);

  if (workingDays === 0 || baseSalary <= 0) {
    return {
      baseSalary,
      deductions: 0,
      bonuses: bonus,
      netSalary: baseSalary + bonus,
      unpaidLeaveDays: 0,
      absentDays: 0,
      workingDaysInMonth: workingDays,
      dailyRate: 0,
    };
  }

  const dailyRate = baseSalary / workingDays;

  let unpaidLeaveDays = 0;
  for (const lr of input.leaveRequests) {
    if (lr.status !== "APPROVED") continue;
    if (lr.leaveType.name.toLowerCase().includes("unpaid")) {
      unpaidLeaveDays += daysInMonthRange(lr.startDate, lr.endDate, monthYear);
    }
  }

  let absentDays = 0;
  const { start: mStart, end: mEnd } = monthRange(monthYear);
  for (const att of input.attendance) {
    const d = new Date(att.date);
    if (d >= mStart && d <= mEnd && att.status === "ABSENT") {
      absentDays += 1;
    }
  }

  const deductionDays = unpaidLeaveDays + absentDays;
  const deductions = Math.round(dailyRate * deductionDays * 100) / 100;
  const netSalary = Math.round((baseSalary + bonus - deductions) * 100) / 100;

  return {
    baseSalary,
    deductions,
    bonuses: bonus,
    netSalary: Math.max(0, netSalary),
    unpaidLeaveDays,
    absentDays,
    workingDaysInMonth: workingDays,
    dailyRate: Math.round(dailyRate * 100) / 100,
  };
}
