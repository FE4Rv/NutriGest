import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import AppointmentDialog, { AppointmentDraft } from "../components/AppointmentDialog";
import { Appointment, appointmentTime, listAppointments } from "../appointments";
import { addDays, formatLongDate, greeting, minutesToTime, timeToMinutes, todayIso, toIsoDate } from "../dates";
import { fullName, listPatients, PatientListItem } from "../patients";
import { matchesSearch } from "../search";
import { getSettings } from "../settings";

const MAX_RESULTS = 8;

export default function HomePage() {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [patients, setPatients] = useState<PatientListItem[]>([]);
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState<AppointmentDraft | null>(null);
  const [needsSetup, setNeedsSetup] = useState({ profile: false, backup: false });
  const today = todayIso();

  const loadAppointments = useCallback(() => {
    listAppointments(today, toIsoDate(addDays(new Date(), 1))).then(setAppointments);
  }, [today]);

  useEffect(() => {
    getSettings().then((s) => {
      setName(s.nutritionist_name.split(" ")[0] ?? "");
      setNeedsSetup({ profile: s.nutritionist_name === "", backup: s.backup_folder === "" });
    });
    listPatients("active").then(setPatients);
    loadAppointments();
  }, [loadAppointments]);

  const results = useMemo(
    () =>
      search.trim() === ""
        ? []
        : patients.filter((p) => matchesSearch(`${p.first_name} ${p.last_name} ${p.phone ?? ""}`, search)),
    [patients, search],
  );

  const nowMinutes = new Date().getHours() * 60 + new Date().getMinutes();

  return (
    <section>
      <div className="home-hero">
        <h1>
          {greeting()}
          {name ? `, ${name}` : ""}
        </h1>
        <p className="subtitle">{formatLongDate(new Date())}</p>
      </div>

      {(needsSetup.profile || needsSetup.backup) && (
        <div className="setup-hint">
          <span>
            👋 Antes de empezar, en Ajustes
            {needsSetup.profile && " escribe tu nombre y teléfono (salen en el PDF)"}
            {needsSetup.profile && needsSetup.backup && " y"}
            {needsSetup.backup && " elige dónde guardar las copias de seguridad"}.
          </span>
          <button className="btn btn-primary" onClick={() => navigate("/ajustes")}>
            Ir a Ajustes
          </button>
        </div>
      )}

      <div className="home-grid">
        <div className="card">
          <div className="card-header">
            <h2>📅 Citas de hoy</h2>
            <button className="btn btn-link" onClick={() => navigate("/agenda")}>
              Ver agenda →
            </button>
          </div>
          {appointments.length === 0 ? (
            <p className="muted">No tienes citas hoy.</p>
          ) : (
            <ul className="today-list">
              {appointments.map((a) => {
                const start = timeToMinutes(appointmentTime(a));
                const past = start + a.duration_min <= nowMinutes;
                return (
                  <li key={a.id}>
                    <button className={past ? "today-item past" : "today-item"} onClick={() => navigate(`/pacientes/${a.patient_id}`)}>
                      <span className="today-time">
                        {appointmentTime(a)}
                        <small>hasta {minutesToTime(start + a.duration_min)}</small>
                      </span>
                      <span>
                        <strong>
                          {a.first_name} {a.last_name}
                        </strong>
                        {a.notes && <span className="muted today-notes">{a.notes}</span>}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          <button
            className="btn btn-secondary"
            onClick={() => setDraft({ patient_id: null, date: today, time: "", duration_min: 30, notes: "" })}
          >
            ➕ Nueva cita
          </button>
        </div>

        <div className="card">
          <h2>🔎 Buscar paciente</h2>
          <input
            className="big-input wide"
            type="search"
            placeholder="Escribe el nombre o el teléfono…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            autoFocus
          />
          {search.trim() !== "" && (
            <ul className="picker-results">
              {results.slice(0, MAX_RESULTS).map((p) => (
                <li key={p.id}>
                  <button onClick={() => navigate(`/pacientes/${p.id}`)}>
                    <strong>{fullName(p)}</strong>
                    {p.conditions.map((c) => (
                      <span key={c.name} title={c.name} className="condition-icon">
                        {c.icon}
                      </span>
                    ))}
                    {p.phone && <span className="muted"> · {p.phone}</span>}
                  </button>
                </li>
              ))}
              {results.length === 0 && <li className="picker-empty">Ningún paciente activo con ese nombre.</li>}
            </ul>
          )}
          <div className="button-row">
            <button className="btn btn-primary" onClick={() => navigate("/pacientes/nuevo")}>
              ➕ Nuevo paciente
            </button>
            <button className="btn btn-secondary" onClick={() => navigate("/pacientes")}>
              Ver todos los pacientes
            </button>
          </div>
        </div>
      </div>

      <AppointmentDialog
        draft={draft}
        onClose={() => setDraft(null)}
        onSaved={() => {
          setDraft(null);
          loadAppointments();
        }}
      />
    </section>
  );
}
