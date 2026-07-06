import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/rbac";
import { notifyAnnouncementPosted } from "@/lib/notification-events";

// GET /api/announcements — active announcements for all authenticated users
export async function GET() {
  const { error } = await requireRole([
    "ADMIN",
    "HR_MANAGER",
    "DEPT_MANAGER",
    "EMPLOYEE",
  ]);
  if (error) return error;

  const now = new Date();

  const announcements = await prisma.announcement.findMany({
    where: {
      OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
    },
    orderBy: { createdAt: "desc" },
    take: 10,
  });

  return NextResponse.json(announcements);
}

// POST /api/announcements — Admin/HR only
export async function POST(req: NextRequest) {
  const { error, session } = await requireRole(["ADMIN", "HR_MANAGER"]);
  if (error) return error;

  const body = await req.json();
  const { title, message, expiresAt } = body;

  if (!title || !message) {
    return NextResponse.json(
      { error: "title and message are required" },
      { status: 400 }
    );
  }

  const announcement = await prisma.announcement.create({
    data: {
      title,
      message,
      createdBy: session.user.id,
      expiresAt: expiresAt ? new Date(expiresAt) : null,
    },
  });

  void notifyAnnouncementPosted(title);

  return NextResponse.json(announcement, { status: 201 });
}
