import { FormEvent, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import ConfirmDialog from "../components/ConfirmDialog";
import {
  createPatient,
  deletePatient,
  fullName,
  getPatient,
  Patient,
  PatientInput,
  setPatientStatus,
  SEX_LABELS,
  Sex,
  updatePatient,
} from "../patients";

const TABS = ["Datos", "Condiciones y alergias", "Revisiones", "Dietas"] as const;
type Tab = (typeof TABS)[number];

const EMPTY_FORM: PatientInput = {
  first_name: "",
  last_name: "",
  birth_date: "",
  sex: null,
  phone: "",
  email: "",
  notes: "",
};

export default function PatientPage() {
  const { id } = useParams();
  const isNew = id === "nuevo";
  const patientId = isNew ? null : Number(id);
  const navigate = useNavigate();

  const [patient, setPatient] = useState<Patient | null>(null);
  const [form, setForm] = useState<PatientInput>(EMPTY_FORM);
  const [tab, setTab] = useState<Tab>("Datos");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (patientId === null) return;
    getPatient(patientId)
      .then((p) => {
        if (!p) {
          setError("Este paciente ya no existe.");
          return;
        }
        setPatient(p);
        setForm({
          first_name: p.first_name,
          last_name: p.last_name,
          birth_date: p.birth_date ?? "",
          sex: p.sex,
          phone: p.phone ?? "",
          email: p.email ?? "",
          notes: p.notes ?? "",
        });
      })
      .catch((e) => setError(String(e)));
  }, [patientId]);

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
      if (patientId === null) {
        const newId = await createPatient(form);
        navigate(`/pacientes/${newId}`, { replace: true });
      } else {
        await updatePatient(patientId, form);
        setPatient(await getPatient(patientId));
        setMessage("Cambios guardados ✔");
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
    setPatient({ ...patient, status: next });
    setMessage(next === "archived" ? "Paciente archivado. Ya no aparece en la lista de activos." : "Paciente recuperado.");
  }

  async function handleDelete() {
    if (!patient) return;
    await deletePatient(patient.id);
    navigate("/pacientes", { replace: true });
  }

  const title = isNew ? "Nuevo paciente" : patient ? fullName(patient) : "";

  return (
    <section>
      <button className="btn btn-link" onClick={() => navigate("/pacientes")}>
        ← Volver a pacientes
      </button>

      <div className="page-header">
        <h1>
          {title}
          {patient?.status === "archived" && <span className="badge">Archivado</span>}
        </h1>
      </div>

      {!isNew && (
        <div className="tabs">
          {TABS.map((t) => (
            <button key={t} className={tab === t ? "active" : ""} onClick={() => setTab(t)}>
              {t}
            </button>
          ))}
        </div>
      )}

      {error && <p className="error">{error}</p>}

      {(isNew || tab === "Datos") && (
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
            <label>
              Sexo
              <select
                className="big-input"
                value={form.sex ?? ""}
                onChange={(e) => update("sex", e.target.value === "" ? null : (e.target.value as Sex))}
              >
                <option value="">—</option>
                {(Object.keys(SEX_LABELS) as Sex[]).map((s) => (
                  <option key={s} value={s}>
                    {SEX_LABELS[s]}
                  </option>
                ))}
              </select>
            </label>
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
              />
            </label>
          </div>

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
              <button type="button" className="btn btn-danger" onClick={() => setConfirmDelete(true)}>
                🗑️ Eliminar paciente
              </button>
            </div>
          )}
        </form>
      )}

      {!isNew && tab !== "Datos" && (
        <div className="card">
          <p className="muted">Esta sección todavía está en preparación.</p>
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
    </section>
  );
}
