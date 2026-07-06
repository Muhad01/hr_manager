import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { LeaveApprovalTable } from "@/components/leave/leave-approval-table";

export default async function ManagerLeavePage() {
  const session = await auth();
  if (!session?.user || session.user.role !== "DEPT_MANAGER") redirect("/login");

  const managerEmp = await prisma.employee.findUnique({
    where: { userId: session.user.id },
    select: { managedDept: { select: { id: true, name: true } } },
  });

  const deptId = managerEmp?.managedDept?.id;

  const requests = await prisma.leaveRequest.findMany({
    where: {
      employee: { departmentId: deptId },
    },
    include: {
      employee: { select: { id: true, firstName: true, lastName: true } },
      leaveType: { select: { name: true } },
    },
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
  });

  const pending = requests.filter((r) => r.status === "PENDING");
  const history = requests.filter((r) => r.status !== "PENDING");

  return (
    <div className="p-8 max-w-5xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Leave Approvals</h1>
        <p className="text-slate-500 mt-1">
          {managerEmp?.managedDept?.name ?? "No department"} — {pending.length} pending
        </p>
      </div>

      {pending.length > 0 && (
        <div className="mb-10">
          <h2 className="text-base font-semibold text-slate-800 dark:text-slate-100 mb-4 flex items-center gap-2">
            <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-amber-500 text-white text-xs font-bold">
              {pending.length}
            </span>
            Pending
          </h2>
          <LeaveApprovalTable requests={pending} />
        </div>
      )}

      <div>
        <h2 className="text-base font-semibold text-slate-800 dark:text-slate-100 mb-4">History</h2>
        <LeaveApprovalTable requests={history} readOnly />
      </div>
    </div>
  );
}
