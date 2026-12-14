import { useCallback, useEffect, useMemo, useState } from "react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import ConfirmDialog from "../ConfirmDialog";
import {
  bmi,
  bmiCategory,
  createMeasurement,
  deleteMeasurement,
  listMeasurements,
  Measurement,
  updateMeasurement,
} from "../../measurements";
import { formatShortDate, parseIsoDate, todayIso } from "../../dates";
import { decimalToInput, formatDecimal, parseDecimal } from "../../numbers";

type Metric = "weight" | "bmi" | "fat" | "muscle";

const METRICS: Record<Metric, { label: string; unit: string; get: (m: Measurement) => number | null }> = {
  weight: { label: "Peso", unit: "kg", get: (m) => m.weight_kg },
  bmi: { label: "IMC", unit: "", get: (m) => bmi(m.weight_kg, m.height_cm) },
  fat: { label: "% grasa", unit: "%", get: (m) => m.fat_pct },
  muscle: { label: "% músculo", unit: "%", get: (m) => m.muscle_pct },
};

const ACCENT = "#2f6f62";
const AXIS_INK = "#5f6b69";
const GRID = "#e7ecea";

type FormState = {
  id: number | null;
  date: string;
  weight: string;
  height: string;
  fat: string;
  muscle: string;
  notes: string;
};

const emptyForm = (lastHeight: number | null): FormState => ({
  id: null,
  date: todayIso(),
  weight: "",
  height: decimalToInput(lastHeight),
  fat: "",
  muscle: "",
  notes: "",
});

const withUnit = (value: number | null, unit: string, decimals = 1) =>
  value === null ? "—" : `${formatDecimal(value, decimals)}${unit ? ` ${unit}` : ""}`;

function signed(value: number, unit: string): string {
  if (Math.abs(value) < 0.05) return `sin cambios`;
  return `${value > 0 ? "+" : "−"}${formatDecimal(Math.abs(value))} ${unit}`.trim();
}

