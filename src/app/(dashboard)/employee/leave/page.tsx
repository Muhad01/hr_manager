import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { LeaveBalanceCards } from "@/components/leave/leave-balance-cards";
import { LeaveRequestForm } from "@/components/leave/leave-request-form";
import { LeaveRequestTable } from "@/components/leave/leave-request-table";

export default async function EmployeeLeavePage() {
  const session = await auth();
  if (!session?.user || session.user.role !== "EMPLOYEE") redirect("/login");

  const employee = await prisma.employee.findUnique({
    where: { userId: session.user.id },
    select: { id: true },
  });

  if (!employee) redirect("/login");

  const year = new Date().getFullYear();

  const [balances, leaveTypes, requests] = await Promise.all([
    prisma.leaveBalance.findMany({
      where: { employeeId: employee.id, year },
      include: { leaveType: true },
    }),
    prisma.leaveType.findMany({ orderBy: { name: "asc" } }),
    prisma.leaveRequest.findMany({
      where: { employeeId: employee.id },
      include: { leaveType: true },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
  ]);

  return (
    <div className="p-8 max-w-4xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Leave Management</h1>
        <p className="text-slate-500 mt-1">View your balances and submit leave requests.</p>
      </div>

      <LeaveBalanceCards balances={balances} />

      <div className="mt-10 grid grid-cols-1 lg:grid-cols-5 gap-8">
        <div className="lg:col-span-2">
          <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100 mb-4">
            New Request
          </h2>
          <LeaveRequestForm leaveTypes={leaveTypes} employeeId={employee.id} />
        </div>
        <div className="lg:col-span-3">
          <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100 mb-4">
            My Requests
          </h2>
          <LeaveRequestTable requests={requests} showEmployee={false} />
        </div>
      </div>
    </div>
  );
}
