"use client";

import { useState } from "react";
import { AarPostTable } from "@/components/aar/AarPostTable";
import { AarFormModal } from "@/components/aar/AarFormModal";
import { AarConversionChart } from "@/components/aar/AarConversionChart";
import { AarReachChart } from "@/components/aar/AarReachChart";
import { Button } from "@/components/ui/Button";
import { Plus, Download } from "lucide-react";
import { exportAarPostsCsv } from "@/lib/export/leads";
import type { AarPost, Lead } from "@/types/database";

interface AarPageClientProps {
  posts: AarPost[];
  leads: Lead[];
}

export function AarPageClient({ posts, leads }: AarPageClientProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<AarPost | null>(null);

  const totalLeads = posts.reduce((sum, p) => sum + p.leads_generated, 0);
  const avgLeadsPerPost =
    posts.length > 0 ? (totalLeads / posts.length).toFixed(1) : "0";

  const openCreate = () => {
    setEditingPost(null);
    setModalOpen(true);
  };

  const openEdit = (post: AarPost) => {
    setEditingPost(post);
    setModalOpen(true);
  };

  return (
    <>
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">AAR 貼文成效</h1>
          <p className="mt-1 text-sm text-muted">
            After Action Review — 檢討每篇社群貼文的轉換成效
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="secondary"
            onClick={() => exportAarPostsCsv(posts)}
            disabled={posts.length === 0}
          >
            <Download className="h-4 w-4" />
            匯出 CSV
          </Button>
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            新增 AAR 紀錄
          </Button>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-card-border bg-card p-4">
          <p className="text-sm text-muted">貼文總數</p>
          <p className="text-2xl font-bold">{posts.length}</p>
        </div>
        <div className="rounded-xl border border-card-border bg-card p-4">
          <p className="text-sm text-muted">AAR 紀錄名單</p>
          <p className="text-2xl font-bold text-brand-500">
            {totalLeads}
          </p>
        </div>
        <div className="rounded-xl border border-card-border bg-card p-4">
          <p className="text-sm text-muted">平均每篇名單數</p>
          <p className="text-2xl font-bold">{avgLeadsPerPost}</p>
        </div>
      </div>

      <AarReachChart posts={posts} />

      <AarConversionChart posts={posts} leads={leads} />

      <AarPostTable posts={posts} onEdit={openEdit} />

      <AarFormModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingPost(null);
        }}
        post={editingPost}
      />
    </>
  );
}
