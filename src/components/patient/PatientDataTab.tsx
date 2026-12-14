import { FormEvent, useEffect, useState } from "react";
import { useNavigate } from "react-router";
import ConfirmDialog from "../ConfirmDialog";
import {
  createPatient,
  deletePatient,
  fullName,
  Patient,
  PatientInput,
  setPatientStatus,
  SEX_LABELS,
  Sex,
  updatePatient,
} from "../../patients";

const EMPTY_FORM: PatientInput = {
  first_name: "",
  last_name: "",
  birth_date: "",
  sex: null,
  phone: "",
  email: "",
  notes: "",
};

type Props = {
  patient: Patient | null;
  onChanged: () => void;
};

export default function PatientDataTab({ patient, onChanged }: Props) {
  const navigate = useNavigate();
  const isNew = patient === null;
  const [form, setForm] = useState<PatientInput>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!patient) return;
    setForm({
      first_name: patient.first_name,
      last_name: patient.last_name,
      birth_date: patient.birth_date ?? "",
      sex: patient.sex,
      phone: patient.phone ?? "",
      email: patient.email ?? "",
      notes: patient.notes ?? "",
    });
  }, [patient]);

  const update = <K extends keyof PatientInput>(key: K, value: PatientInput[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setMessage(null);
  };

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (form.first_name.trim() === "") {
      setError("Escribe al menos el nombre del paciente.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      if (!patient) {
        const newId = await createPatient(form);
        navigate(`/pacientes/${newId}`, { replace: true });
      } else {
        await updatePatient(patient.id, form);
        setMessage("Cambios guardados ✔");
        onChanged();
      }
    } catch (err) {
      setError(`No se pudo guardar: ${String(err)}`);
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleArchive() {
    if (!patient) return;
    const next = patient.status === "active" ? "archived" : "active";
    await setPatientStatus(patient.id, next);
    setMessage(next === "archived" ? "Paciente archivado. Ya no aparece en la lista de activos." : "Paciente recuperado ✔");
    onChanged();
  }

  async function handleDelete() {
    if (!patient) return;
    await deletePatient(patient.id);
    navigate("/pacientes", { replace: true });
  }

  return (
    <form className="card form" onSubmit={handleSave}>
      <div className="form-grid">
        <label>
          Nombre *
          <input
            className="big-input"
            value={form.first_name}
            onChange={(e) => update("first_name", e.target.value)}
            autoFocus={isNew}
          />
        </label>
        <label>
          Apellidos
          <input className="big-input" value={form.last_name} onChange={(e) => update("last_name", e.target.value)} />
        </label>
        <label>
          Fecha de nacimiento
          <input
            className="big-input"
            type="date"
            value={form.birth_date ?? ""}
            onChange={(e) => update("birth_date", e.target.value)}
          />
        </label>
        <div className="field">
          <span className="field-label">Sexo</span>
          <div className="segmented">
            {(Object.keys(SEX_LABELS) as Sex[]).map((s) => (
              <button
                key={s}
                type="button"
                className={form.sex === s ? "active" : ""}
                onClick={() => update("sex", form.sex === s ? null : s)}
              >
                {SEX_LABELS[s]}
              </button>
            ))}
          </div>
        </div>
        <label>
          Teléfono
          <input className="big-input" type="tel" value={form.phone ?? ""} onChange={(e) => update("phone", e.target.value)} />
        </label>
        <label>
          Correo electrónico
          <input className="big-input" type="email" value={form.email ?? ""} onChange={(e) => update("email", e.target.value)} />
        </label>
        <label className="full-width">
          Notas
          <textarea
            className="big-input"
            rows={5}
            value={form.notes ?? ""}
            onChange={(e) => update("notes", e.target.value)}
            placeholder="Motivo de consulta, hábitos, medicación, lo que quieras recordar…"
          />
        </label>
      </div>

      {error && <p className="error">{error}</p>}

      <div className="form-actions">
        <button type="submit" className="btn btn-primary btn-large" disabled={saving}>
          {saving ? "Guardando…" : isNew ? "Crear paciente" : "Guardar cambios"}
        </button>
        {message && <span className="success">{message}</span>}
      </div>

      {patient && (
        <div className="danger-zone">
          <button type="button" className="btn btn-secondary" onClick={handleToggleArchive}>
            {patient.status === "active" ? "📦 Archivar paciente" : "↩️ Recuperar paciente"}
          </button>
          <button type="button" className="btn btn-danger-outline" onClick={() => setConfirmDelete(true)}>
            🗑️ Eliminar paciente
          </button>
        </div>
      )}

      <ConfirmDialog
        open={confirmDelete}
        title="¿Eliminar este paciente?"
        confirmLabel="Sí, eliminar"
        danger
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(false)}
      >
        <p>
          Se borrarán para siempre los datos de <strong>{patient ? fullName(patient) : ""}</strong>, junto con sus
          revisiones, dietas y citas. Esto no se puede deshacer.
        </p>
        <p className="muted">Si solo quieres que no aparezca en la lista, usa «Archivar paciente».</p>
      </ConfirmDialog>
    </form>
  );
}
