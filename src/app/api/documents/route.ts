import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/rbac";

// GET /api/documents?employeeId=xxx
export async function GET(req: NextRequest) {
  const { error, session } = await requireRole([
    "ADMIN", "HR_MANAGER", "DEPT_MANAGER", "EMPLOYEE",
  ]);
  if (error) return error;

  const { searchParams } = req.nextUrl;
  const requestedEmpId = searchParams.get("employeeId");

  let employeeId: string | undefined;

  if (session.user.role === "EMPLOYEE") {
    const emp = await prisma.employee.findUnique({
      where: { userId: session.user.id },
      select: { id: true },
    });
    employeeId = emp?.id;
  } else {
    employeeId = requestedEmpId ?? undefined;
  }

  const docs = await prisma.document.findMany({
    where: { ...(employeeId && { employeeId }) },
    include: {
      employee: { select: { id: true, firstName: true, lastName: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(docs);
}

// POST /api/documents — save document metadata after upload
export async function POST(req: NextRequest) {
  const { error, session } = await requireRole([
    "ADMIN", "HR_MANAGER", "EMPLOYEE",
  ]);
  if (error) return error;

  const body = await req.json();
  const { employeeId, name, fileUrl, fileType, fileSize } = body;

  if (!employeeId || !name || !fileUrl) {
    return NextResponse.json(
      { error: "employeeId, name and fileUrl are required" },
      { status: 400 }
    );
  }

  // Employees can only upload for themselves
  if (session.user.role === "EMPLOYEE") {
    const emp = await prisma.employee.findUnique({
      where: { userId: session.user.id },
      select: { id: true },
    });
    if (emp?.id !== employeeId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  }

  const doc = await prisma.document.create({
    data: {
      employeeId,
      name,
      fileUrl,
      fileType,
      fileSize,
      uploadedBy: session.user.id,
    },
  });

  return NextResponse.json(doc, { status: 201 });
}
