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
import { AppSettings, getSettings, saveSettings } from "../settings";

type Editing = { id: number | null } & ConditionInput;

function ProfileCard() {
  const [values, setValues] = useState<AppSettings>({ nutritionist_name: "", nutritionist_phone: "" });
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    getSettings().then(setValues);
  }, []);

  const update = (key: keyof AppSettings, value: string) => {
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
