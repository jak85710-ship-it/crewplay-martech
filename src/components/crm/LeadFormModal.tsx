"use client";

import { useEffect, useState, useTransition } from "react";
import { createLead, updateLead, deleteLead } from "@/app/actions/leads";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select, Textarea } from "@/components/ui/Field";
import { Badge } from "@/components/ui/Badge";
import {
  LEAD_SOURCES,
  LEAD_STAGES,
  type AarPost,
  type Lead,
  type Tag,
} from "@/types/database";

interface LeadFormModalProps {
  open: boolean;
  onClose: () => void;
  lead?: Lead | null;
  tags: Tag[];
  aarPosts: AarPost[];
}

export function LeadFormModal({
  open,
  onClose,
  lead,
  tags,
  aarPosts,
}: LeadFormModalProps) {
  const isEdit = Boolean(lead);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [selectedTags, setSelectedTags] = useState<string[]>(
    lead?.tags?.map((t) => t.id) ?? []
  );

  useEffect(() => {
    if (open) {
      setSelectedTags(lead?.tags?.map((t) => t.id) ?? []);
      setError(null);
    }
  }, [open, lead]);

  const toggleTag = (tagId: string) => {
    setSelectedTags((prev) =>
      prev.includes(tagId)
        ? prev.filter((id) => id !== tagId)
        : [...prev, tagId]
    );
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const fd = new FormData(e.currentTarget);

    const payload = {
      name: fd.get("name") as string,
      contact: (fd.get("contact") as string) || undefined,
      source: fd.get("source") as Lead["source"],
      stage: fd.get("stage") as Lead["stage"],
      notes: (fd.get("notes") as string) || undefined,
      source_post_id: (fd.get("source_post_id") as string) || null,
      tag_ids: selectedTags,
    };

    startTransition(async () => {
      try {
        if (isEdit && lead) {
          await updateLead(lead.id, payload);
        } else {
          await createLead(payload);
        }
        onClose();
      } catch (err) {
        setError(err instanceof Error ? err.message : "操作失敗");
      }
    });
  };

  const handleDelete = () => {
    if (!lead || !confirm("確定要刪除此名單？")) return;
    startTransition(async () => {
      try {
        await deleteLead(lead.id);
        onClose();
      } catch (err) {
        setError(err instanceof Error ? err.message : "刪除失敗");
      }
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? "編輯名單" : "新增名單"}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="姓名 / 名稱 *">
          <Input
            name="name"
            required
            defaultValue={lead?.name ?? ""}
            placeholder="王大明 / XX羽球館"
          />
        </Field>

        <Field label="聯絡方式">
          <Input
            name="contact"
            defaultValue={lead?.contact ?? ""}
            placeholder="FB 私訊、IG、LINE、電話"
          />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="來源">
            <Select name="source" defaultValue={lead?.source ?? "facebook"}>
              {LEAD_SOURCES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="階段">
            <Select name="stage" defaultValue={lead?.stage ?? "initial_contact"}>
              {LEAD_STAGES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <Field label="來源 AAR 貼文">
          <Select
            name="source_post_id"
            defaultValue={lead?.source_post_id ?? ""}
          >
            <option value="">— 無關聯 —</option>
            {aarPosts.map((post) => (
              <option key={post.id} value={post.id}>
                {post.title} ({post.leads_generated} 名單)
              </option>
            ))}
          </Select>
        </Field>

        <Field label="備註">
          <Textarea
            name="notes"
            defaultValue={lead?.notes ?? ""}
            placeholder="痛點、追蹤事項..."
          />
        </Field>

        <div>
          <p className="mb-2 text-xs font-medium text-muted">標籤</p>
          <div className="flex flex-wrap gap-2">
            {tags.map((tag) => (
              <button
                key={tag.id}
                type="button"
                onClick={() => toggleTag(tag.id)}
                className="transition-opacity"
              >
                <Badge
                  color={tag.color}
                  className={
                    selectedTags.includes(tag.id)
                      ? "ring-2 ring-brand-500"
                      : "opacity-50"
                  }
                >
                  #{tag.name}
                </Badge>
              </button>
            ))}
          </div>
        </div>

        {error && <p className="text-sm text-red-400">{error}</p>}

        <div className="flex items-center justify-between gap-3 pt-2">
          {isEdit ? (
            <Button
              type="button"
              variant="danger"
              size="sm"
              onClick={handleDelete}
              disabled={pending}
            >
              刪除
            </Button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <Button type="button" variant="secondary" onClick={onClose}>
              取消
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "儲存中..." : isEdit ? "更新" : "新增"}
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
