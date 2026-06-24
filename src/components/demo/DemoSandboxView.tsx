import { BrandLogoMark } from "@/components/brand/BrandLogo";
import { RoiCalculator } from "@/components/demo/RoiCalculator";
import {
  getDemoMockData,
  getSportLabel,
  type DemoSport,
} from "@/lib/demo/mock-data";
import type { DemoPage } from "@/lib/data/local-store";
import { Calendar, Users, CreditCard, CheckCircle2 } from "lucide-react";

interface DemoSandboxViewProps {
  demo: DemoPage;
}

export function DemoSandboxView({ demo }: DemoSandboxViewProps) {
  const label = demo.type === "venue" ? "場館" : "團主";
  const sport: DemoSport = demo.sport ?? "badminton";
  const mock = getDemoMockData(sport, demo.display_name);
  const sportLabel = getSportLabel(sport);

  return (
    <div className="min-h-screen bg-background">
      <header className="brand-hero border-b border-brand-800/30 text-white shadow-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-5">
          <div className="flex items-center gap-3">
            <BrandLogoMark size={44} />
            <div>
              <p className="text-xs text-brand-100">
                CrewPlay Demo · {label}專屬 · {sportLabel}
              </p>
              <h1 className="text-xl font-bold">{demo.display_name}</h1>
            </div>
          </div>
          <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-white backdrop-blur-sm">
            試用模式
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-8 px-6 py-8">
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[
            { icon: Calendar, label: "本週場次", value: mock.stats.sessions },
            { icon: Users, label: "報名率", value: mock.stats.fillRate },
            {
              icon: CreditCard,
              label: "自動對帳",
              value: `節省 ${mock.stats.savedHours}`,
            },
          ].map(({ icon: Icon, label: lbl, value }) => (
            <div
              key={lbl}
              className="rounded-xl border border-card-border bg-card p-4"
            >
              <Icon className="mb-2 h-5 w-5 text-brand-500" />
              <p className="text-xs text-muted">{lbl}</p>
              <p className="text-xl font-bold">{value}</p>
            </div>
          ))}
        </section>

        <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-card-border bg-card p-5">
            <h2 className="mb-4 flex items-center gap-2 font-semibold">
              <Calendar className="h-4 w-4 text-brand-500" />
              排程總覽
            </h2>
            <div className="space-y-2">
              {mock.schedule.map((s) => (
                <div
                  key={s.time}
                  className="flex items-center justify-between rounded-lg border border-card-border bg-background px-4 py-3"
                >
                  <div>
                    <p className="text-sm font-medium">{s.time}</p>
                    <p className="text-xs text-muted">
                      {s.sport} · {s.slots} 人
                    </p>
                  </div>
                  <span
                    className={`text-xs font-medium ${
                      s.status === "已滿團"
                        ? "text-green-600"
                        : "text-brand-500"
                    }`}
                  >
                    {s.status}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-card-border bg-card p-5">
            <h2 className="mb-4 flex items-center gap-2 font-semibold">
              <CreditCard className="h-4 w-4 text-brand-500" />
              收費後台
            </h2>
            <div className="space-y-2">
              {mock.payments.map((p) => (
                <div
                  key={p.name}
                  className="flex items-center justify-between rounded-lg border border-card-border bg-background px-4 py-3"
                >
                  <div>
                    <p className="text-sm font-medium">{p.name}</p>
                    <p className="text-xs text-muted">{p.method}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium">NT$ {p.amount}</p>
                    <p
                      className={`text-xs ${
                        p.status === "已付款"
                          ? "text-green-400"
                          : "text-brand-500"
                      }`}
                    >
                      {p.status}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <div className="flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          CrewPlay 自動滿客引擎：一鍵揪團、自動對帳、30 秒找球局
        </div>

        <RoiCalculator
          venueName={demo.display_name}
          defaultSlotPrice={mock.defaultSlotPrice}
        />
      </main>
    </div>
  );
}
