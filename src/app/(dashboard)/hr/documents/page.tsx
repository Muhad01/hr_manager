import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { DocumentList } from "@/components/documents/document-list";
import { HRDocumentManager } from "@/components/documents/hr-document-manager";

export default async function HRDocumentsPage({
  searchParams,
}: {
  searchParams: Promise<{ employeeId?: string }>;
}) {
  const session = await auth();
  if (!session?.user || session.user.role !== "HR_MANAGER") redirect("/login");

  const params = await searchParams;

  const employees = await prisma.employee.findMany({
    where: { status: "ACTIVE" },
    select: { id: true, firstName: true, lastName: true, department: { select: { name: true } } },
    orderBy: { lastName: "asc" },
  });

  const selectedEmployeeId = params.employeeId ?? employees[0]?.id;

  const documents = selectedEmployeeId
    ? await prisma.document.findMany({
        where: { employeeId: selectedEmployeeId },
        orderBy: { createdAt: "desc" },
      })
    : [];

  const selectedEmployee = employees.find((e) => e.id === selectedEmployeeId);

  return (
    <div className="p-8 max-w-4xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Employee Documents</h1>
        <p className="text-slate-500 mt-1">
          Upload and view contracts and documents for any employee.
        </p>
      </div>

      <HRDocumentManager
        employees={employees}
        selectedEmployeeId={selectedEmployeeId}
      />

      {selectedEmployee && (
        <div className="mt-8">
          <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100 mb-4">
            Documents for {selectedEmployee.firstName} {selectedEmployee.lastName}
            {selectedEmployee.department && (
              <span className="text-sm font-normal text-slate-500 ml-2">
                ({selectedEmployee.department.name})
              </span>
            )}
          </h2>
          <DocumentList documents={documents} />
        </div>
      )}
    </div>
  );
}
