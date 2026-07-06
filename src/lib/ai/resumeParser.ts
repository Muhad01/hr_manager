export interface ResumeParseResult {
  skills: string[];
  experience_years: number;
  education: string;
  match_score: number;
  summary: string;
}

/** Keyword fallback when Claude API is unavailable — keeps demo functional without an API key. */
function fallbackParse(resumeText: string, jobDescription: string): ResumeParseResult {
  const resume = resumeText.toLowerCase();
  const job = jobDescription.toLowerCase();

  const keywords = [
    ...new Set(
      job
        .split(/[^a-z0-9+#]+/i)
        .filter((w) => w.length > 3 && !["with", "that", "this", "have", "will", "your"].includes(w))
    ),
  ].slice(0, 30);

  const matched = keywords.filter((k) => resume.includes(k));
  const match_score = keywords.length
    ? Math.min(95, Math.round((matched.length / keywords.length) * 100))
    : 50;

  const skillHints = [
    "javascript", "typescript", "react", "node", "python", "sql",
    "aws", "docker", "java", "leadership",
  ];
  const skills = skillHints.filter((s) => resume.includes(s)).slice(0, 8);

  const yearMatch = resume.match(/(\d+)\+?\s*years?/i);
  const experience_years = yearMatch ? Math.min(40, parseInt(yearMatch[1], 10)) : 2;

  const education =
    resume.includes("bachelor") || resume.includes("b.s") || resume.includes("bsc")
      ? "Bachelor's degree (detected)"
      : resume.includes("master") || resume.includes("m.s") || resume.includes("msc")
        ? "Master's degree (detected)"
        : "Not specified";

  return {
    skills: skills.length ? skills : ["General experience"],
    experience_years,
    education,
    match_score,
    summary: `Fallback analysis: ${matched.length}/${keywords.length} job keywords matched. ${
      match_score >= 70
        ? "Strong potential fit."
        : match_score >= 40
          ? "Moderate fit — review manually."
          : "Weak keyword match — may not suit the role."
    }`,
  };
}

function clampScore(n: number): number {
  return Math.max(0, Math.min(100, Math.round(n)));
}

function normalizeResult(raw: Record<string, unknown>): ResumeParseResult {
  return {
    skills: Array.isArray(raw.skills)
      ? raw.skills.filter((s): s is string => typeof s === "string").slice(0, 15)
      : [],
    experience_years:
      typeof raw.experience_years === "number" ? Math.max(0, raw.experience_years) : 0,
    education: typeof raw.education === "string" ? raw.education : "Not specified",
    match_score: clampScore(typeof raw.match_score === "number" ? raw.match_score : 0),
    summary: typeof raw.summary === "string" ? raw.summary : "No summary generated.",
  };
}

/**
 * Parses a resume against a job description using Claude API.
 * Returns null on AI failure — callers should save the candidate without AI fields.
 */
export async function parseResume(
  resumeText: string,
  jobDescription: string
): Promise<ResumeParseResult | null> {
  const apiKey = process.env.ANTHROPIC_API_KEY;

  if (!apiKey) {
    console.warn("[resumeParser] ANTHROPIC_API_KEY not set — using keyword fallback");
    return fallbackParse(resumeText, jobDescription);
  }

  try {
    const Anthropic = (await import("@anthropic-ai/sdk")).default;
    const client = new Anthropic({ apiKey });

    const message = await client.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 1024,
      messages: [
        {
          role: "user",
          content: `You are an HR resume screener. Analyze the resume against the job posting and respond with JSON only.

Job posting:
${jobDescription}

Resume:
${resumeText.slice(0, 12000)}

Return JSON with exactly these fields:
- skills: string[] (top relevant skills)
- experience_years: number
- education: string
- match_score: number (0-100, how well the candidate fits this role)
- summary: string (2-3 sentences for HR review)`,
        },
      ],
    });

    const textBlock = message.content.find((b) => b.type === "text");
    if (!textBlock || textBlock.type !== "text") return null;

    const jsonMatch = textBlock.text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return null;

    const parsed = JSON.parse(jsonMatch[0]) as Record<string, unknown>;
    return normalizeResult(parsed);
  } catch (err) {
    console.error("[resumeParser] Claude API failed:", err);
    return null;
  }
}
