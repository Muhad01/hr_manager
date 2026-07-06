import { prisma } from "@/lib/db";

interface CreateNotificationInput {
  userId: string;
  title: string;
  message: string;
  link?: string;
}

/** Creates an in-app notification for a user. Fire-and-forget — errors are logged, not thrown. */
export async function createNotification(input: CreateNotificationInput): Promise<void> {
  try {
    await prisma.notification.create({ data: input });
  } catch (err) {
    console.error("[notifications] Failed to create notification:", err);
  }
}

/** Creates notifications for multiple users at once. */
export async function createNotifications(
  inputs: CreateNotificationInput[]
): Promise<void> {
  try {
    await prisma.notification.createMany({ data: inputs });
  } catch (err) {
    console.error("[notifications] Failed to create notifications:", err);
  }
}
