import {
  DEFAULT_STALE_THRESHOLDS,
  mergeStaleThresholds,
  type StaleThresholds,
} from "@/lib/crm/stale-config";
import {
  APP_SETTING_KEYS,
  getAppSetting,
  setAppSetting,
} from "@/lib/data/app-settings-store";
import { readLocalStore, writeLocalStore } from "@/lib/data/local-store";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import {
  toPushStatus,
  type WeeklyReportPushLog,
  type WeeklyReportPushSource,
  type WeeklyReportPushStatus,
} from "@/lib/reports/push-log";

async function getLocalStaleThresholds(): Promise<StaleThresholds> {
  const store = await readLocalStore();
  return mergeStaleThresholds(store.settings?.stale_thresholds);
}

async function saveLocalStaleThresholds(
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

async function getLocalPushLog(): Promise<WeeklyReportPushLog | undefined> {
  const store = await readLocalStore();
  return store.settings?.weekly_report_push;
}

async function saveLocalPushLog(log: WeeklyReportPushLog): Promise<void> {
  const store = await readLocalStore();
  store.settings = {
    ...store.settings,
    weekly_report_push: {
      ...store.settings?.weekly_report_push,
      ...log,
    },
  };
  await writeLocalStore(store);
}

export async function getStaleThresholds(): Promise<StaleThresholds> {
  if (!isSupabaseConfigured()) {
    return getLocalStaleThresholds();
  }

  const stored = await getAppSetting<Partial<StaleThresholds>>(
    APP_SETTING_KEYS.staleThresholds,
    {}
  );
  return mergeStaleThresholds(stored);
}

export async function saveStaleThresholds(
  partial: Partial<StaleThresholds>
): Promise<StaleThresholds> {
  const current = await getStaleThresholds();
  const next = mergeStaleThresholds({ ...current, ...partial, converted: null });

  if (isSupabaseConfigured()) {
    await setAppSetting(APP_SETTING_KEYS.staleThresholds, {
      initial_contact: next.initial_contact,
      pain_point: next.pain_point,
      trial: next.trial,
    });
  } else {
    await saveLocalStaleThresholds(partial);
  }

  return next;
}

export async function getWeeklyReportPushStatus(): Promise<WeeklyReportPushStatus> {
  if (!isSupabaseConfigured()) {
    return toPushStatus(await getLocalPushLog());
  }

  const log = await getAppSetting<WeeklyReportPushLog>(
    APP_SETTING_KEYS.weeklyReportPush,
    {}
  );
  return toPushStatus(log);
}

export async function recordWeeklyReportPushSuccess(
  source: WeeklyReportPushSource
): Promise<void> {
  const patch: WeeklyReportPushLog = {
    last_success_at: new Date().toISOString(),
    last_success_source: source,
  };

  if (isSupabaseConfigured()) {
    const current = await getAppSetting<WeeklyReportPushLog>(
      APP_SETTING_KEYS.weeklyReportPush,
      {}
    );
    await setAppSetting(APP_SETTING_KEYS.weeklyReportPush, {
      ...current,
      ...patch,
    });
  } else {
    await saveLocalPushLog(patch);
  }
}

export async function recordWeeklyReportPushFailure(
  source: WeeklyReportPushSource,
  error: string
): Promise<void> {
  const patch: WeeklyReportPushLog = {
    last_failure_at: new Date().toISOString(),
    last_failure_error: error,
    last_failure_source: source,
  };

  if (isSupabaseConfigured()) {
    const current = await getAppSetting<WeeklyReportPushLog>(
      APP_SETTING_KEYS.weeklyReportPush,
      {}
    );
    await setAppSetting(APP_SETTING_KEYS.weeklyReportPush, {
      ...current,
      ...patch,
    });
  } else {
    await saveLocalPushLog(patch);
  }
}

export { DEFAULT_STALE_THRESHOLDS };
