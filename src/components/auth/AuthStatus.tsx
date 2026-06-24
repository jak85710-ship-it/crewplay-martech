"use client";

import { useTransition } from "react";
import { signOut } from "@/app/actions/auth";
import { LogOut } from "lucide-react";
import { cn } from "@/lib/utils";

interface AuthStatusProps {
  email?: string | null;
  authEnabled: boolean;
  variant?: "default" | "sidebar";
}

export function AuthStatus({
  email,
  authEnabled,
  variant = "default",
}: AuthStatusProps) {
  const [pending, startTransition] = useTransition();
  const isSidebar = variant === "sidebar";

  if (!authEnabled) {
    return (
      <p className={cn("text-xs", isSidebar ? "text-brand-200" : "text-muted")}>
        本地模式 · 無需登入
      </p>
    );
  }

  return (
    <div className="space-y-2">
      {email && (
        <p
          className={cn(
            "truncate text-xs",
            isSidebar ? "text-brand-200" : "text-muted"
          )}
          title={email}
        >
          {email}
        </p>
      )}
      <button
        type="button"
        onClick={() => startTransition(() => signOut())}
        disabled={pending}
        className={cn(
          "flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-xs transition-colors",
          isSidebar
            ? "text-brand-100 hover:bg-white/10 hover:text-white"
            : "text-muted hover:bg-brand-50 hover:text-foreground"
        )}
      >
        <LogOut className="h-3.5 w-3.5" />
        {pending ? "登出中..." : "登出"}
      </button>
    </div>
  );
}
