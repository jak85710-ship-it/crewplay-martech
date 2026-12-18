import { Badge } from "@/components/ui/Badge";
import { STAGES } from "@/lib/ai-acquisition/stages";

export function StageOverview() {
  return (
    <section className="space-y-3">
      <div>
        <h2 className="text-lg font-semibold">完整流程與各階段 AI 角色</h2>
        <p className="text-sm text-muted">
          標示「核心」的階段是實驗版優先實作並可實際操作；「輕量」為簡化示範。
        </p>
      </div>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {STAGES.map((stage) => (
          <article
            key={stage.id}
            className="rounded-xl border border-card-border bg-card p-4 shadow-sm"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-semibold">
                <span className="mr-2 text-brand-500">{stage.order}</span>
                {stage.name}
              </h3>
              <div className="flex gap-1.5">
                <Badge color={stage.scope === "core" ? "#0284c7" : "#64748b"}>
                  {stage.scope === "core" ? "核心" : "輕量"}
                </Badge>
                <Badge color="#163356">{stage.priority}</Badge>
              </div>
            </div>
            <p className="mt-2 text-sm">{stage.aiRole}</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {stage.techniques.map((tech) => (
                <span
                  key={tech}
                  className="rounded-md bg-brand-50 px-2 py-0.5 text-xs text-brand-800"
                >
                  {tech}
                </span>
              ))}
            </div>
            <dl className="mt-3 space-y-1 text-xs text-muted">
              <div>
                <dt className="inline font-medium text-foreground">實驗版：</dt>
                <dd className="inline">{stage.mvpImplementation}</dd>
              </div>
              <div>
                <dt className="inline font-medium text-foreground">下一步：</dt>
                <dd className="inline">{stage.futureWork}</dd>
              </div>
            </dl>
          </article>
        ))}
      </div>
    </section>
  );
}
