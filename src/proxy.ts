import { auth } from "@/lib/auth";
import { NextResponse } from "next/server";
import type { Role } from "@/generated/prisma/client";

function dashboardPath(role: Role): string {
  switch (role) {
    case "ADMIN":
      return "/admin";
    case "HR_MANAGER":
      return "/hr";
    case "DEPT_MANAGER":
      return "/manager";
    case "EMPLOYEE":
      return "/employee";
    default:
      return "/login";
  }
}

export default auth((req) => {
  const { nextUrl } = req;
  const session = req.auth;
  const isLoggedIn = !!session?.user;
  const { pathname } = nextUrl;

  // Always allow Next.js internals and static assets
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api/auth") ||
    pathname === "/favicon.ico"
  ) {
    return NextResponse.next();
  }

  // Public routes — no auth required
  if (
    pathname.startsWith("/careers") ||
    pathname.startsWith("/api/public") ||
    pathname === "/unauthorized" ||
    pathname === "/forbidden"
  ) {
    return NextResponse.next();
  }

  // Redirect logged-in users away from login page
  if (pathname === "/login") {
    if (isLoggedIn) {
      return NextResponse.redirect(
        new URL(dashboardPath(session.user.role), req.url)
      );
    }
    return NextResponse.next();
  }

  // Unauthenticated users go to login (except public routes handled above)
  if (!isLoggedIn) {
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(loginUrl);
  }

  const role = session.user.role;

  // Root redirect → role dashboard
  if (pathname === "/") {
    return NextResponse.redirect(new URL(dashboardPath(role), req.url));
  }

  // Enforce role-based route access
  if (pathname.startsWith("/admin") && role !== "ADMIN") {
    return NextResponse.redirect(new URL(dashboardPath(role), req.url));
  }
  if (
    pathname.startsWith("/hr") &&
    role !== "HR_MANAGER" &&
    role !== "ADMIN"
  ) {
    return NextResponse.redirect(new URL(dashboardPath(role), req.url));
  }
  if (
    pathname.startsWith("/manager") &&
    role !== "DEPT_MANAGER" &&
    role !== "ADMIN"
  ) {
    return NextResponse.redirect(new URL(dashboardPath(role), req.url));
  }
  if (
    pathname.startsWith("/employee") &&
    role !== "EMPLOYEE" &&
    role !== "ADMIN"
  ) {
    return NextResponse.redirect(new URL(dashboardPath(role), req.url));
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|public/).*)"],
};
