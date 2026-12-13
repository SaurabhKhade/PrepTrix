import { useLiveQuery } from "dexie-react-hooks";
import { db } from "./db";
import type { AppSettings } from "./types";

export const DEFAULT_SETTINGS: AppSettings = {
  enabledMetrics: [],
};

export function useSettings() {
  const settings = useLiveQuery(async () => {
    const record = await db.meta.get("appSettings");
    if (record) return JSON.parse(record.value) as AppSettings;
    return DEFAULT_SETTINGS;
  }, [], DEFAULT_SETTINGS);

  const updateSettings = async (updates: Partial<AppSettings>) => {
    const current = await db.meta.get("appSettings");
    const currentSettings = current ? JSON.parse(current.value) : DEFAULT_SETTINGS;
    const newSettings = { ...currentSettings, ...updates };
    await db.meta.put({ key: "appSettings", value: JSON.stringify(newSettings) });
  };

  return { settings: settings || DEFAULT_SETTINGS, updateSettings };
}