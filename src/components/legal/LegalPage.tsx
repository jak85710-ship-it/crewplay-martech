import type { ReactNode } from "react";
import { BrandLogo } from "@/components/brand/BrandLogo";

export const LEGAL_UPDATED = "2026 年 12 月 24 日";

export function SupportContact() {
  const email = process.env.NEXT_PUBLIC_CREWPLAY_SUPPORT_EMAIL;
  const line = process.env.NEXT_PUBLIC_LINE_OA_URL;
  const site = process.env.NEXT_PUBLIC_CREWPLAY_SITE_URL ?? "https://www.crewplay.tw";
  return (
    <ul className="list-disc space-y-1 pl-5">
      {email && (
        <li>
          Email：<a className="text-brand-600 underline" href={`mailto:${email}`}>{email}</a>
        </li>
      )}
      {line && (
        <li>
          LINE 官方帳號：<a className="text-brand-600 underline" href={line}>{line}</a>
        </li>
      )}
      <li>
        官方網站：<a className="text-brand-600 underline" href={site}>{site}</a>
      </li>
    </ul>
  );
}

export function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background px-4 py-10">
      <main className="mx-auto w-full max-w-2xl">
        <BrandLogo size="md" href="" className="mb-8" />
        <h1 className="text-2xl font-bold text-brand-900">{title}</h1>
        <p className="mt-1 text-sm text-muted">最後更新：{LEGAL_UPDATED}</p>
        <div className="mt-6 space-y-6 text-sm leading-7 text-foreground [&_h2]:mb-2 [&_h2]:text-base [&_h2]:font-semibold [&_h2]:text-brand-900">
          {children}
        </div>
      </main>
    </div>
  );
}
