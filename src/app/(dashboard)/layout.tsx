import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { Sidebar } from "@/components/layout/sidebar";
import { AnnouncementBanner } from "@/components/layout/announcement-banner";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  const { role, email, name } = session.user;
  const displayName = name ?? email ?? "User";

  return (
    <div className="flex min-h-screen bg-slate-950">
      <Sidebar
        role={role}
        userName={displayName}
        userEmail={email ?? ""}
      />
      <main className="flex-1 overflow-auto bg-slate-50 dark:bg-slate-950">
        <AnnouncementBanner />
        {children}
      </main>
    </div>
  );
}
