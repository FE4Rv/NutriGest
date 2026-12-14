import { useCallback, useEffect, useState } from "react";
import ConfirmDialog from "../components/ConfirmDialog";
import {
  Condition,
  CONDITION_COLORS,
  CONDITION_ICONS,
  ConditionInput,
  countPatientsWithCondition,
  createCondition,
  deleteCondition,
  listConditions,
  updateCondition,
} from "../conditions";
import { open } from "@tauri-apps/plugin-dialog";
import { getSettings, saveSettings } from "../settings";
import { bytesToBase64, readFile } from "../files";
import { runBackup } from "../backup";
import { formatLongDate, parseIsoDate } from "../dates";

type Editing = { id: number | null } & ConditionInput;
type Profile = { nutritionist_name: string; nutritionist_phone: string };

const MAX_LOGO_BYTES = 1.5 * 1024 * 1024;

function ProfileCard() {
  const [values, setValues] = useState<Profile>({ nutritionist_name: "", nutritionist_phone: "" });
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    getSettings().then((s) =>
      setValues({ nutritionist_name: s.nutritionist_name, nutritionist_phone: s.nutritionist_phone }),
    );
  }, []);

  const update = (key: keyof Profile, value: string) => {
    setValues((v) => ({ ...v, [key]: value }));
    setSaved(false);
  };

  async function handleSave() {
    await saveSettings(values);
    setSaved(true);
  }

  return (
    <div className="card">
      <h2>👩‍⚕️ Tus datos</h2>
      <p className="hint">Salen en la cabecera y el pie del PDF de las dietas.</p>
      <div className="form-grid">
        <label>
          Nombre y apellidos
          <input
            className="big-input"
            value={values.nutritionist_name}
            onChange={(e) => update("nutritionist_name", e.target.value)}
            placeholder="Por ejemplo: Ana García López"
          />
        </label>
        <label>
          Teléfono
          <input
            className="big-input"
            type="tel"
            value={values.nutritionist_phone}
            onChange={(e) => update("nutritionist_phone", e.target.value)}
          />
        </label>
      </div>
      <div className="form-actions">
        <button className="btn btn-primary" onClick={handleSave}>
          Guardar
        </button>
        {saved && <span className="success">Guardado ✔</span>}
      </div>
    </div>
  );
}

function LogoCard() {
  const [logo, setLogo] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getSettings().then((s) => setLogo(s.logo_data_url));
  }, []);

  async function chooseLogo() {
    setError(null);
    const path = await open({
      multiple: false,
      directory: false,
      filters: [{ name: "Imagen", extensions: ["png", "jpg", "jpeg"] }],
    });
    if (typeof path !== "string") return;
    try {
      const bytes = await readFile(path);
      if (bytes.byteLength > MAX_LOGO_BYTES) {
        setError("La imagen es demasiado grande. Elige una de menos de 1,5 MB.");
        return;
      }
      const mime = /\.png$/i.test(path) ? "image/png" : "image/jpeg";
      const dataUrl = `data:${mime};base64,${bytesToBase64(bytes)}`;
      await saveSettings({ logo_data_url: dataUrl });
      setLogo(dataUrl);
    } catch (e) {
      setError(`No se pudo leer la imagen: ${String(e)}`);
    }
  }

  async function removeLogo() {
    await saveSettings({ logo_data_url: "" });
    setLogo("");
  }

  return (
    <div className="card">
      <h2>🖼️ Logo</h2>
      <p className="hint">Opcional. Sale a la izquierda de tu nombre en el PDF. Imagen PNG o JPG.</p>
      <div className="logo-row">
        <div className="logo-preview">{logo ? <img src={logo} alt="Logo" /> : <span className="muted">Sin logo</span>}</div>
        <div className="button-row no-margin">
          <button className="btn btn-secondary" onClick={chooseLogo}>
            {logo ? "Cambiar logo…" : "Elegir logo…"}
          </button>
          {logo && (
            <button className="btn btn-danger-outline" onClick={removeLogo}>
              Quitar logo
            </button>
          )}
        </div>
      </div>
      {error && <p className="error">{error}</p>}
    </div>
  );
}

function BackupCard() {
  const [folder, setFolder] = useState("");
  const [lastBackup, setLastBackup] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    () =>
      getSettings().then((s) => {
        setFolder(s.backup_folder);
        setLastBackup(s.last_backup_at);
      }),
    [],
  );

  useEffect(() => {
    load();
  }, [load]);

  async function backupNow(target = folder) {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      await runBackup(target);
      setMessage("Copia hecha ✔");
      await load();
    } catch (e) {
      setError(String(e).replace(/^Error: /, ""));
    } finally {
      setBusy(false);
    }
  }

  async function chooseFolder() {
    const path = await open({ directory: true, multiple: false });
    if (typeof path !== "string") return;
    await saveSettings({ backup_folder: path });
    setFolder(path);
    await backupNow(path);
  }

  const lastText = lastBackup
    ? `${formatLongDate(parseIsoDate(lastBackup))} a las ${lastBackup.slice(11, 16)}`
    : "todavía ninguna";

  return (
    <div className="card">
      <h2>💾 Copias de seguridad</h2>
      <p className="hint">
        Cada día, al abrir el programa, se guarda una copia de todos tus datos en la carpeta que elijas. Se guardan las
        30 últimas. Lo mejor es elegir una carpeta de un USB, un disco externo, o una carpeta de Google Drive o
        OneDrive.
      </p>
      <div className="backup-folder">
        <span className="field-label">Carpeta</span>
        <code>{folder || "No has elegido ninguna carpeta todavía"}</code>
      </div>
      <p className="muted">Última copia: {lastText}</p>
      <div className="button-row no-margin">
        <button className="btn btn-secondary" onClick={chooseFolder} disabled={busy}>
          {folder ? "Cambiar carpeta…" : "Elegir carpeta…"}
        </button>
        {folder && (
          <button className="btn btn-primary" onClick={() => backupNow()} disabled={busy}>
            {busy ? "Haciendo copia…" : "Hacer una copia ahora"}
          </button>
        )}
      </div>
      {message && <p className="success">{message}</p>}
      {error && <p className="error">{error}</p>}
    </div>
  );
}

