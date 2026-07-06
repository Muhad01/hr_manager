import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { prisma } from "@/lib/db";
import { extractPdfText } from "@/lib/ai/extractPdfText";
import { screenCandidate } from "@/lib/ai/screenCandidate";
import { notifyNewApplication } from "@/lib/notification-events";

export const runtime = "nodejs";

const UPLOAD_DIR = path.join(process.cwd(), "uploads", "resumes");

// POST /api/public/jobs/[id]/apply — public application (no auth)
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: jobPostingId } = await params;

  const posting = await prisma.jobPosting.findUnique({
    where: { id: jobPostingId },
    select: { id: true, title: true, status: true },
  });

  if (!posting || posting.status !== "OPEN") {
    return NextResponse.json({ error: "Job not found or closed" }, { status: 404 });
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: "Expected multipart form data" }, { status: 400 });
  }

  const file = formData.get("file");
  const name = formData.get("name")?.toString()?.trim();
  const email = formData.get("email")?.toString()?.trim();

  if (!file || !(file instanceof File)) {
    return NextResponse.json({ error: "PDF resume is required" }, { status: 400 });
  }
  if (!name || !email) {
    return NextResponse.json({ error: "name and email are required" }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());

  let resumeText: string;
  try {
    resumeText = await extractPdfText(buffer);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to read PDF";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  const candidate = await prisma.candidate.create({
    data: {
      jobPostingId,
      name,
      email,
      resumeText,
      status: "APPLIED",
    },
  });

  try {
    await mkdir(UPLOAD_DIR, { recursive: true });
    await writeFile(path.join(UPLOAD_DIR, `${candidate.id}.pdf`), buffer);
    await prisma.candidate.update({
      where: { id: candidate.id },
      data: { resumeUrl: `/api/candidates/${candidate.id}/resume` },
    });
  } catch (err) {
    console.error("[public/apply] Failed to save PDF:", err);
  }

  void screenCandidate(candidate.id);
  void notifyNewApplication(name, posting.title);

  return NextResponse.json(
    { id: candidate.id, message: "Application submitted successfully" },
    { status: 201 }
  );
}
