import { BrandLogo } from "@/components/brand/BrandLogo";
import { LoginForm } from "@/components/auth/LoginForm";
import { isAuthRequired } from "@/lib/auth/config";
import { redirect } from "next/navigation";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ redirect?: string }>;
}) {
  const { redirect: redirectTo } = await searchParams;

  if (!isAuthRequired()) {
    redirect("/");
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex justify-center">
          <BrandLogo
            subtitle="內部營運系統"
            size="md"
            href="/"
            className="justify-center"
          />
        </div>

        <div className="rounded-xl border border-card-border bg-card p-6 shadow-sm">
          <h1 className="mb-1 text-lg font-semibold text-brand-900">登入</h1>
          <p className="mb-6 text-sm text-muted">
            使用 Supabase 帳號登入內部後台
          </p>
          <LoginForm redirectTo={redirectTo ?? "/"} />
        </div>

        <p className="mt-4 text-center text-xs text-muted">
          請先在 Supabase Dashboard → Authentication → Users 建立帳號
        </p>
      </div>
    </div>
  );
}
