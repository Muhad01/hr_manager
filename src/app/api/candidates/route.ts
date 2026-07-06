import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/rbac";
import { extractPdfText } from "@/lib/ai/extractPdfText";
import { screenCandidate } from "@/lib/ai/screenCandidate";

export const runtime = "nodejs";

const UPLOAD_DIR = path.join(process.cwd(), "uploads", "resumes");

// GET /api/candidates?jobPostingId=xxx&sort=score|date
export async function GET(req: NextRequest) {
  const { error } = await requireRole(["ADMIN", "HR_MANAGER"]);
  if (error) return error;

  const { searchParams } = req.nextUrl;
  const jobPostingId = searchParams.get("jobPostingId");
  const sort = searchParams.get("sort") ?? "score";

  const candidates = await prisma.candidate.findMany({
    where: jobPostingId ? { jobPostingId } : undefined,
    include: {
      jobPosting: { select: { id: true, title: true } },
    },
    orderBy:
      sort === "date"
        ? { createdAt: "desc" }
        : [{ aiMatchScore: "desc" }, { createdAt: "desc" }],
  });

  return NextResponse.json(candidates);
}

// POST /api/candidates — multipart upload: file, jobPostingId, name, email
export async function POST(req: NextRequest) {
  const { error } = await requireRole(["ADMIN", "HR_MANAGER"]);
  if (error) return error;

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: "Expected multipart form data" }, { status: 400 });
  }

  const file = formData.get("file");
  const jobPostingId = formData.get("jobPostingId")?.toString();
  const name = formData.get("name")?.toString()?.trim();
  const email = formData.get("email")?.toString()?.trim();

  if (!file || !(file instanceof File)) {
    return NextResponse.json({ error: "PDF resume file is required" }, { status: 400 });
  }
  if (!jobPostingId || !name || !email) {
    return NextResponse.json(
      { error: "jobPostingId, name and email are required" },
      { status: 400 }
    );
  }

  const posting = await prisma.jobPosting.findUnique({ where: { id: jobPostingId } });
  if (!posting) {
    return NextResponse.json({ error: "Job posting not found" }, { status: 404 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());

  let resumeText: string;
  try {
    resumeText = await extractPdfText(buffer);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to read PDF";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  // Save candidate first — AI failure must never block this
  const candidate = await prisma.candidate.create({
    data: {
      jobPostingId,
      name,
      email,
      resumeText,
    },
  });

  try {
    await mkdir(UPLOAD_DIR, { recursive: true });
    const filePath = path.join(UPLOAD_DIR, `${candidate.id}.pdf`);
    await writeFile(filePath, buffer);
    await prisma.candidate.update({
      where: { id: candidate.id },
      data: { resumeUrl: `/api/candidates/${candidate.id}/resume` },
    });
  } catch (err) {
    console.error("[candidates] Failed to save PDF file:", err);
  }

  // AI screening — failure leaves ai_match_score null
  const aiSuccess = await screenCandidate(candidate.id);

  const result = await prisma.candidate.findUnique({
    where: { id: candidate.id },
    include: { jobPosting: { select: { id: true, title: true } } },
  });

  return NextResponse.json(
    { ...result, aiScreened: aiSuccess },
    { status: 201 }
  );
}
