import { AppShell } from "@/components/layout/AppShell";
import { getAuthUser } from "@/app/actions/auth";
import { isAuthRequired } from "@/lib/auth/config";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getAuthUser();

  return (
    <AppShell userEmail={user?.email} authEnabled={isAuthRequired()}>
      {children}
    </AppShell>
  );
}
