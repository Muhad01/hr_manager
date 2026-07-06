import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { DocumentList } from "@/components/documents/document-list";
import { DocumentUpload } from "@/components/documents/document-upload";

export default async function EmployeeDocumentsPage() {
  const session = await auth();
  if (!session?.user || session.user.role !== "EMPLOYEE") redirect("/login");

  const employee = await prisma.employee.findUnique({
    where: { userId: session.user.id },
    select: { id: true },
  });

  if (!employee) redirect("/login");

  const documents = await prisma.document.findMany({
    where: { employeeId: employee.id },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="p-8 max-w-3xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">My Documents</h1>
        <p className="text-slate-500 mt-1">Upload and manage your personal documents.</p>
      </div>

      <DocumentUpload employeeId={employee.id} />

      <div className="mt-8">
        <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100 mb-4">
          Uploaded Files
        </h2>
        <DocumentList documents={documents} />
      </div>
    </div>
  );
}
