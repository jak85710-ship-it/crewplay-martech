import { Sidebar } from "@/components/layout/Sidebar";

interface AppShellProps {
  children: React.ReactNode;
  userEmail?: string | null;
  authEnabled?: boolean;
}

export function AppShell({
  children,
  userEmail,
  authEnabled = false,
}: AppShellProps) {
  return (
    <div className="flex min-h-screen">
      <Sidebar userEmail={userEmail} authEnabled={authEnabled} />
      <main className="flex-1 overflow-auto">
        <div className="mx-auto max-w-7xl px-6 py-8">{children}</div>
      </main>
    </div>
  );
}
