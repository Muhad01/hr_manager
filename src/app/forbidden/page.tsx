import Link from "next/link";

export default function ForbiddenPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 px-6">
      <div className="text-center max-w-md">
        <p className="text-6xl font-bold text-slate-700">403</p>
        <h1 className="text-xl font-semibold text-white mt-4">Access denied</h1>
        <p className="text-slate-400 mt-2 text-sm">
          You do not have permission to view this resource.
        </p>
        <Link href="/login" className="inline-block mt-8 text-sm text-indigo-400 hover:underline">
          ← Back to login
        </Link>
      </div>
    </div>
  );
}
