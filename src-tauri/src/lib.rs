use std::fs;
use std::path::Path;

use tauri::ipc::Response;
use tauri_plugin_sql::{Migration, MigrationKind};

pub const DB_URL: &str = "sqlite:nutrigest.db";

const BACKUP_PREFIX: &str = "nutrigest-";
const BACKUP_SUFFIX: &str = ".db";

fn migrations() -> Vec<Migration> {
    vec![
        Migration {
            version: 1,
            description: "create_initial_tables",
            sql: include_str!("../migrations/001_init.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 2,
            description: "import_bedca_foods",
            sql: include_str!("../migrations/002_bedca.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 3,
            description: "allow_custom_restrictions_and_diet_items",
            sql: include_str!("../migrations/003_custom_entries.sql"),
            kind: MigrationKind::Up,
        },
    ]
}

#[tauri::command]
fn save_file(path: String, contents: Vec<u8>, open: bool) -> Result<(), String> {
    fs::write(&path, contents).map_err(|e| e.to_string())?;
    if open {
        tauri_plugin_opener::open_path(&path, None::<&str>).map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[tauri::command]
fn read_file(path: String) -> Result<Response, String> {
    fs::read(&path).map(Response::new).map_err(|e| e.to_string())
}

#[tauri::command]
fn folder_exists(path: String) -> bool {
    Path::new(&path).is_dir()
}

#[tauri::command]
fn prune_backups(folder: String, keep: usize) -> Result<(), String> {
    let mut backups: Vec<_> = fs::read_dir(&folder)
        .map_err(|e| e.to_string())?
        .filter_map(|entry| entry.ok())
        .map(|entry| entry.path())
        .filter(|path| {
            path.file_name()
                .and_then(|n| n.to_str())
                .is_some_and(|n| n.starts_with(BACKUP_PREFIX) && n.ends_with(BACKUP_SUFFIX))
        })
        .collect();
    backups.sort();
    let excess = backups.len().saturating_sub(keep);
    for path in backups.into_iter().take(excess) {
        fs::remove_file(path).map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(
            tauri_plugin_sql::Builder::new()
                .add_migrations(DB_URL, migrations())
                .build(),
        )
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            save_file,
            read_file,
            folder_exists,
            prune_backups
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
