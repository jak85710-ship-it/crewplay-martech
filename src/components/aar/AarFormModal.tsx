"use client";

import { useState, useTransition } from "react";
import { createAarPost, updateAarPost, deleteAarPost } from "@/app/actions/aar";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select, Textarea } from "@/components/ui/Field";
import { SOCIAL_PLATFORMS, type AarPost } from "@/types/database";

interface AarFormModalProps {
  open: boolean;
  onClose: () => void;
  post?: AarPost | null;
}

export function AarFormModal({ open, onClose, post }: AarFormModalProps) {
  const isEdit = Boolean(post);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const fd = new FormData(e.currentTarget);

    const payload = {
      title: fd.get("title") as string,
      platform: fd.get("platform") as AarPost["platform"],
      published_at: fd.get("published_at") as string,
      reach_target: fd.get("reach_target")
        ? Number(fd.get("reach_target"))
        : null,
      reach_actual: fd.get("reach_actual")
        ? Number(fd.get("reach_actual"))
        : null,
      leads_generated: Number(fd.get("leads_generated") || 0),
      aar_notes: (fd.get("aar_notes") as string) || null,
      post_url: (fd.get("post_url") as string) || null,
    };

    startTransition(async () => {
      try {
        if (isEdit && post) {
          await updateAarPost(post.id, payload);
        } else {
          await createAarPost(payload);
        }
        onClose();
      } catch (err) {
        setError(err instanceof Error ? err.message : "操作失敗");
      }
    });
  };

  const handleDelete = () => {
    if (!post || !confirm("確定要刪除此 AAR 紀錄？")) return;
    startTransition(async () => {
      try {
        await deleteAarPost(post.id);
        onClose();
      } catch (err) {
        setError(err instanceof Error ? err.message : "刪除失敗");
      }
    });
  };

  const today = new Date().toISOString().slice(0, 10);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? "編輯 AAR 紀錄" : "新增 AAR 紀錄"}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="貼文主題 *">
          <Input
            name="title"
            required
            defaultValue={post?.title ?? ""}
            placeholder="團主必看：週末空檔怎麼填？"
          />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="平台">
            <Select name="platform" defaultValue={post?.platform ?? "both"}>
              {SOCIAL_PLATFORMS.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="發布日期 *">
            <Input
              name="published_at"
              type="date"
              required
              defaultValue={post?.published_at?.slice(0, 10) ?? today}
            />
          </Field>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <Field label="觸及目標">
            <Input
              name="reach_target"
              type="number"
              min={0}
              defaultValue={post?.reach_target ?? ""}
            />
          </Field>
          <Field label="實際觸及">
            <Input
              name="reach_actual"
              type="number"
              min={0}
              defaultValue={post?.reach_actual ?? ""}
            />
          </Field>
          <Field label="獲取名單">
            <Input
              name="leads_generated"
              type="number"
              min={0}
              defaultValue={post?.leads_generated ?? 0}
            />
          </Field>
        </div>

        <Field label="貼文連結">
          <Input
            name="post_url"
            type="url"
            defaultValue={post?.post_url ?? ""}
            placeholder="https://..."
          />
        </Field>

        <Field label="AAR 優化筆記">
          <Textarea
            name="aar_notes"
            defaultValue={post?.aar_notes ?? ""}
            placeholder="下次怎麼做更好？"
          />
        </Field>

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
