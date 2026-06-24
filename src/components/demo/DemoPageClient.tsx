"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { createDemoPage, deleteDemoPage } from "@/app/actions/demo";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/Field";
import { DEMO_SPORTS, getSportLabel, type DemoSport } from "@/lib/demo/mock-data";
import { ExternalLink, Plus, Trash2 } from "lucide-react";
import type { DemoPage } from "@/lib/data/local-store";

interface DemoPageClientProps {
  demos: DemoPage[];
}

export function DemoPageClient({ demos }: DemoPageClientProps) {
  const [pending, startTransition] = useTransition();
  const [name, setName] = useState("");
  const [type, setType] = useState<"venue" | "host">("venue");
  const [sport, setSport] = useState<DemoSport>("badminton");
  const [error, setError] = useState<string | null>(null);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setError(null);

    startTransition(async () => {
      try {
        await createDemoPage({
          display_name: name.trim(),
          type,
          sport,
        });
        setName("");
      } catch (err) {
        setError(err instanceof Error ? err.message : "建立失敗");
      }
    });
  };

  const handleDelete = (id: string) => {
    if (!confirm("確定刪除此 Demo？")) return;
    startTransition(async () => {
      await deleteDemoPage(id);
    });
  };

  return (
    <>
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Demo 沙盒生成器</h1>
        <p className="mt-1 text-sm text-muted">
          一鍵生成專屬 Demo 頁面，依運動類型展示不同排程與收費情境
        </p>
      </header>

      <form
        onSubmit={handleCreate}
        className="rounded-xl border border-card-border bg-card p-5"
      >
        <h2 className="mb-4 font-semibold">建立新 Demo</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="場館 / 團主名稱 *" className="sm:col-span-2">
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="A 羽球館 / 大明羽球團"
              required
            />
          </Field>
          <Field label="類型">
            <Select
              value={type}
              onChange={(e) =>
                setType(e.target.value as "venue" | "host")
              }
            >
              <option value="venue">場館</option>
              <option value="host">團主</option>
            </Select>
          </Field>
          <Field label="運動項目">
            <Select
              value={sport}
              onChange={(e) => setSport(e.target.value as DemoSport)}
            >
              {DEMO_SPORTS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        {error && <p className="mt-2 text-sm text-red-400">{error}</p>}
        <Button type="submit" className="mt-4" disabled={pending}>
          <Plus className="h-4 w-4" />
          {pending ? "生成中..." : "一鍵生成 Demo"}
        </Button>
      </form>

      <section>
        <h2 className="mb-3 font-semibold">已建立的 Demo 頁面</h2>
        {demos.length === 0 ? (
          <div className="rounded-xl border border-card-border bg-card p-12 text-center text-muted">
            尚無 Demo 頁面，請上方建立第一個
          </div>
        ) : (
          <div className="space-y-2">
            {demos.map((demo) => (
              <div
                key={demo.id}
                className="flex items-center justify-between rounded-xl border border-card-border bg-card px-5 py-4"
              >
                <div>
                  <p className="font-medium">{demo.display_name}</p>
                  <p className="text-xs text-muted">
                    {demo.type === "venue" ? "場館" : "團主"} ·{" "}
                    {getSportLabel(demo.sport ?? "badminton")} ·{" "}
                    {new Date(demo.created_at).toLocaleDateString("zh-TW")}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Link
                    href={`/demo/${demo.slug}`}
                    target="_blank"
                    className="inline-flex items-center gap-1 rounded-lg border border-card-border px-3 py-1.5 text-xs font-medium hover:border-brand-500/40"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    預覽
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleDelete(demo.id)}
                    disabled={pending}
                    className="rounded-lg p-1.5 text-muted hover:bg-red-500/10 hover:text-red-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
