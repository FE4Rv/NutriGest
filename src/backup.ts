import { getDb } from "./db";
import { folderExists, pruneBackups } from "./files";
import { getSettings, saveSettings } from "./settings";
import { todayIso } from "./dates";

const KEEP_BACKUPS = 30;

const pad = (n: number) => String(n).padStart(2, "0");

function stamp(d = new Date()): string {
  return `${todayIso()}_${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
}

function nowIso(d = new Date()): string {
  return `${todayIso()}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export async function runBackup(folder: string): Promise<void> {
  if (!(await folderExists(folder))) {
    throw new Error("No se encuentra la carpeta de copias. ¿Está conectado el disco o el USB?");
  }
  const separator = folder.includes("/") && !folder.includes("\\") ? "/" : "\\";
  const target = `${folder.replace(/[\\/]+$/, "")}${separator}nutrigest-${stamp()}.db`;
  const db = await getDb();
  await db.execute("VACUUM INTO $1", [target]);
  await pruneBackups(folder, KEEP_BACKUPS);
  await saveSettings({ last_backup_at: nowIso() });
}

export async function autoBackup(): Promise<void> {
  const settings = await getSettings();
  if (!settings.backup_folder) return;
  if (settings.last_backup_at.slice(0, 10) === todayIso()) return;
  await runBackup(settings.backup_folder);
}
