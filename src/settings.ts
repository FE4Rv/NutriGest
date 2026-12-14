import { getDb } from "./db";

export type AppSettings = {
  nutritionist_name: string;
  nutritionist_phone: string;
  logo_data_url: string;
  backup_folder: string;
  last_backup_at: string;
};

const DEFAULTS: AppSettings = {
  nutritionist_name: "",
  nutritionist_phone: "",
  logo_data_url: "",
  backup_folder: "",
  last_backup_at: "",
};

export async function getSettings(): Promise<AppSettings> {
  const db = await getDb();
  const rows = await db.select<{ key: string; value: string | null }[]>("SELECT key, value FROM settings");
  const result = { ...DEFAULTS };
  for (const { key, value } of rows) {
    if (key in result) result[key as keyof AppSettings] = value ?? "";
  }
  return result;
}

export async function saveSettings(values: Partial<AppSettings>): Promise<void> {
  const db = await getDb();
  for (const [key, value] of Object.entries(values)) {
    await db.execute(
      "INSERT INTO settings (key, value) VALUES ($1, $2) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
      [key, (value ?? "").trim()],
    );
  }
}
