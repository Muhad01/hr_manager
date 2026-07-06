import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import type { Role } from "@/generated/prisma/client";
import type { Session } from "next-auth";

type ValidSession = Session & { user: NonNullable<Session["user"]> & { role: Role } };

type AuthResult =
  | { error: NextResponse; session: null }
  | { error: null; session: ValidSession };

/** Rejects unauthenticated requests with 401. */
export async function requireAuth(): Promise<AuthResult> {
  const session = await auth();
  if (!session?.user) {
    return {
      error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
      session: null,
    };
  }
  return { error: null, session: session as ValidSession };
}

/** Rejects requests from roles not in allowedRoles with 403. */
export async function requireRole(allowedRoles: Role[]): Promise<AuthResult> {
  const result = await requireAuth();
  if (result.error) return result;

  if (!allowedRoles.includes(result.session.user.role)) {
    return {
      error: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
      session: null,
    };
  }
  return result;
}

/**
 * Returns a Prisma WHERE filter for the employees table scoped to the caller's role.
 * - ADMIN / HR_MANAGER → no restriction (all employees)
 * - DEPT_MANAGER → only employees in the manager's own department
 * - EMPLOYEE → only themselves
 */
export async function scopeQueryToUser(
  role: Role,
  userId: string
): Promise<Record<string, unknown>> {
  switch (role) {
    case "ADMIN":
    case "HR_MANAGER":
      return {};

    case "DEPT_MANAGER": {
      const employee = await prisma.employee.findUnique({
        where: { userId },
        select: { managedDept: { select: { id: true } } },
      });
      if (!employee?.managedDept) return { id: "__no_access__" };
      return { departmentId: employee.managedDept.id };
    }

    case "EMPLOYEE":
      return { userId };

    default:
      return { id: "__no_access__" };
  }
}
