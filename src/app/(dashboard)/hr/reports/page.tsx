import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getHRAnalytics } from "@/lib/reports/analytics";
import { ReportsDashboard } from "@/components/reports/reports-dashboard";
import { AnnouncementForm } from "@/components/announcements/announcement-form";
import { prisma } from "@/lib/db";

export default async function HRReportsPage() {
  const session = await auth();
  if (!session?.user || !["HR_MANAGER", "ADMIN"].includes(session.user.role)) redirect("/login");

  const [analytics, auditLogs] = await Promise.all([
    getHRAnalytics(),
    prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 20 }),
  ]);

  return (
    <div className="p-8 max-w-6xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Reports & Analytics</h1>
        <p className="text-slate-500 mt-1">Headcount, attendance trends, leave usage, and audit trail.</p>
      </div>

      <div className="mb-8">
        <AnnouncementForm />
      </div>

      <ReportsDashboard initialData={analytics} />

      <div className="mt-10">
        <h2 className="text-base font-semibold text-slate-800 dark:text-slate-100 mb-4">Recent Audit Log</h2>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800/50">
              <tr>
                {["Action", "Entity", "Time"].map((h) => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {auditLogs.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-4 py-6 text-center text-slate-400">No audit entries yet.</td>
                </tr>
              ) : (
                auditLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="px-4 py-3 font-mono text-xs text-slate-700 dark:text-slate-300">{log.action}</td>
                    <td className="px-4 py-3 text-slate-500">{log.entity}{log.entityId ? ` · ${log.entityId.slice(0, 8)}…` : ""}</td>
                    <td className="px-4 py-3 text-slate-500 text-xs">{new Date(log.createdAt).toLocaleString()}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
