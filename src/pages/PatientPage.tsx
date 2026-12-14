import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router";
import AppointmentDialog, { AppointmentDraft } from "../components/AppointmentDialog";
import PatientDataTab from "../components/patient/PatientDataTab";
import ConditionsTab from "../components/patient/ConditionsTab";
import MeasurementsTab from "../components/patient/MeasurementsTab";
import DietsTab from "../components/patient/DietsTab";
import { Appointment, appointmentTime, getNextAppointment } from "../appointments";
import { Condition, listPatientConditionBadges } from "../conditions";
import { formatLongDate, parseIsoDate, todayIso } from "../dates";
import { ageFromBirthDate, fullName, getPatient, Patient } from "../patients";

const TABS = [
  { key: "data", label: "Datos", icon: "📝" },
  { key: "conditions", label: "Condiciones y alergias", icon: "🩺" },
  { key: "measurements", label: "Revisiones", icon: "📈" },
  { key: "diets", label: "Dietas", icon: "🍽️" },
] as const;
type TabKey = (typeof TABS)[number]["key"];

function nowIso(): string {
  const d = new Date();
  return `${todayIso()}T${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

export default function PatientPage() {
  const { id } = useParams();
  const isNew = id === "nuevo";
  const patientId = isNew ? null : Number(id);
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedTab = TABS.find((t) => t.key === searchParams.get("tab"))?.key ?? "data";

  const [patient, setPatient] = useState<Patient | null>(null);
  const [badges, setBadges] = useState<Condition[]>([]);
  const [nextAppt, setNextAppt] = useState<Appointment | null>(null);
  const tab: TabKey = requestedTab;
  const setTab = (key: TabKey) => setSearchParams(key === "data" ? {} : { tab: key }, { replace: true });
  const [notFound, setNotFound] = useState(false);
  const [draft, setDraft] = useState<AppointmentDraft | null>(null);

  const load = useCallback(async () => {
    if (patientId === null) return;
    const [p, b, n] = await Promise.all([
      getPatient(patientId),
      listPatientConditionBadges(patientId),
      getNextAppointment(patientId, nowIso()),
    ]);
    setNotFound(p === null);
    setPatient(p);
    setBadges(b);
    setNextAppt(n);
  }, [patientId]);

  useEffect(() => {
    load();
  }, [load]);

  if (notFound) {
    return (
      <section>
        <button className="btn btn-link" onClick={() => navigate("/pacientes")}>
          ← Volver a pacientes
        </button>
        <div className="empty-state">Este paciente ya no existe.</div>
      </section>
    );
  }

  if (isNew) {
    return (
      <section>
        <button className="btn btn-link" onClick={() => navigate("/pacientes")}>
          ← Volver a pacientes
        </button>
        <h1>Nuevo paciente</h1>
        <PatientDataTab patient={null} onChanged={load} />
      </section>
    );
  }

  if (!patient) return null;

  const age = ageFromBirthDate(patient.birth_date);

  return (
    <section>
      <button className="btn btn-link" onClick={() => navigate("/pacientes")}>
        ← Volver a pacientes
      </button>

      <div className="patient-header">
        <div className="avatar" aria-hidden>
          {(patient.first_name[0] ?? "").toUpperCase()}
          {(patient.last_name[0] ?? "").toUpperCase()}
        </div>
        <div className="patient-header-main">
          <h1>
            {fullName(patient)}
            {badges.map((c) => (
              <span key={c.id} className="condition-icon" title={c.name}>
                {c.icon}
              </span>
            ))}
            {patient.status === "archived" && <span className="badge">Archivado</span>}
          </h1>
          <p className="subtitle">
            {[age !== null ? `${age} años` : null, patient.phone, patient.email].filter(Boolean).join(" · ") ||
              "Sin datos de contacto"}
          </p>
          {nextAppt && (
            <p className="next-appt">
              📅 Próxima cita: {formatLongDate(parseIsoDate(nextAppt.starts_at))} a las {appointmentTime(nextAppt)}
            </p>
          )}
        </div>
        <button
          className="btn btn-secondary"
          onClick={() => setDraft({ patient_id: patient.id, date: todayIso(), time: "", duration_min: 30, notes: "" })}
        >
          📅 Nueva cita
        </button>
      </div>

      <div className="tabs">
        {TABS.map((t) => (
          <button key={t.key} className={tab === t.key ? "active" : ""} onClick={() => setTab(t.key)}>
            <span aria-hidden>{t.icon}</span> {t.label}
          </button>
        ))}
      </div>

      {tab === "data" && <PatientDataTab patient={patient} onChanged={load} />}
      {tab === "conditions" && <ConditionsTab patientId={patient.id} onChanged={load} />}
      {tab === "measurements" && <MeasurementsTab patientId={patient.id} />}
      {tab === "diets" && <DietsTab patientId={patient.id} />}

      <AppointmentDialog
        draft={draft}
        onClose={() => setDraft(null)}
        onSaved={() => {
          setDraft(null);
          load();
        }}
      />
    </section>
  );
}
