"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  createTag,
  updateTag,
  deleteTag,
} from "@/app/actions/tags";
import { PRESET_TAG_COLORS } from "@/lib/tags/colors";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { Badge } from "@/components/ui/Badge";
import { Pencil, Trash2, Plus } from "lucide-react";
import type { Tag } from "@/types/database";
import { cn } from "@/lib/utils";

interface TagManagerModalProps {
  open: boolean;
  onClose: () => void;
  tags: Tag[];
}

export function TagManagerModal({ open, onClose, tags }: TagManagerModalProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [newName, setNewName] = useState("");
  const [newColor, setNewColor] = useState(PRESET_TAG_COLORS[0]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editColor, setEditColor] = useState(PRESET_TAG_COLORS[0]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setError(null);
    startTransition(async () => {
      try {
        await createTag({ name: newName.trim(), color: newColor });
        setNewName("");
        setNewColor(PRESET_TAG_COLORS[0]);
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "建立失敗");
      }
    });
  };

  const startEdit = (tag: Tag) => {
    setEditingId(tag.id);
    setEditName(tag.name);
    setEditColor(tag.color);
    setError(null);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditName("");
  };

  const handleUpdate = (id: string) => {
    if (!editName.trim()) return;
    setError(null);
    startTransition(async () => {
      try {
        await updateTag(id, { name: editName.trim(), color: editColor });
        setEditingId(null);
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "更新失敗");
      }
    });
  };

  const handleDelete = (tag: Tag) => {
    if (!confirm(`確定刪除標籤「${tag.name}」？已套用的名單將移除該標籤。`)) {
      return;
    }
    startTransition(async () => {
      try {
        await deleteTag(tag.id);
        if (editingId === tag.id) cancelEdit();
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "刪除失敗");
      }
    });
  };

  return (
    <Modal open={open} onClose={onClose} title="管理標籤" className="max-w-md">
      <form onSubmit={handleCreate} className="mb-5 space-y-3 border-b border-card-border pb-5">
        <p className="text-xs font-medium text-muted">新增標籤</p>
        <div className="flex gap-2">
          <Input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="例：排球場館"
            className="flex-1"
          />
          <Button type="submit" size="sm" disabled={pending || !newName.trim()}>
            <Plus className="h-3.5 w-3.5" />
            新增
          </Button>
        </div>
        <ColorPicker value={newColor} onChange={setNewColor} />
      </form>

      <div className="space-y-2">
        <p className="text-xs font-medium text-muted">
          現有標籤（{tags.length}）
        </p>
        {tags.length === 0 ? (
          <p className="py-4 text-center text-sm text-muted">尚無標籤</p>
        ) : (
          tags.map((tag) => (
            <div
              key={tag.id}
              className="rounded-lg border border-card-border bg-background p-3"
            >
              {editingId === tag.id ? (
                <div className="space-y-2">
                  <Input
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                  />
                  <ColorPicker value={editColor} onChange={setEditColor} />
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      onClick={() => handleUpdate(tag.id)}
                      disabled={pending}
                    >
                      儲存
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={cancelEdit}
                    >
                      取消
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-2">
                  <Badge color={tag.color}>#{tag.name}</Badge>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => startEdit(tag)}
                      className="rounded p-1 text-muted hover:text-brand-500"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(tag)}
                      disabled={pending}
                      className="rounded p-1 text-muted hover:text-red-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {error && <p className="mt-3 text-sm text-red-400">{error}</p>}
    </Modal>
  );
}

function ColorPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (c: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {PRESET_TAG_COLORS.map((color) => (
        <button
          key={color}
          type="button"
          onClick={() => onChange(color)}
          className={cn(
            "h-6 w-6 rounded-full border-2 transition-transform hover:scale-110",
            value === color ? "border-white scale-110" : "border-transparent"
          )}
          style={{ backgroundColor: color }}
          title={color}
        />
      ))}
    </div>
  );
}
