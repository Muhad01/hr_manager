"use client";

import { useRouter } from "next/navigation";
import { DocumentUpload } from "@/components/documents/document-upload";

interface EmployeeOption {
  id: string;
  firstName: string;
  lastName: string;
  department: { name: string } | null;
}

interface HRDocumentManagerProps {
  employees: EmployeeOption[];
  selectedEmployeeId?: string;
}

export function HRDocumentManager({
  employees,
  selectedEmployeeId,
}: HRDocumentManagerProps) {
  const router = useRouter();

  function handleSelect(employeeId: string) {
    router.push(`?employeeId=${employeeId}`);
  }

  return (
    <div className="space-y-6">
      <div>
        <label className="block text-xs font-medium text-slate-500 mb-1">Select Employee</label>
        <select
          value={selectedEmployeeId ?? ""}
          onChange={(e) => handleSelect(e.target.value)}
          className="w-full max-w-md rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          {employees.map((e) => (
            <option key={e.id} value={e.id}>
              {e.firstName} {e.lastName}
              {e.department ? ` — ${e.department.name}` : ""}
            </option>
          ))}
        </select>
      </div>

      {selectedEmployeeId && (
        <DocumentUpload employeeId={selectedEmployeeId} />
      )}
    </div>
  );
}
