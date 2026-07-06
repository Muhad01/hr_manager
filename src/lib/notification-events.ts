import { createNotification, createNotifications } from "@/lib/notifications";
import { prisma } from "@/lib/db";

export async function notifyLeaveApproved(
  userId: string,
  days: number
): Promise<void> {
  await createNotification({
    userId,
    title: "Leave Request Approved",
    message: `Your ${days}-day leave request has been approved.`,
    link: "/employee/leave",
  });
}

export async function notifyLeaveRejected(
  userId: string,
  reviewNote?: string
): Promise<void> {
  await createNotification({
    userId,
    title: "Leave Request Rejected",
    message: `Your leave request was rejected.${reviewNote ? ` Reason: ${reviewNote}` : ""}`,
    link: "/employee/leave",
  });
}

export async function notifyPayslipReady(
  userId: string,
  monthYear: string
): Promise<void> {
  await createNotification({
    userId,
    title: "Payslip Ready",
    message: `Your payslip for ${monthYear} is available to download.`,
    link: "/employee/payslips",
  });
}

export async function notifyReviewDue(
  userId: string,
  cycleLabel: string
): Promise<void> {
  await createNotification({
    userId,
    title: "Performance Review Open",
    message: `The ${cycleLabel} review cycle is open — please submit your self-review.`,
    link: "/employee/reviews",
  });
}

export async function notifyInterviewScheduled(
  email: string,
  candidateName: string,
  jobTitle: string,
  interviewAt: Date
): Promise<void> {
  const hrUsers = await prisma.user.findMany({
    where: { role: { in: ["HR_MANAGER", "ADMIN"] } },
    select: { id: true },
  });

  const when = interviewAt.toLocaleString([], {
    dateStyle: "medium",
    timeStyle: "short",
  });

  await createNotifications(
    hrUsers.map((u) => ({
      userId: u.id,
      title: "Interview Scheduled",
      message: `${candidateName} (${email}) — ${jobTitle} on ${when}`,
      link: "/hr/recruitment",
    }))
  );
}

export async function notifyNewApplication(
  candidateName: string,
  jobTitle: string
): Promise<void> {
  const hrUsers = await prisma.user.findMany({
    where: { role: { in: ["HR_MANAGER", "ADMIN"] } },
    select: { id: true },
  });

  await createNotifications(
    hrUsers.map((u) => ({
      userId: u.id,
      title: "New Job Application",
      message: `${candidateName} applied for ${jobTitle}.`,
      link: "/hr/recruitment",
    }))
  );
}

export async function notifyAnnouncementPosted(title: string): Promise<void> {
  const users = await prisma.user.findMany({ select: { id: true } });

  await createNotifications(
    users.map((u) => ({
      userId: u.id,
      title: "Company Announcement",
      message: title,
      link: "/employee",
    }))
  );
}
