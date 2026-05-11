/**
 * components/admin/admin-shell.tsx
 *
 * The outer chrome for every /admin/* page.
 * Renders the sidebar, topbar, and the page content area.
 *
 * Receives the current `user` from the admin layout (already auth-checked).
 */

import type { AuthUser } from "@/lib/auth/auth";
import { SidebarNav }   from "./sidebar-nav";
import { UserMenu }     from "./user-menu";
import { ThemeToggle }  from "./theme-toggle";

interface AdminShellProps {
  user:     AuthUser;
  children: React.ReactNode;
}

export function AdminShell({ user, children }: AdminShellProps) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[240px_1fr]">
      {/* ── Sidebar ─────────────────────────────────────────────────── */}
      <aside className="hidden border-r bg-muted/40 lg:flex lg:flex-col">
        {/* Logo / wordmark */}
        <div className="flex h-14 items-center border-b px-4">
          <span className="font-semibold">Admin</span>
        </div>

        {/* Navigation */}
        <div className="flex-1 overflow-y-auto py-4">
          <SidebarNav />
        </div>
      </aside>

      {/* ── Main area ───────────────────────────────────────────────── */}
      <div className="flex flex-col">
        {/* Topbar */}
        <header className="flex h-14 items-center justify-between border-b px-6">
          {/* Mobile: hamburger placeholder — wire up a sheet/drawer per project */}
          <div className="lg:hidden" />

          <div className="flex items-center gap-3 ml-auto">
            <ThemeToggle />
            <UserMenu user={user} />
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-6">
          {children}
        </main>
      </div>
    </div>
  );
}