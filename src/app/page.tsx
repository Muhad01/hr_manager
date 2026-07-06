// Root page — middleware handles the redirect to /login or role dashboard.
// This file is a safety fallback; in practice it should never render.
import { redirect } from "next/navigation";

export default function RootPage() {
  redirect("/login");
}
