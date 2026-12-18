"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Kanban,
  FileText,
  Presentation,
  QrCode,
  Sparkles,
  Megaphone,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { AuthStatus } from "@/components/auth/AuthStatus";
import { BrandLogo } from "@/components/brand/BrandLogo";

const NAV_ITEMS = [
  {
    href: "/",
    label: "總覽",
    icon: LayoutDashboard,
    module: null,
  },
  {
    href: "/crm",
    label: "名單漏斗",
    icon: Kanban,
    module: 1,
  },
  {
    href: "/aar",
    label: "AAR 貼文",
    icon: FileText,
    module: 1,
  },
  {
    href: "/demo",
    label: "Demo 沙盒",
    icon: Presentation,
    module: 2,
  },
  {
    href: "/qr",
    label: "QR 追蹤",
    icon: QrCode,
    module: 3,
  },
  {
    href: "/acquisition",
    label: "AI 獲客",
    icon: Sparkles,
    module: null,
  },
  {
    href: "/fb-demo",
    label: "FB 獲客演示",
    icon: Megaphone,
    module: null,
  },
];

interface SidebarProps {
  userEmail?: string | null;
  authEnabled?: boolean;
}

export function Sidebar({ userEmail, authEnabled = false }: SidebarProps) {
  const pathname = usePathname();

  return (
    <aside className="brand-sidebar flex w-60 shrink-0 flex-col border-r border-brand-800/40 text-white">
      <div className="border-b border-white/10 px-4 py-5">
        <BrandLogo
          subtitle="MarTech Ops"
          size="nav"
          inverted
          className="px-1"
        />
      </div>

      <nav className="flex-1 space-y-1 p-3">
        {NAV_ITEMS.map((item) => {
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                isActive
                  ? "border-l-2 border-brand-400 bg-white/10 font-medium text-white"
                  : "border-l-2 border-transparent text-brand-100 hover:bg-white/5 hover:text-white"
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
              {item.module && (
                <span className="ml-auto text-[10px] opacity-60">
                  M{item.module}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-4">
        <AuthStatus
          email={userEmail}
          authEnabled={authEnabled}
          variant="sidebar"
        />
      </div>
    </aside>
  );
}
