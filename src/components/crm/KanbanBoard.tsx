"use client";

import { useEffect, useState, useTransition } from "react";
import { updateLeadStage } from "@/app/actions/leads";
import { LeadCard } from "@/components/crm/LeadCard";
import { LEAD_STAGES, type Lead, type LeadStage } from "@/types/database";
import type { StaleThresholds } from "@/lib/crm/stale-config";
import { cn } from "@/lib/utils";

interface KanbanBoardProps {
  leads: Lead[];
  thresholds: StaleThresholds;
  onEditLead: (lead: Lead) => void;
}

const stageColors: Record<string, string> = {
  initial_contact: "border-t-brand-500",
  pain_point: "border-t-brand-800",
  trial: "border-t-brand-600",
  converted: "border-t-green-500",
};

export function KanbanBoard({ leads, thresholds, onEditLead }: KanbanBoardProps) {
  const [localLeads, setLocalLeads] = useState(leads);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<LeadStage | null>(null);
  const [, startTransition] = useTransition();

  useEffect(() => {
    if (!draggingId) setLocalLeads(leads);
  }, [leads, draggingId]);

  const handleDragStart = (leadId: string) => {
    setDraggingId(leadId);
  };

  const handleDragEnd = () => {
    setDraggingId(null);
    setDropTarget(null);
  };

  const handleDrop = (stage: LeadStage) => {
    if (!draggingId) return;
    const lead = localLeads.find((l) => l.id === draggingId);
    if (!lead || lead.stage === stage) {
      handleDragEnd();
      return;
    }

    setLocalLeads((prev) =>
      prev.map((l) =>
        l.id === draggingId
          ? {
              ...l,
              stage,
              stage_changed_at: new Date().toISOString(),
            }
          : l
      )
    );

    startTransition(async () => {
      await updateLeadStage(draggingId, stage);
    });

    handleDragEnd();
  };

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
      {LEAD_STAGES.map((stage) => {
        const stageLeads = localLeads.filter((l) => l.stage === stage.value);
        const isDropTarget = dropTarget === stage.value;

        return (
          <div
            key={stage.value}
            className={cn(
              `flex flex-col rounded-xl border border-card-border border-t-4 bg-card ${stageColors[stage.value]}`,
              isDropTarget && "ring-2 ring-brand-500/50"
            )}
            onDragOver={(e) => {
              e.preventDefault();
              setDropTarget(stage.value);
            }}
            onDragLeave={() => setDropTarget(null)}
            onDrop={(e) => {
              e.preventDefault();
              handleDrop(stage.value);
            }}
          >
            <div className="border-b border-card-border px-4 py-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">{stage.label}</h3>
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-100 px-1.5 text-xs text-brand-700">
                  {stageLeads.length}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-muted">{stage.description}</p>
            </div>

            <div className="flex min-h-[200px] flex-1 flex-col gap-2 p-3">
              {stageLeads.length === 0 ? (
                <p className="py-8 text-center text-xs text-muted">
                  {isDropTarget ? "放開以移入" : "尚無名單"}
                </p>
              ) : (
                stageLeads.map((lead) => (
                  <div
                    key={lead.id}
                    draggable
                    onDragStart={() => handleDragStart(lead.id)}
                    onDragEnd={handleDragEnd}
                    className={cn(
                      "cursor-grab active:cursor-grabbing",
                      draggingId === lead.id && "opacity-40"
                    )}
                  >
                    <LeadCard
                      lead={lead}
                      thresholds={thresholds}
                      onClick={() => onEditLead(lead)}
                    />
                  </div>
                ))
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
