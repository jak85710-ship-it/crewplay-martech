"use client";

import { useTransition } from "react";
import { updateStaleThresholds } from "@/app/actions/settings";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { LEAD_STAGES } from "@/types/database";
import type { StaleThresholds } from "@/lib/crm/stale-config";

interface StaleSettingsModalProps {
  open: boolean;
  onClose: () => void;
  thresholds: StaleThresholds;
}

const EDITABLE_STAGES = LEAD_STAGES.filter((s) => s.value !== "converted");

export function StaleSettingsModal({
  open,
  onClose,
  thresholds,
}: StaleSettingsModalProps) {
  const [pending, startTransition] = useTransition();

  return (
    <Modal open={open} onClose={onClose} title="停留天數提醒設定">
      <form
        action={(formData) => {
          startTransition(async () => {
            const result = await updateStaleThresholds(formData);
            if (result.error) {
              alert(result.error);
              return;
            }
            onClose();
          });
        }}
        className="space-y-4"
      >
        <p className="text-sm text-muted">
          名單在同一階段超過設定天數未推進時，會在 Kanban 與首頁標示提醒。
        </p>

        {EDITABLE_STAGES.map((stage) => (
          <Field key={stage.value} label={`${stage.label}（天）`}>
            <Input
              name={stage.value}
              type="number"
              min={1}
              max={365}
              defaultValue={thresholds[stage.value] ?? 7}
              required
            />
          </Field>
        ))}

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            取消
          </Button>
          <Button type="submit" disabled={pending}>
            {pending ? "儲存中..." : "儲存設定"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
