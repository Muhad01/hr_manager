import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 px-6">
      <div className="text-center max-w-md">
        <p className="text-6xl font-bold text-slate-700">404</p>
        <h1 className="text-xl font-semibold text-white mt-4">Page not found</h1>
        <p className="text-slate-400 mt-2 text-sm">
          The page you are looking for does not exist or has been moved.
        </p>
        <div className="flex items-center justify-center gap-4 mt-8">
          <Link href="/login" className="text-sm text-indigo-400 hover:underline">Login</Link>
          <Link href="/careers" className="text-sm text-slate-400 hover:text-white">Careers</Link>
        </div>
      </div>
    </div>
  );
}
