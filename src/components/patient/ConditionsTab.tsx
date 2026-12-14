import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import ConfirmDialog from "../ConfirmDialog";
import FoodOrGroupPicker, { FoodOrGroup } from "../FoodOrGroupPicker";
import {
  addPatientCondition,
  Condition,
  listConditions,
  listPatientConditions,
  removePatientCondition,
  updatePatientConditionDetails,
} from "../../conditions";
import {
  createRestriction,
  deleteRestriction,
  listRestrictions,
  Restriction,
  restrictionName,
  RESTRICTION_LABELS,
  RESTRICTION_TYPES,
  RestrictionType,
} from "../../restrictions";

type Props = {
  patientId: number;
  onChanged: () => void;
};

export default function ConditionsTab({ patientId, onChanged }: Props) {
  const [catalog, setCatalog] = useState<Condition[]>([]);
  const [details, setDetails] = useState<Map<number, string>>(new Map());
  const [savedId, setSavedId] = useState<number | null>(null);
  const [conditionToRemove, setConditionToRemove] = useState<Condition | null>(null);

  const [restrictions, setRestrictions] = useState<Restriction[]>([]);
  const [newType, setNewType] = useState<RestrictionType>("allergy");
  const [newTarget, setNewTarget] = useState<FoodOrGroup | null>(null);
  const [newNote, setNewNote] = useState("");
  const [restrictionToRemove, setRestrictionToRemove] = useState<Restriction | null>(null);

  const load = useCallback(async () => {
    const [c, pc, r] = await Promise.all([
      listConditions(),
      listPatientConditions(patientId),
      listRestrictions(patientId),
    ]);
    setCatalog(c);
    setDetails(new Map(pc.map((x) => [x.condition_id, x.details ?? ""])));
    setRestrictions(r);
  }, [patientId]);

  useEffect(() => {
    load();
  }, [load]);

  async function toggleCondition(c: Condition) {
    if (details.has(c.id)) {
      if ((details.get(c.id) ?? "").trim() !== "") {
        setConditionToRemove(c);
        return;
      }
      await removePatientCondition(patientId, c.id);
    } else {
      await addPatientCondition(patientId, c.id);
    }
    await load();
    onChanged();
  }

  async function confirmRemoveCondition() {
    if (!conditionToRemove) return;
    await removePatientCondition(patientId, conditionToRemove.id);
    setConditionToRemove(null);
    await load();
    onChanged();
  }

  async function saveDetails(conditionId: number) {
    await updatePatientConditionDetails(patientId, conditionId, details.get(conditionId) ?? "");
    setSavedId(conditionId);
    setTimeout(() => setSavedId((id) => (id === conditionId ? null : id)), 2000);
  }

  async function addRestriction() {
    if (!newTarget) return;
    await createRestriction({
      patient_id: patientId,
      food_id: newTarget.kind === "food" ? newTarget.id : null,
      food_group_id: newTarget.kind === "group" ? newTarget.id : null,
      custom_name: newTarget.kind === "custom" ? newTarget.name : null,
      type: newType,
      note: newNote.trim() === "" ? null : newNote.trim(),
    });
    setNewTarget(null);
    setNewNote("");
    await load();
  }

  async function confirmRemoveRestriction() {
    if (!restrictionToRemove) return;
    await deleteRestriction(restrictionToRemove.id);
    setRestrictionToRemove(null);
    await load();
  }

  return (
    <div className="stack">
      <div className="card">
        <h2>Condiciones</h2>
        <p className="hint">Pulsa una condición para marcarla o desmarcarla. Sus iconos salen junto al nombre del paciente.</p>
        <div className="chip-grid">
          {catalog.map((c) => {
            const active = details.has(c.id);
            return (
              <button
                key={c.id}
                className={active ? "chip-toggle active" : "chip-toggle"}
                style={active ? { borderColor: c.color, background: `${c.color}14` } : undefined}
                onClick={() => toggleCondition(c)}
              >
                <span className="chip-check">{active ? "✔" : ""}</span>
                <span className="chip-icon">{c.icon}</span>
                {c.name}
              </button>
            );
          })}
        </div>
        {catalog.length === 0 && (
          <p className="muted">
            No hay condiciones en el catálogo. Puedes crearlas en <Link to="/ajustes">Ajustes</Link>.
          </p>
        )}

        {catalog.filter((c) => details.has(c.id)).length > 0 && (
          <div className="condition-details">
            {catalog
              .filter((c) => details.has(c.id))
              .map((c) => (
                <label key={c.id}>
                  <span>
                    {c.icon} Detalles de {c.name.toLowerCase()}
                    {savedId === c.id && <span className="success"> · Guardado ✔</span>}
                  </span>
                  <input
                    className="big-input"
                    value={details.get(c.id) ?? ""}
                    placeholder="Por ejemplo: tipo 2, desde 2019, toma metformina…"
                    onChange={(e) => setDetails(new Map(details).set(c.id, e.target.value))}
                    onBlur={() => saveDetails(c.id)}
                  />
                </label>
              ))}
          </div>
        )}
      </div>

      <div className="card">
        <h2>Alergias, intolerancias y alimentos que no le gustan</h2>
        <p className="hint">
          Busca el alimento o escríbelo tal cual (por ejemplo «zanahoria» o «picante»). El editor de dietas avisará en
          rojo si añades algo que coincida.
        </p>

        <div className="restriction-columns">
          {RESTRICTION_TYPES.map((type) => {
            const items = restrictions.filter((r) => r.type === type);
            return (
              <div key={type} className={`restriction-column ${type}`}>
                <h3>
                  {RESTRICTION_LABELS[type].icon} {RESTRICTION_LABELS[type].many}
                </h3>
                {items.length === 0 ? (
                  <p className="muted">Ninguna</p>
                ) : (
                  <ul>
                    {items.map((r) => (
                      <li key={r.id}>
                        <span>
                          <strong>{restrictionName(r)}</strong>
                          {r.note && <span className="muted"> · {r.note}</span>}
                        </span>
                        <button
                          className="icon-button"
                          title="Quitar"
                          aria-label={`Quitar ${restrictionName(r)}`}
                          onClick={() => setRestrictionToRemove(r)}
                        >
                          ✕
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </div>

        <div className="add-box">
          <h3>Añadir</h3>
          <div className="segmented">
            {RESTRICTION_TYPES.map((t) => (
              <button key={t} className={newType === t ? "active" : ""} onClick={() => setNewType(t)}>
                {RESTRICTION_LABELS[t].icon} {RESTRICTION_LABELS[t].one}
              </button>
            ))}
          </div>
          <FoodOrGroupPicker value={newTarget} onChange={setNewTarget} />
          {newTarget && (
            <>
              <input
                className="big-input wide"
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
                placeholder="Nota opcional (por ejemplo: reacción fuerte, solo crudo…)"
              />
              <button className="btn btn-primary" onClick={addRestriction}>
                Añadir {RESTRICTION_LABELS[newType].one.toLowerCase()}
              </button>
            </>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={conditionToRemove !== null}
        title={`¿Quitar ${conditionToRemove?.name.toLowerCase()}?`}
        confirmLabel="Sí, quitar"
        danger
        onConfirm={confirmRemoveCondition}
        onCancel={() => setConditionToRemove(null)}
      >
        <p>También se borrarán los detalles que escribiste para esta condición.</p>
      </ConfirmDialog>

      <ConfirmDialog
        open={restrictionToRemove !== null}
        title="¿Quitar de la lista?"
        confirmLabel="Sí, quitar"
        danger
        onConfirm={confirmRemoveRestriction}
        onCancel={() => setRestrictionToRemove(null)}
      >
        <p>
          Se quitará <strong>{restrictionToRemove ? restrictionName(restrictionToRemove) : ""}</strong> de{" "}
          {restrictionToRemove ? RESTRICTION_LABELS[restrictionToRemove.type].many.toLowerCase() : ""}.
        </p>
      </ConfirmDialog>
    </div>
  );
}