export default function MeasurementsTab({ patientId }: { patientId: number }) {
  const [rows, setRows] = useState<Measurement[]>([]);
  const [form, setForm] = useState<FormState>(emptyForm(null));
  const [metric, setMetric] = useState<Metric>("weight");
  const [error, setError] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<Measurement | null>(null);

  const lastHeight = useMemo(() => [...rows].reverse().find((r) => r.height_cm !== null)?.height_cm ?? null, [rows]);

  const load = useCallback(async () => {
    const data = await listMeasurements(patientId);
    setRows(data);
    return data;
  }, [patientId]);

  useEffect(() => {
    load().then((data) => {
      const h = [...data].reverse().find((r) => r.height_cm !== null)?.height_cm ?? null;
      setForm(emptyForm(h));
    });
  }, [load]);

  const update = (key: keyof FormState, value: string) => setForm((f) => ({ ...f, [key]: value }));

  async function handleSave() {
    const values = {
      weight_kg: parseDecimal(form.weight),
      height_cm: parseDecimal(form.height),
      fat_pct: parseDecimal(form.fat),
      muscle_pct: parseDecimal(form.muscle),
    };
    const invalid = (["weight", "height", "fat", "muscle"] as const).find(
      (k) => form[k].trim() !== "" && parseDecimal(form[k]) === null,
    );
    if (invalid) return setError("Revisa los números: usa solo cifras y una coma para los decimales (por ejemplo 72,5).");
    if (!form.date) return setError("Indica la fecha de la revisión.");
    if (Object.values(values).every((v) => v === null) && form.notes.trim() === "")
      return setError("Escribe al menos un dato de la revisión.");

    const input = { patient_id: patientId, date: form.date, ...values, notes: form.notes.trim() || null };
    if (form.id === null) await createMeasurement(input);
    else await updateMeasurement(form.id, input);
    setError(null);
    const data = await load();
    setForm(emptyForm([...data].reverse().find((r) => r.height_cm !== null)?.height_cm ?? null));
  }

  function startEdit(m: Measurement) {
    setForm({
      id: m.id,
      date: m.date,
      weight: decimalToInput(m.weight_kg),
      height: decimalToInput(m.height_cm),
      fat: decimalToInput(m.fat_pct),
      muscle: decimalToInput(m.muscle_pct),
      notes: m.notes ?? "",
    });
    setError(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function confirmDelete() {
    if (!toDelete) return;
    await deleteMeasurement(toDelete.id);
    if (form.id === toDelete.id) setForm(emptyForm(lastHeight));
    setToDelete(null);
    await load();
  }

  const latest = (get: (m: Measurement) => number | null) => [...rows].reverse().map(get).find((v) => v !== null) ?? null;
  const first = (get: (m: Measurement) => number | null) => rows.map(get).find((v) => v !== null) ?? null;

  const currentWeight = latest(METRICS.weight.get);
  const firstWeight = first(METRICS.weight.get);
  const currentBmi = latest(METRICS.bmi.get);
  const formBmi = bmi(parseDecimal(form.weight), parseDecimal(form.height));

  const points = useMemo(
    () =>
      rows
        .map((m) => ({ t: parseIsoDate(m.date).getTime(), date: m.date, value: METRICS[metric].get(m) }))
        .filter((p): p is { t: number; date: string; value: number } => p.value !== null),
    [rows, metric],
  );

  return (
    <div className="stack">
      <div className="card">
        <h2>{form.id === null ? "Nueva revisión" : `Cambiar la revisión del ${formatShortDate(form.date)}`}</h2>
        <div className="measure-grid">
          <label>
            Fecha
            <input className="big-input" type="date" value={form.date} onChange={(e) => update("date", e.target.value)} />
          </label>
          <label>
            Peso (kg)
            <input className="big-input" inputMode="decimal" value={form.weight} onChange={(e) => update("weight", e.target.value)} placeholder="72,5" />
          </label>
          <label>
            Altura (cm)
            <input className="big-input" inputMode="decimal" value={form.height} onChange={(e) => update("height", e.target.value)} placeholder="165" />
          </label>
          <label>
            % grasa
            <input className="big-input" inputMode="decimal" value={form.fat} onChange={(e) => update("fat", e.target.value)} />
          </label>
          <label>
            % músculo
            <input className="big-input" inputMode="decimal" value={form.muscle} onChange={(e) => update("muscle", e.target.value)} />
          </label>
          <div className="computed">
            <span>IMC</span>
            <strong>{formBmi === null ? "—" : formatDecimal(formBmi)}</strong>
            {formBmi !== null && <small>{bmiCategory(formBmi)}</small>}
          </div>
          <label className="full-width">
            Notas (opcional)
            <input className="big-input" value={form.notes} onChange={(e) => update("notes", e.target.value)} />
          </label>
        </div>
        {error && <p className="error">{error}</p>}
        <div className="form-actions">
          <button className="btn btn-primary btn-large" onClick={handleSave}>
            {form.id === null ? "Guardar revisión" : "Guardar cambios"}
          </button>
          {form.id !== null && (
            <button className="btn btn-secondary" onClick={() => setForm(emptyForm(lastHeight))}>
              Cancelar
            </button>
          )}
        </div>
      </div>

      {rows.length > 0 && (
        <>
          <div className="stat-row">
            <div className="stat">
              <span className="stat-label">Peso actual</span>
              <span className="stat-value">{withUnit(currentWeight, "kg")}</span>
              {currentWeight !== null && firstWeight !== null && rows.length > 1 && (
                <span className="stat-sub">{signed(currentWeight - firstWeight, "kg")} desde la primera revisión</span>
              )}
            </div>
            <div className="stat">
              <span className="stat-label">IMC actual</span>
              <span className="stat-value">{withUnit(currentBmi, "")}</span>
              {currentBmi !== null && <span className="stat-sub">{bmiCategory(currentBmi)}</span>}
            </div>
            <div className="stat">
              <span className="stat-label">% grasa</span>
              <span className="stat-value">{withUnit(latest(METRICS.fat.get), "%")}</span>
            </div>
            <div className="stat">
              <span className="stat-label">% músculo</span>
              <span className="stat-value">{withUnit(latest(METRICS.muscle.get), "%")}</span>
            </div>
            <div className="stat">
              <span className="stat-label">Revisiones</span>
              <span className="stat-value">{rows.length}</span>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h2>Evolución</h2>
              <div className="segmented">
                {(Object.keys(METRICS) as Metric[]).map((m) => (
                  <button key={m} className={metric === m ? "active" : ""} onClick={() => setMetric(m)}>
                    {METRICS[m].label}
                  </button>
                ))}
              </div>
            </div>
            {points.length < 2 ? (
              <p className="muted chart-empty">
                Para ver la gráfica de {METRICS[metric].label.toLowerCase()} hacen falta al menos dos revisiones con ese dato.
              </p>
            ) : (
              <div className="chart-box">
                <ResponsiveContainer width="100%" height={320}>
                  <LineChart data={points} margin={{ top: 16, right: 24, bottom: 8, left: 8 }}>
                    <CartesianGrid vertical={false} stroke={GRID} />
                    <XAxis
                      dataKey="t"
                      type="number"
                      scale="time"
                      domain={["dataMin", "dataMax"]}
                      tickFormatter={(t: number) =>
                        new Date(t).toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "2-digit" })
                      }
                      tick={{ fill: AXIS_INK, fontSize: 14 }}
                      tickLine={false}
                      axisLine={{ stroke: GRID }}
                      minTickGap={32}
                    />
                    <YAxis
                      domain={["auto", "auto"]}
                      tickFormatter={(v: number) => formatDecimal(v)}
                      tick={{ fill: AXIS_INK, fontSize: 14 }}
                      tickLine={false}
                      axisLine={false}
                      width={56}
                    />
                    <Tooltip
                      cursor={{ stroke: "#b9c3c1", strokeDasharray: "4 4" }}
                      content={({ active, payload }) => {
                        const p = payload?.[0]?.payload as { date: string; value: number } | undefined;
                        if (!active || !p) return null;
                        return (
                          <div className="chart-tooltip">
                            <span>{formatShortDate(p.date)}</span>
                            <strong>
                              {METRICS[metric].label}: {withUnit(p.value, METRICS[metric].unit)}
                            </strong>
                          </div>
                        );
                      }}
                    />
                    <Line
                      type="linear"
                      dataKey="value"
                      stroke={ACCENT}
                      strokeWidth={2}
                      dot={{ r: 5, fill: ACCENT, stroke: "#fff", strokeWidth: 2 }}
                      activeDot={{ r: 7, fill: ACCENT, stroke: "#fff", strokeWidth: 2 }}
                      isAnimationActive={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th className="num">Peso</th>
                  <th className="num">Altura</th>
                  <th className="num">IMC</th>
                  <th className="num">% grasa</th>
                  <th className="num">% músculo</th>
                  <th>Notas</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {[...rows].reverse().map((m) => (
                  <tr key={m.id} className={form.id === m.id ? "editing" : ""}>
                    <td>{formatShortDate(m.date)}</td>
                    <td className="num">{withUnit(m.weight_kg, "kg")}</td>
                    <td className="num">{withUnit(m.height_cm, "cm")}</td>
                    <td className="num">{withUnit(bmi(m.weight_kg, m.height_cm), "")}</td>
                    <td className="num">{withUnit(m.fat_pct, "%")}</td>
                    <td className="num">{withUnit(m.muscle_pct, "%")}</td>
                    <td className="muted">{m.notes}</td>
                    <td className="row-actions">
                      <button className="btn btn-secondary btn-small" onClick={() => startEdit(m)}>
                        Cambiar
                      </button>
                      <button className="icon-button" title="Borrar" aria-label="Borrar revisión" onClick={() => setToDelete(m)}>
                        🗑️
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <ConfirmDialog
        open={toDelete !== null}
        title="¿Borrar esta revisión?"
        confirmLabel="Sí, borrar"
        danger
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      >
        <p>Se borrará la revisión del {toDelete ? formatShortDate(toDelete.date) : ""}. Esto no se puede deshacer.</p>
      </ConfirmDialog>
    </div>
  );
}
