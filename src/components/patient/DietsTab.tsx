import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router";
import ConfirmDialog from "../ConfirmDialog";
import { createDiet, deleteDiet, Diet, dietTitle, duplicateDiet, listDiets, setCurrentDiet } from "../../diets";
import { formatShortDate } from "../../dates";

export default function DietsTab({ patientId }: { patientId: number }) {
  const navigate = useNavigate();
  const [diets, setDiets] = useState<Diet[]>([]);
  const [toDelete, setToDelete] = useState<Diet | null>(null);
  const [busyPdf, setBusyPdf] = useState<number | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => listDiets(patientId).then(setDiets), [patientId]);

  useEffect(() => {
    load();
  }, [load]);

  const current = diets.find((d) => d.is_current === 1) ?? null;
  const open = (id: number) => navigate(`/pacientes/${patientId}/dietas/${id}`);

  async function handleNew() {
    open(await createDiet(patientId));
  }

  async function handleDuplicate(diet: Diet) {
    open(await duplicateDiet(diet.id));
  }

  async function handlePdf(diet: Diet) {
    setBusyPdf(diet.id);
    setError(null);
    setMessage(null);
    try {
      const { exportDietPdf } = await import("../../pdf/exportDietPdf");
      if (await exportDietPdf(diet.id)) setMessage("PDF guardado ✔");
    } catch (e) {
      setError(`No se pudo crear el PDF: ${String(e)}`);
    } finally {
      setBusyPdf(null);
    }
  }

  async function confirmDelete() {
    if (!toDelete) return;
    await deleteDiet(toDelete.id);
    setToDelete(null);
    await load();
  }

  return (
    <div className="stack">
      <div className="button-row no-margin">
        <button className="btn btn-primary btn-large" onClick={handleNew}>
          ➕ Nueva dieta en blanco
        </button>
        {current && (
          <button className="btn btn-secondary btn-large" onClick={() => handleDuplicate(current)}>
            📋 Nueva dieta copiando la actual
          </button>
        )}
      </div>

      {message && <p className="success">{message}</p>}
      {error && <p className="error">{error}</p>}

      {diets.length === 0 ? (
        <div className="empty-state">
          Este paciente todavía no tiene dietas. Pulsa «Nueva dieta en blanco» para crear la primera.
        </div>
      ) : (
        <ul className="diet-list">
          {diets.map((d) => (
            <li key={d.id} className={d.is_current ? "current" : ""}>
              <div className="diet-info">
                <strong>
                  🍽️ {dietTitle(d)}
                  {d.is_current === 1 && <span className="badge badge-accent">Actual</span>}
                </strong>
                <span className="muted">Desde el {formatShortDate(d.start_date)}</span>
              </div>
              <div className="diet-actions">
                <button className="btn btn-primary" onClick={() => open(d.id)}>
                  ✏️ Abrir
                </button>
                <button className="btn btn-secondary" onClick={() => handlePdf(d)} disabled={busyPdf !== null}>
                  {busyPdf === d.id ? "Creando PDF…" : "📄 PDF"}
                </button>
                <button className="btn btn-secondary" onClick={() => handleDuplicate(d)}>
                  📋 Duplicar
                </button>
                {d.is_current === 0 && (
                  <button
                    className="btn btn-secondary"
                    onClick={async () => {
                      await setCurrentDiet(patientId, d.id);
                      await load();
                    }}
                  >
                    ⭐ Marcar como actual
                  </button>
                )}
                <button className="icon-button" title="Borrar dieta" aria-label="Borrar dieta" onClick={() => setToDelete(d)}>
                  🗑️
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={toDelete !== null}
        title="¿Borrar esta dieta?"
        confirmLabel="Sí, borrar"
        danger
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      >
        <p>
          Se borrará <strong>{toDelete ? dietTitle(toDelete) : ""}</strong> con todas sus comidas. Esto no se puede
          deshacer.
        </p>
      </ConfirmDialog>
    </div>
  );
}
