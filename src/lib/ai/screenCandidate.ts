import { prisma } from "@/lib/db";
import { parseResume } from "@/lib/ai/resumeParser";

/** Runs AI screening on a candidate. Never throws — returns false on failure. */
export async function screenCandidate(candidateId: string): Promise<boolean> {
  const candidate = await prisma.candidate.findUnique({
    where: { id: candidateId },
    include: { jobPosting: true },
  });

  if (!candidate?.resumeText) return false;

  const jobContext = [
    candidate.jobPosting.title,
    candidate.jobPosting.description,
    candidate.jobPosting.requirements ?? "",
  ]
    .filter(Boolean)
    .join("\n\n");

  const result = await parseResume(candidate.resumeText, jobContext);

  if (!result) {
    await prisma.candidate.update({
      where: { id: candidateId },
      data: { status: "APPLIED" },
    });
    return false;
  }

  await prisma.candidate.update({
    where: { id: candidateId },
    data: {
      aiMatchScore: result.match_score,
      aiSummary: result.summary,
      aiSkills: JSON.stringify(result.skills),
      aiExperienceYears: result.experience_years,
      aiEducation: result.education,
      status: "APPLIED",
    },
  });

  return true;
}
