import { useEffect, useState } from "react";
import Modal from "./Modal";
import PatientPicker from "./PatientPicker";
import {
  Appointment,
  appointmentTime,
  createAppointment,
  deleteAppointment,
  DURATION_OPTIONS,
  listAppointments,
  updateAppointment,
} from "../appointments";
import { addDays, parseIsoDate, timeToMinutes, toIsoDate } from "../dates";

export type AppointmentDraft = {
  id?: number;
  patient_id: number | null;
  date: string;
  time: string;
  duration_min: number;
  notes: string;
};

type Props = {
  draft: AppointmentDraft | null;
  onClose: () => void;
  onSaved: (date: string | null) => void;
};

export function draftFromAppointment(a: Appointment): AppointmentDraft {
  return {
    id: a.id,
    patient_id: a.patient_id,
    date: a.starts_at.slice(0, 10),
    time: appointmentTime(a),
    duration_min: a.duration_min,
    notes: a.notes ?? "",
  };
}

export default function AppointmentDialog({ draft, onClose, onSaved }: Props) {
  const [form, setForm] = useState<AppointmentDraft | null>(draft);
  const [sameDay, setSameDay] = useState<Appointment[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(draft);
    setError(null);
    setConfirmingDelete(false);
  }, [draft]);

  const date = form?.date;
  useEffect(() => {
    if (!date) return;
    listAppointments(date, toIsoDate(addDays(parseIsoDate(date), 1))).then(setSameDay);
  }, [date]);

  if (!form) return null;

  const isNew = form.id === undefined;
  const update = <K extends keyof AppointmentDraft>(key: K, value: AppointmentDraft[K]) =>
    setForm((f) => (f ? { ...f, [key]: value } : f));

  const start = form.time ? timeToMinutes(form.time) : null;
  const overlapping =
    start === null
      ? []
      : sameDay.filter((a) => {
          if (a.id === form.id) return false;
          const s = timeToMinutes(appointmentTime(a));
          return s < start + form.duration_min && start < s + a.duration_min;
        });

  async function handleSave() {
    if (!form) return;
    if (form.patient_id === null) return setError("Elige el paciente de la cita.");
    if (!form.date || !form.time) return setError("Indica el día y la hora de la cita.");
    setSaving(true);
    try {
      const input = {
        patient_id: form.patient_id,
        starts_at: `${form.date}T${form.time}`,
        duration_min: form.duration_min,
        notes: form.notes.trim() === "" ? null : form.notes.trim(),
      };
      if (form.id === undefined) await createAppointment(input);
      else await updateAppointment(form.id, input);
      onSaved(form.date);
    } catch (e) {
      setError(`No se pudo guardar la cita: ${String(e)}`);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (form?.id === undefined) return;
    await deleteAppointment(form.id);
    onSaved(null);
  }

  const footer = confirmingDelete ? (
    <>
      <span className="dialog-question">¿Seguro que quieres borrar esta cita?</span>
      <button className="btn btn-secondary" onClick={() => setConfirmingDelete(false)}>
        No
      </button>
      <button className="btn btn-danger" onClick={handleDelete}>
        Sí, borrar cita
      </button>
    </>
  ) : (
    <>
      {!isNew && (
        <button className="btn btn-danger-outline push-left" onClick={() => setConfirmingDelete(true)}>
          🗑️ Borrar cita
        </button>
      )}
      <button className="btn btn-secondary" onClick={onClose}>
        Cancelar
      </button>
      <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
        {saving ? "Guardando…" : isNew ? "Guardar cita" : "Guardar cambios"}
      </button>
    </>
  );

  return (
    <Modal open title={isNew ? "Nueva cita" : "Cita"} onClose={onClose} footer={footer}>
      <div className="form-grid">
        <div className="field full-width">
          <span className="field-label">Paciente</span>
          <PatientPicker value={form.patient_id} onChange={(id) => update("patient_id", id)} autoFocus={isNew} />
        </div>
        <label>
          Día
          <input className="big-input" type="date" value={form.date} onChange={(e) => update("date", e.target.value)} />
        </label>
        <label>
          Hora
          <input
            className="big-input"
            type="time"
            step={300}
            value={form.time}
            onChange={(e) => update("time", e.target.value)}
          />
        </label>
        <div className="field full-width">
          <span className="field-label">Duración</span>
          <div className="segmented">
            {DURATION_OPTIONS.map((d) => (
              <button
                key={d}
                type="button"
                className={form.duration_min === d ? "active" : ""}
                onClick={() => update("duration_min", d)}
              >
                {d < 60 ? `${d} min` : d === 60 ? "1 hora" : `${d / 60} h`.replace(".", ",")}
              </button>
            ))}
          </div>
        </div>
        <label className="full-width">
          Notas (opcional)
          <textarea
            className="big-input"
            rows={2}
            value={form.notes}
            onChange={(e) => update("notes", e.target.value)}
            placeholder="Por ejemplo: primera visita, traer analítica…"
          />
        </label>
      </div>

      {overlapping.length > 0 && (
        <p className="warning">
          ⚠️ A esa hora ya hay {overlapping.length === 1 ? "otra cita" : "otras citas"}:{" "}
          {overlapping.map((a) => `${appointmentTime(a)} ${a.first_name} ${a.last_name}`.trim()).join(", ")}.
          Puedes guardarla igualmente.
        </p>
      )}
      {error && <p className="error">{error}</p>}
    </Modal>
  );
}
