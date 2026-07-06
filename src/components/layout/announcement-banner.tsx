import { prisma } from "@/lib/db";

export async function AnnouncementBanner() {
  const now = new Date();

  const announcements = await prisma.announcement.findMany({
    where: {
      OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
    },
    orderBy: { createdAt: "desc" },
    take: 3,
  });

  if (announcements.length === 0) return null;

  return (
    <div className="border-b border-indigo-500/20 bg-indigo-950/40">
      <div className="px-8 py-3 space-y-2">
        {announcements.map((a) => (
          <div key={a.id} className="flex items-start gap-3">
            <span className="shrink-0 mt-0.5 inline-flex items-center justify-center w-5 h-5 rounded-full bg-indigo-600 text-white text-xs">
              📢
            </span>
            <div>
              <p className="text-sm font-medium text-indigo-200">{a.title}</p>
              <p className="text-xs text-indigo-300/70">{a.message}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
