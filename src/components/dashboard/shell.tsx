import type { Role } from "@/generated/prisma/client";

interface StatCard {
  label: string;
  value: string;
  description: string;
  color: string;
}

interface DashboardShellProps {
  role: Role;
  userName: string;
  title: string;
  subtitle: string;
  stats: StatCard[];
  accentColor: string;
}

export function DashboardShell({
  userName,
  title,
  subtitle,
  stats,
  accentColor,
}: DashboardShellProps) {
  return (
    <div className="p-8">
      {/* Header */}
      <div className="mb-8">
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-1">
          Welcome back, {userName}
        </p>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          {title}
        </h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1">{subtitle}</p>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm"
          >
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">
              {stat.label}
            </p>
            <p className={`text-3xl font-bold ${stat.color} mb-1`}>
              {stat.value}
            </p>
            <p className="text-xs text-slate-400">{stat.description}</p>
          </div>
        ))}
      </div>

      {/* Coming soon placeholder */}
      <div
        className={`rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-800 p-16 text-center`}
      >
        <div
          className={`inline-flex items-center justify-center w-16 h-16 rounded-2xl ${accentColor} mb-4`}
        >
          <svg
            className="w-8 h-8 text-white"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.5}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M3.75 3v11.25A2.25 2.25 0 0 0 6 16.5h2.25M3.75 3h-1.5m1.5 0h16.5m0 0h1.5m-1.5 0v11.25A2.25 2.25 0 0 1 18 16.5h-2.25m-7.5 0h7.5m-7.5 0-1 3m8.5-3 1 3m0 0 .5 1.5m-.5-1.5h-9.5m0 0-.5 1.5m.75-9 3-3 2.148 2.148A12.061 12.061 0 0 1 16.5 7.605"
            />
          </svg>
        </div>
        <h2 className="text-lg font-semibold text-slate-700 dark:text-slate-200 mb-2">
          HR Platform Ready
        </h2>
        <p className="text-slate-400 max-w-md mx-auto text-sm leading-relaxed">
          Full HR suite: recruitment, payroll, reviews, and analytics.
          Visit Reports for dashboards or Recruitment for the AI resume screener.
        </p>
      </div>
    </div>
  );
}
