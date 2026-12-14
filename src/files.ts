import { invoke } from "@tauri-apps/api/core";

export const saveFile = (path: string, bytes: Uint8Array, open: boolean) =>
  invoke<void>("save_file", { path, contents: Array.from(bytes), open });

export const readFile = (path: string) => invoke<ArrayBuffer>("read_file", { path });

export const folderExists = (path: string) => invoke<boolean>("folder_exists", { path });

export const pruneBackups = (folder: string, keep: number) => invoke<void>("prune_backups", { folder, keep });

export function bytesToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

export function safeFileName(name: string): string {
  return name.replace(/[<>:"/\\|?*]+/g, "").replace(/\s+/g, " ").trim();
}
