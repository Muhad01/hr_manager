import type { HRAnalytics } from "@/lib/reports/analytics";

export interface HRTrendsSummary {
  summary: string;
}

function fallbackSummary(data: HRAnalytics): HRTrendsSummary {
  const topDept = [...data.headcountByDepartment].sort((a, b) => b.count - a.count)[0];
  const att = data.attendanceThisMonth;
  const totalAtt = att.present + att.absent + att.onLeave + att.halfDay;
  const leaveTotal = data.leaveUsageThisMonth.reduce((s, l) => s + l.days, 0);

  return {
    summary: `This month: ${data.totalActiveEmployees} active employees${topDept ? `, largest team is ${topDept.department} (${topDept.count})` : ""}. Attendance records show ${att.present} present days${totalAtt ? ` (${Math.round((att.present / totalAtt) * 100)}% of logged days)` : ""}. Approved leave usage: ${leaveTotal} days across ${data.leaveUsageThisMonth.length} types. ${data.pendingLeaveRequests} leave requests pending, ${data.openJobPostings} open roles.`,
  };
}

/** Generates a short natural-language HR trends summary from aggregated analytics. */
export async function summarizeHRTrends(data: HRAnalytics): Promise<HRTrendsSummary> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return fallbackSummary(data);

  try {
    const Anthropic = (await import("@anthropic-ai/sdk")).default;
    const client = new Anthropic({ apiKey });

    const message = await client.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 300,
      messages: [
        {
          role: "user",
          content: `Write 2-3 sentences summarizing this month's HR metrics for an HR manager dashboard. Be factual, use the numbers provided, don't invent data.

${JSON.stringify(data, null, 2)}

Respond with only the summary paragraph.`,
        },
      ],
    });

    const textBlock = message.content.find((b) => b.type === "text");
    if (!textBlock || textBlock.type !== "text") return fallbackSummary(data);

    return { summary: textBlock.text.trim() };
  } catch (err) {
    console.error("[hrTrendsSummarizer] Claude API failed:", err);
    return fallbackSummary(data);
  }
}
