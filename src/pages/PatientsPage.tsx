import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { matchesSearch } from "../search";
import {
  ageFromBirthDate,
  fullName,
  listPatients,
  PatientListItem,
  PatientStatus,
} from "../patients";

export default function PatientsPage() {
  const navigate = useNavigate();
  const [status, setStatus] = useState<PatientStatus>("active");
  const [patients, setPatients] = useState<PatientListItem[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    listPatients(status)
      .then(setPatients)
      .catch((e) => setError(String(e)))
      .finally(() => setLoading(false));
  }, [status]);

  const filtered = useMemo(
    () => patients.filter((p) => matchesSearch(`${p.first_name} ${p.last_name} ${p.phone ?? ""}`, search)),
    [patients, search],
  );

  return (
    <section>
      <div className="page-header">
        <h1>Pacientes</h1>
        <button className="btn btn-primary btn-large" onClick={() => navigate("/pacientes/nuevo")}>
          ➕ Nuevo paciente
        </button>
      </div>

      {error && <p className="error">No se pudieron cargar los pacientes: {error}</p>}

      <div className="toolbar">
        <input
          className="big-input"
          type="search"
          placeholder="Buscar por nombre, apellidos o teléfono…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          autoFocus
        />
        <div className="segmented">
          <button className={status === "active" ? "active" : ""} onClick={() => setStatus("active")}>
            Activos
          </button>
          <button className={status === "archived" ? "active" : ""} onClick={() => setStatus("archived")}>
            Archivados
          </button>
        </div>
      </div>

      {!loading && filtered.length === 0 && (
        <div className="empty-state">
          {patients.length === 0
            ? status === "active"
              ? "Todavía no hay pacientes. Pulsa «Nuevo paciente» para añadir el primero."
              : "No hay pacientes archivados."
            : "Ningún paciente coincide con la búsqueda."}
        </div>
      )}

      {filtered.length > 0 && (
        <ul className="patient-list">
          {filtered.map((p) => {
            const age = ageFromBirthDate(p.birth_date);
            return (
              <li key={p.id}>
                <button className="patient-row" onClick={() => navigate(`/pacientes/${p.id}`)}>
                  <span className="patient-name">
                    {fullName(p)}
                    {p.conditions.map((c) => (
                      <span key={c.name} className="condition-icon" title={c.name} style={{ color: c.color }}>
                        {c.icon}
                      </span>
                    ))}
                  </span>
                  <span className="muted">
                    {[age !== null ? `${age} años` : null, p.phone].filter(Boolean).join(" · ")}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
