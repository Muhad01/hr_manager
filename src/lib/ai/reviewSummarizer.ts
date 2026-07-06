export interface ReviewSummaryResult {
  summary: string;
}

function fallbackSummary(selfReview: string, managerReview: string): ReviewSummaryResult {
  const selfSnippet = selfReview.slice(0, 200);
  const mgrSnippet = managerReview.slice(0, 200);
  return {
    summary: `Self-assessment highlights: ${selfSnippet}${selfReview.length > 200 ? "…" : ""} Manager perspective: ${mgrSnippet}${managerReview.length > 200 ? "…" : ""} This draft combines both viewpoints for HR review.`,
  };
}

/**
 * Produces an editable AI summary draft from self + manager reviews.
 * Returns null on failure — caller should not auto-publish.
 */
export async function summarizeReview(
  selfReview: string,
  managerReview: string
): Promise<ReviewSummaryResult | null> {
  if (!selfReview.trim() || !managerReview.trim()) return null;

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return fallbackSummary(selfReview, managerReview);
  }

  try {
    const Anthropic = (await import("@anthropic-ai/sdk")).default;
    const client = new Anthropic({ apiKey });

    const message = await client.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 512,
      messages: [
        {
          role: "user",
          content: `You are an HR assistant. Write a balanced, professional performance review summary (3-4 sentences) combining the employee self-review and manager review below. Be objective. Do not invent facts not present in the text.

Employee self-review:
${selfReview.slice(0, 4000)}

Manager review:
${managerReview.slice(0, 4000)}

Respond with only the summary paragraph, no JSON.`,
        },
      ],
    });

    const textBlock = message.content.find((b) => b.type === "text");
    if (!textBlock || textBlock.type !== "text") return null;

    return { summary: textBlock.text.trim() };
  } catch (err) {
    console.error("[reviewSummarizer] Claude API failed:", err);
    return null;
  }
}
