import {
  DEFAULT_STALE_THRESHOLDS,
  mergeStaleThresholds,
  type StaleThresholds,
} from "@/lib/crm/stale-config";
import { readLocalStore, writeLocalStore } from "@/lib/data/local-store";
import {
  toPushStatus,
  type WeeklyReportPushSource,
  type WeeklyReportPushStatus,
} from "@/lib/reports/push-log";

export async function getStaleThresholds(): Promise<StaleThresholds> {
  const store = await readLocalStore();
  return mergeStaleThresholds(store.settings?.stale_thresholds);
}

export async function saveStaleThresholds(
  partial: Partial<StaleThresholds>
): Promise<StaleThresholds> {
  const store = await readLocalStore();
  const next = mergeStaleThresholds({
    ...store.settings?.stale_thresholds,
    ...partial,
    converted: null,
  });

  store.settings = {
    ...store.settings,
    stale_thresholds: {
      initial_contact: next.initial_contact,
      pain_point: next.pain_point,
      trial: next.trial,
      converted: null,
    },
  };

  await writeLocalStore(store);
  return next;
}

export async function getWeeklyReportPushStatus(): Promise<WeeklyReportPushStatus> {
  const store = await readLocalStore();
  return toPushStatus(store.settings?.weekly_report_push);
}

export async function recordWeeklyReportPushSuccess(
  source: WeeklyReportPushSource
): Promise<void> {
  const store = await readLocalStore();
  store.settings = {
    ...store.settings,
    weekly_report_push: {
      ...store.settings?.weekly_report_push,
      last_success_at: new Date().toISOString(),
      last_success_source: source,
    },
  };
  await writeLocalStore(store);
}

export async function recordWeeklyReportPushFailure(
  source: WeeklyReportPushSource,
  error: string
): Promise<void> {
  const store = await readLocalStore();
  store.settings = {
    ...store.settings,
    weekly_report_push: {
      ...store.settings?.weekly_report_push,
      last_failure_at: new Date().toISOString(),
      last_failure_error: error,
      last_failure_source: source,
    },
  };
  await writeLocalStore(store);
}

export { DEFAULT_STALE_THRESHOLDS };
