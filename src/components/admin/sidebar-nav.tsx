"use client";

import Link        from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  FileText,
  Newspaper,
  Image,
  FormInput,
  Blocks,
  Users,
  Settings,
} from "lucide-react";
import { cn } from "@/lib/utils";

// ── Nav definition ────────────────────────────────────────────────────────────

interface NavItem {
  label: string;
  href:  string;
  icon:  React.ElementType;
  exact?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { label: "Dashboard",     href: "/admin",               icon: LayoutDashboard, exact: true },
  { label: "Pages",         href: "/admin/pages",         icon: FileText  },
  { label: "Posts",         href: "/admin/posts",         icon: Newspaper },
  { label: "Media",         href: "/admin/media",         icon: Image     },
  { label: "Forms",         href: "/admin/forms",         icon: FormInput },
  { label: "Content Types", href: "/admin/content-types", icon: Blocks    },
  { label: "Users",         href: "/admin/users",         icon: Users     },
  { label: "Settings",      href: "/admin/settings",      icon: Settings  },
];

// ── Component ─────────────────────────────────────────────────────────────────

export function SidebarNav() {
  const pathname = usePathname();

  return (
    <nav className="space-y-0.5 px-2">
      {NAV_ITEMS.map(({ label, href, icon: Icon, exact }) => {
        const isActive = exact ? pathname === href : pathname.startsWith(href);

        return (
          <Link
            key={href}
            href={href}
            className={cn(
              "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
              isActive
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            <Icon className="h-4 w-4 shrink-0" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}