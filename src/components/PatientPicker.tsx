import { useEffect, useMemo, useState } from "react";
import { fullName, listAllPatients, Patient } from "../patients";
import { matchesSearch } from "../search";

type Props = {
  value: number | null;
  onChange: (patientId: number | null) => void;
  autoFocus?: boolean;
};

const MAX_RESULTS = 6;

export default function PatientPicker({ value, onChange, autoFocus = false }: Props) {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [search, setSearch] = useState("");

  useEffect(() => {
    listAllPatients().then(setPatients);
  }, []);

  const selected = patients.find((p) => p.id === value) ?? null;

  const results = useMemo(
    () =>
      search.trim() === ""
        ? []
        : patients.filter((p) => matchesSearch(`${p.first_name} ${p.last_name} ${p.phone ?? ""}`, search)),
    [patients, search],
  );

  if (selected) {
    return (
      <div className="picker-selected">
        <span>
          👤 <strong>{fullName(selected)}</strong>
          {selected.status === "archived" && <span className="badge">Archivado</span>}
        </span>
        <button type="button" className="btn btn-secondary btn-small" onClick={() => onChange(null)}>
          Cambiar
        </button>
      </div>
    );
  }

  return (
    <div className="picker">
      <input
        className="big-input"
        type="search"
        placeholder="Escribe el nombre del paciente…"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        autoFocus={autoFocus}
      />
      {search.trim() !== "" && (
        <ul className="picker-results">
          {results.slice(0, MAX_RESULTS).map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => {
                  onChange(p.id);
                  setSearch("");
                }}
              >
                {fullName(p)}
                {p.status === "archived" && <span className="badge">Archivado</span>}
                {p.phone && <span className="muted"> · {p.phone}</span>}
              </button>
            </li>
          ))}
          {results.length === 0 && <li className="picker-empty">Ningún paciente con ese nombre.</li>}
        </ul>
      )}
    </div>
  );
}
