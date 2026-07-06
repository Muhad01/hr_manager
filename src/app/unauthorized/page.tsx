import Link from "next/link";

export default function UnauthorizedPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 px-6">
      <div className="text-center max-w-md">
        <p className="text-6xl font-bold text-slate-700">401</p>
        <h1 className="text-xl font-semibold text-white mt-4">Authentication required</h1>
        <p className="text-slate-400 mt-2 text-sm">Please sign in to access this page.</p>
        <Link href="/login" className="inline-block mt-8 rounded-lg bg-indigo-600 text-white text-sm px-5 py-2.5">
          Sign in
        </Link>
      </div>
    </div>
  );
}