function ConditionEditor({
  value,
  onChange,
  onSave,
  onCancel,
}: {
  value: Editing;
  onChange: (v: Editing) => void;
  onSave: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="condition-editor">
      <label>
        Nombre
        <input
          className="big-input"
          value={value.name}
          onChange={(e) => onChange({ ...value, name: e.target.value })}
          autoFocus
          placeholder="Por ejemplo: Hipotiroidismo"
        />
      </label>
      <div>
        <span className="field-label">Icono</span>
        <div className="icon-grid">
          {CONDITION_ICONS.map((icon) => (
            <button
              key={icon}
              type="button"
              className={value.icon === icon ? "active" : ""}
              onClick={() => onChange({ ...value, icon })}
            >
              {icon}
            </button>
          ))}
        </div>
      </div>
      <div>
        <span className="field-label">Color</span>
        <div className="color-row">
          {CONDITION_COLORS.map((color) => (
            <button
              key={color}
              type="button"
              className={value.color === color ? "swatch active" : "swatch"}
              style={{ background: color }}
              onClick={() => onChange({ ...value, color })}
              aria-label={`Color ${color}`}
            />
          ))}
        </div>
      </div>
      <div className="form-actions">
        <button className="btn btn-primary" onClick={onSave} disabled={value.name.trim() === ""}>
          Guardar
        </button>
        <button className="btn btn-secondary" onClick={onCancel}>
          Cancelar
        </button>
      </div>
    </div>
  );
}

function ConditionsCard() {
  const [conditions, setConditions] = useState<Condition[]>([]);
  const [editing, setEditing] = useState<Editing | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<{ condition: Condition; patients: number } | null>(null);

  const load = useCallback(() => listConditions().then(setConditions), []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleSave() {
    if (!editing) return;
    const { id, ...input } = editing;
    try {
      if (id === null) await createCondition(input);
      else await updateCondition(id, input);
      setEditing(null);
      setError(null);
      await load();
    } catch (e) {
      setError(String(e).includes("UNIQUE") ? "Ya existe una condición con ese nombre." : `No se pudo guardar: ${String(e)}`);
    }
  }

  async function askDelete(condition: Condition) {
    setToDelete({ condition, patients: await countPatientsWithCondition(condition.id) });
  }

  async function confirmDelete() {
    if (!toDelete) return;
    await deleteCondition(toDelete.condition.id);
    setToDelete(null);
    await load();
  }

  return (
    <div className="card">
      <div className="card-header">
        <h2>🩺 Condiciones</h2>
        {editing === null && (
          <button
            className="btn btn-secondary"
            onClick={() => setEditing({ id: null, name: "", icon: CONDITION_ICONS[0], color: CONDITION_COLORS[0] })}
          >
            ➕ Añadir condición
          </button>
        )}
      </div>
      <p className="hint">Las condiciones que puedes marcar en la ficha de cada paciente.</p>

      {editing?.id === null && (
        <ConditionEditor value={editing} onChange={setEditing} onSave={handleSave} onCancel={() => setEditing(null)} />
      )}
      {error && <p className="error">{error}</p>}

      <ul className="condition-list">
        {conditions.map((c) =>
          editing?.id === c.id ? (
            <li key={c.id}>
              <ConditionEditor value={editing} onChange={setEditing} onSave={handleSave} onCancel={() => setEditing(null)} />
            </li>
          ) : (
            <li key={c.id}>
              <span className="condition-dot" style={{ background: c.color }} />
              <span className="chip-icon">{c.icon}</span>
              <strong>{c.name}</strong>
              <span className="push-left" />
              <button className="btn btn-secondary btn-small" onClick={() => setEditing({ ...c })}>
                Cambiar
              </button>
              <button className="icon-button" title="Borrar" aria-label={`Borrar ${c.name}`} onClick={() => askDelete(c)}>
                🗑️
              </button>
            </li>
          ),
        )}
      </ul>

      <ConfirmDialog
        open={toDelete !== null}
        title={`¿Borrar «${toDelete?.condition.name}»?`}
        confirmLabel="Sí, borrar"
        danger
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      >
        <p>
          {toDelete && toDelete.patients > 0
            ? `Está marcada en ${toDelete.patients === 1 ? "1 paciente" : `${toDelete.patients} pacientes`}. Se les quitará a todos, junto con los detalles que escribiste.`
            : "Ningún paciente la tiene marcada."}
        </p>
      </ConfirmDialog>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <section>
      <h1>Ajustes</h1>
      <div className="stack">
        <ProfileCard />
        <LogoCard />
        <BackupCard />
        <ConditionsCard />
        <div className="card">
          <h2>📚 Fuente de los datos de alimentos</h2>
          <p>
            Los valores nutricionales de los alimentos proceden de:
            <br />
            <strong>AESAN/BEDCA Base de Datos Española de Composición de Alimentos v1.0 (2010)</strong>
          </p>
          <p className="muted">www.bedca.net</p>
        </div>
      </div>
    </section>
  );
}
