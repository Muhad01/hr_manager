import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";

export default async function HREmployeesPage() {
  const session = await auth();
  if (!session?.user || session.user.role !== "HR_MANAGER") redirect("/login");

  const employees = await prisma.employee.findMany({
    include: {
      user: { select: { email: true, role: true } },
      department: { select: { name: true } },
    },
    orderBy: [{ status: "asc" }, { lastName: "asc" }],
  });

  const statusBadge: Record<string, string> = {
    ACTIVE: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
    INACTIVE: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
    TERMINATED: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
  };

  return (
    <div className="p-8">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">All Employees</h1>
          <p className="text-slate-500 mt-1">{employees.length} employees</p>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 dark:bg-slate-800/50">
            <tr>
              {["Name", "Email", "Department", "Job Title", "Role", "Status"].map((h) => (
                <th key={h} className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {employees.map((e) => (
              <tr key={e.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">
                  {e.firstName} {e.lastName}
                </td>
                <td className="px-4 py-3 text-slate-500">{e.user.email}</td>
                <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{e.department?.name ?? "—"}</td>
                <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{e.jobTitle ?? "—"}</td>
                <td className="px-4 py-3 text-slate-500 text-xs">{e.user.role.replace("_", " ")}</td>
                <td className="px-4 py-3">
                  <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${statusBadge[e.status]}`}>
                    {e.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
