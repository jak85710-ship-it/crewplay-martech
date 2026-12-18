"use client";

import { useMemo, useState } from "react";
import { Field, Select } from "@/components/ui/Field";
import { Badge } from "@/components/ui/Badge";
import { PERSONA_LABEL } from "@/lib/ai-acquisition/labels";
import { generateOutreach } from "@/lib/ai-acquisition/outreach";
import type { Persona, Sport } from "@/lib/ai-acquisition/types";

const SPORTS: Sport[] = ["羽球", "桌球", "籃球", "匹克球"];
const CITIES = ["台北市", "新北市", "桃園市", "台中市", "高雄市"];

export function OutreachPanel() {
  const [sport, setSport] = useState<Sport>("羽球");
  const [city, setCity] = useState("新北市");
  const [persona, setPersona] = useState<Persona>("player");

  const drafts = useMemo(
    () => generateOutreach({ sport, city, persona }),
    [sport, city, persona]
  );

  return (
    <section className="space-y-3 rounded-xl border border-card-border bg-card p-5">
      <div>
        <h2 className="text-lg font-semibold">
          ① 觸達：AI 內容草稿
          <Badge color="#64748b" className="ml-2 align-middle">輕量示範</Badge>
        </h2>
        <p className="text-sm text-muted">
          依運動、地區與對象產生各管道草稿與 A/B 文案，連結已帶 UTM。僅產生草稿，不會發文。
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Field label="運動">
          <Select value={sport} onChange={(e) => setSport(e.target.value as Sport)}>
            {SPORTS.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </Select>
        </Field>
        <Field label="地區">
          <Select value={city} onChange={(e) => setCity(e.target.value)}>
            {CITIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </Select>
        </Field>
        <Field label="對象">
          <Select
            value={persona}
            onChange={(e) => setPersona(e.target.value as Persona)}
          >
            {(Object.keys(PERSONA_LABEL) as Persona[]).map((p) => (
              <option key={p} value={p}>
                {PERSONA_LABEL[p]}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        {drafts.map((draft) => (
          <article
            key={draft.channel}
            className="space-y-2 rounded-lg border border-card-border p-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">{draft.channelLabel}</h3>
              <Badge color="#0284c7">模擬</Badge>
            </div>
            <p className="text-xs text-muted">建議時段：{draft.bestTime}</p>
            {draft.variants.map((variant) => (
              <div key={variant.label} className="rounded-md bg-brand-50 p-2.5">
                <p className="text-xs font-semibold text-brand-800">
                  版本 {variant.label}：{variant.hook}
                </p>
                <p className="mt-1 whitespace-pre-line text-xs">{variant.body}</p>
              </div>
            ))}
            <p className="break-all text-[11px] text-muted">{draft.trackedUrl}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
