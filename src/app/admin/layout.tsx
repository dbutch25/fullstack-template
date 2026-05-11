/**
 * app/admin/layout.tsx
 *
 * Root layout for every /admin/* route.
 *
 * Auth:
 *   requireAdmin() → redirects to /sign-in (unauthenticated)
 *                 → redirects to /dashboard (authenticated but not ADMIN)
 *
 * We use getCurrentUser() rather than session.user directly because
 * better-auth's raw session type has `role: string | null | undefined`,
 * while AuthUser requires `role: string`. getCurrentUser() applies the
 * cast and guarantees the role is present.
 */

import { requireAdmin, getCurrentUser } from "@/lib/auth/server";
import { AdminShell } from "@/components/admin/admin-shell";

export const metadata = { title: { template: "%s | Admin", default: "Admin" } };

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Auth guard — redirects if not authenticated or not ADMIN
  await requireAdmin();

  // getCurrentUser() applies the AuthUser cast (role is always a string here
  // because requireAdmin() already confirmed the user exists and has a role)
  const user = await getCurrentUser();

  // user cannot be null here — requireAdmin() would have redirected
  if (!user) return null;

  return (
    <AdminShell user={user}>
      {children}
    </AdminShell>
  );
}