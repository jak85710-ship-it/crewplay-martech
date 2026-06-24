"use client";

import { useMemo, useState } from "react";
import { KanbanBoard } from "@/components/crm/KanbanBoard";
import { LeadFormModal } from "@/components/crm/LeadFormModal";
import { LeadFilters, filterLeads } from "@/components/crm/LeadFilters";
import { TagManagerModal } from "@/components/crm/TagManagerModal";
import { StaleLeadsAlert } from "@/components/crm/StaleLeadsAlert";
import { StaleSettingsModal } from "@/components/crm/StaleSettingsModal";
import { Button } from "@/components/ui/Button";
import { Plus, Download, Tags, Settings2 } from "lucide-react";
import type { StaleThresholds } from "@/lib/crm/stale-config";
import { exportLeadsCsv } from "@/lib/export/leads";
import type { AarPost, Lead, LeadStage, Tag } from "@/types/database";

interface CrmPageClientProps {
  initialLeads: Lead[];
  tags: Tag[];
  aarPosts: AarPost[];
  staleThresholds: StaleThresholds;
}

export function CrmPageClient({
  initialLeads,
  tags,
  aarPosts,
  staleThresholds,
}: CrmPageClientProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<Lead | null>(null);
  const [activeTagId, setActiveTagId] = useState<string | null>(null);
  const [activeStage, setActiveStage] = useState<LeadStage | null>(null);
  const [search, setSearch] = useState("");
  const [tagModalOpen, setTagModalOpen] = useState(false);
  const [staleModalOpen, setStaleModalOpen] = useState(false);

  const filteredLeads = useMemo(
    () =>
      filterLeads(initialLeads, {
        tagId: activeTagId,
        stage: activeStage,
        search,
      }),
    [initialLeads, activeTagId, activeStage, search]
  );

  const openCreate = () => {
    setEditingLead(null);
    setModalOpen(true);
  };

  const openEdit = (lead: Lead) => {
    setEditingLead(lead);
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingLead(null);
  };

  const clearFilters = () => {
    setActiveTagId(null);
    setActiveStage(null);
    setSearch("");
  };

  return (
    <>
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">名單漏斗</h1>
          <p className="mt-1 text-sm text-muted">
            追蹤 FB/IG 私訊潛在客戶 · 拖曳卡片可改變階段
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => setStaleModalOpen(true)}>
            <Settings2 className="h-4 w-4" />
            提醒門檻
          </Button>
          <Button variant="secondary" onClick={() => setTagModalOpen(true)}>
            <Tags className="h-4 w-4" />
            管理標籤
          </Button>
          <Button
            variant="secondary"
            onClick={() => exportLeadsCsv(filteredLeads, aarPosts)}
            disabled={filteredLeads.length === 0}
          >
            <Download className="h-4 w-4" />
            匯出 CSV
          </Button>
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            新增名單
          </Button>
        </div>
      </header>

      <StaleLeadsAlert leads={initialLeads} thresholds={staleThresholds} />

      <LeadFilters
        tags={tags}
        activeTagId={activeTagId}
        activeStage={activeStage}
        search={search}
        totalCount={initialLeads.length}
        filteredCount={filteredLeads.length}
        onTagChange={setActiveTagId}
        onStageChange={setActiveStage}
        onSearchChange={setSearch}
        onClear={clearFilters}
      />

      {filteredLeads.length === 0 ? (
        <div className="rounded-xl border border-card-border bg-card py-16 text-center text-muted">
          沒有符合條件的名單
          <button
            type="button"
            onClick={clearFilters}
            className="ml-2 text-brand-500 hover:underline"
          >
            清除篩選
          </button>
        </div>
      ) : (
        <KanbanBoard
          leads={filteredLeads}
          thresholds={staleThresholds}
          onEditLead={openEdit}
        />
      )}

      <LeadFormModal
        open={modalOpen}
        onClose={closeModal}
        lead={editingLead}
        tags={tags}
        aarPosts={aarPosts}
      />

      <StaleSettingsModal
        open={staleModalOpen}
        onClose={() => setStaleModalOpen(false)}
        thresholds={staleThresholds}
      />

      <TagManagerModal
        open={tagModalOpen}
        onClose={() => setTagModalOpen(false)}
        tags={tags}
      />
    </>
  );
}
