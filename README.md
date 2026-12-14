# Nutri Gestión

Desktop app for a nutritionist's practice: patients, appointments, measurements, recipes and weekly diet plans exported to PDF. Runs locally on Windows with no server.

## Stack

Tauri 2 · React · TypeScript · Vite · SQLite (`tauri-plugin-sql`)

## Development

```bash
npm install
npm run tauri dev
```

## Windows installer

```bash
npm run tauri build
```

The installer is written to `src-tauri/target/release/bundle/nsis/`.

## Food data

Nutritional values come from AESAN/BEDCA Base de Datos Española de Composición de Alimentos v1.0 (2010).
