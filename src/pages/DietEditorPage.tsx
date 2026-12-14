import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router";
import AutoTextarea from "../components/AutoTextarea";
import ConfirmDialog from "../components/ConfirmDialog";
import MealCard from "../components/diet/MealCard";
import NutrientsLine from "../components/diet/NutrientsLine";
import WeekOverview from "../components/diet/WeekOverview";
import CopyDayDialog from "../components/diet/CopyDayDialog";
import { EditorData, hitsOf, itemLabel, nutrientsOf } from "../components/diet/editorData";
import {
  addItem,
  addMeal,
  copyDay,
  DAY_NAMES,
  deleteItem,
  deleteMeal,
  Diet,
  DietItem,
  DietMeal,
  getDiet,
  listItems,
  listMeals,
  NewDietItem,
  renameMeal,
  setCurrentDiet,
  swapMealPositions,
  updateDiet,
  updateItem,
} from "../diets";
import { listFoods } from "../foods";
import { listAllIngredients, listRecipes } from "../recipes";
import { listRestrictions, RESTRICTION_LABELS, restrictionName } from "../restrictions";
import { buildIngredientsMap, Nutrients, scaleNutrients, sumNutrients, ZERO } from "../nutrition";
import { fullName, getPatient, Patient } from "../patients";
import { formatDecimal } from "../numbers";

type View = "week" | number;

function macroShare(n: Nutrients) {
  const p = n.protein_g * 4;
  const f = n.fat_g * 9;
  const c = n.carbs_g * 4;
  const total = p + f + c;
  if (total === 0) return null;
  return { p: (p / total) * 100, f: (f / total) * 100, c: (c / total) * 100 };
}

export default function DietEditorPage() {
  const { id, dietId } = useParams();
  const patientId = Number(id);
  const navigate = useNavigate();

  const [diet, setDiet] = useState<Diet | null>(null);
  const [patient, setPatient] = useState<Patient | null>(null);
  const [meals, setMeals] = useState<DietMeal[]>([]);
  const [items, setItems] = useState<DietItem[]>([]);
  const [data, setData] = useState<EditorData | null>(null);
  const [view, setView] = useState<View>(1);
  const [title, setTitle] = useState("");
  const [startDate, setStartDate] = useState("");
  const [notes, setNotes] = useState("");
  const [copyFrom, setCopyFrom] = useState<number | null>(null);
  const [mealToDelete, setMealToDelete] = useState<DietMeal | null>(null);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    const [m, i] = await Promise.all([listMeals(Number(dietId)), listItems(Number(dietId))]);
    setMeals(m);
    setItems(i);
  }, [dietId]);

  useEffect(() => {
    (async () => {
      const d = await getDiet(Number(dietId));
      if (!d) return setError("Esta dieta ya no existe.");
      const [p, foods, recipes, ingredients, restrictions] = await Promise.all([
        getPatient(d.patient_id),
        listFoods(),
        listRecipes(),
        listAllIngredients(),
        listRestrictions(d.patient_id),
      ]);
      setDiet(d);
      setPatient(p);
      setTitle(d.title ?? "");
      setStartDate(d.start_date);
      setNotes(d.notes ?? "");
      setData({
        foods,
        foodsById: new Map(foods.map((f) => [f.id, f])),
        recipes,
        recipeNames: new Map(recipes.map((r) => [r.id, r.name])),
        ctx: { foods: new Map(foods.map((f) => [f.id, f])), ingredientsByRecipe: buildIngredientsMap(ingredients) },
        restrictions,
      });
      await reload();
    })().catch((e) => setError(String(e)));
  }, [dietId, reload]);

  const itemsByMeal = useMemo(() => {
    const map = new Map<number, DietItem[]>();
    for (const i of items) map.set(i.diet_meal_id, [...(map.get(i.diet_meal_id) ?? []), i]);
    return map;
  }, [items]);

  const dayTotals = useMemo(() => {
    if (!data) return Array.from({ length: 7 }, () => ZERO);
    return Array.from({ length: 7 }, (_, d) =>
      sumNutrients(
        meals
          .filter((m) => m.day === d + 1)
          .flatMap((m) => itemsByMeal.get(m.id) ?? [])
          .map((i) => nutrientsOf(i, data))
          .filter((n) => n !== null),
      ),
    );
  }, [meals, itemsByMeal, data]);

  const daysWithFood = dayTotals.filter((t) => t.kcal > 0);
  const weeklyAverage =
    daysWithFood.length > 0 ? scaleNutrients(sumNutrients(daysWithFood), 1 / daysWithFood.length) : null;

  const warnings = useMemo(() => {
    if (!data) return [];
    return meals.flatMap((m) =>
      (itemsByMeal.get(m.id) ?? []).flatMap((i) =>
        hitsOf(i, data).map((h) => ({ meal: m, item: i, hit: h })),
      ),
    );
  }, [meals, itemsByMeal, data]);

  const warningDays = new Set(warnings.map((w) => w.meal.day));

  if (error) {
    return (
      <section>
        <button className="btn btn-link" onClick={() => navigate(`/pacientes/${patientId}?tab=diets`)}>
          ← Volver
        </button>
        <div className="empty-state">{error}</div>
      </section>
    );
  }
  if (!diet || !data || !patient) return null;

  const saveHeader = (values: Partial<Pick<Diet, "title" | "start_date" | "notes">>) => {
    const next = { title, start_date: startDate, notes, ...values };
    if (!next.start_date) return;
    updateDiet(diet.id, next).then(() => setDiet({ ...diet, ...next }));
  };

  async function handlePdf() {
    if (!diet) return;
    setPdfBusy(true);
    setMessage(null);
    setError(null);
    try {
      const { exportDietPdf } = await import("../pdf/exportDietPdf");
      if (await exportDietPdf(diet.id)) setMessage("PDF guardado ✔");
    } catch (e) {
      setMessage(`No se pudo crear el PDF: ${String(e)}`);
    } finally {
      setPdfBusy(false);
    }
  }

  const run = (action: Promise<unknown>) => action.then(reload).catch((e) => setMessage(`Algo ha fallado: ${String(e)}`));

  const day = typeof view === "number" ? view : null;
  const dayMeals = day === null ? [] : meals.filter((m) => m.day === day).sort((a, b) => a.position - b.position);
  const dayShare = day === null ? null : macroShare(dayTotals[day - 1]);

  return (
    <section>
      <button className="btn btn-link" onClick={() => navigate(`/pacientes/${patientId}?tab=diets`)}>
        ← Volver a {fullName(patient)}
      </button>

      <div className="page-header">
        <div>
          <h1>
            Dieta de {fullName(patient)}
            {diet.is_current === 1 ? (
              <span className="badge badge-accent">Actual</span>
            ) : (
              <button
                className="btn btn-secondary btn-small"
                onClick={async () => {
                  await setCurrentDiet(patient.id, diet.id);
                  setDiet({ ...diet, is_current: 1 });
                }}
              >
                ⭐ Marcar como actual
              </button>
            )}
          </h1>
          <p className="subtitle">Los cambios se guardan solos.</p>
        </div>
        <div className="header-actions">
          <button className="btn btn-primary btn-large" onClick={handlePdf} disabled={pdfBusy}>
            {pdfBusy ? "Creando PDF…" : "📄 Descargar PDF"}
          </button>
        </div>
      </div>
      {message && <p className={message.endsWith("✔") ? "success" : "error"}>{message}</p>}

      <div className="card diet-meta">
        <label>
          Nombre (opcional, solo para ti)
          <input
            className="big-input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={() => saveHeader({ title })}
            placeholder="Por ejemplo: Fase 2 – mantenimiento"
          />
        </label>
        <label>
          Fecha de inicio
          <input
            className="big-input"
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            onBlur={() => saveHeader({ start_date: startDate })}
          />
        </label>
        <label className="full-width">
          Notas para el paciente (salen en el PDF solo si escribes algo)
          <AutoTextarea
            className="big-input"
            minRows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            onBlur={() => saveHeader({ notes })}
            placeholder="Por ejemplo: beber 1,5–2 litros de agua al día…"
          />
        </label>
      </div>

      {warnings.length > 0 && (
        <div className="alert-danger">
          <strong>⚠️ Atención: hay alimentos que este paciente no debe o no quiere tomar</strong>
          <ul>
            {warnings.map((w, i) => (
              <li key={i}>
                <button className="btn-inline" onClick={() => setView(w.meal.day)}>
                  {DAY_NAMES[w.meal.day - 1]} · {w.meal.name}
                </button>
                : {itemLabel(w.item, data)} — {RESTRICTION_LABELS[w.hit.restriction.type].one.toLowerCase()} a{" "}
                {restrictionName(w.hit.restriction).toLowerCase()}
                {w.hit.via && ` (lleva ${w.hit.via})`}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="totals-strip">
        <span className="totals-label">Media por día de la semana</span>
        {weeklyAverage ? <NutrientsLine n={weeklyAverage} strong /> : <span className="muted">Todavía no hay alimentos.</span>}
      </div>

      <div className="day-tabs">
        <button className={view === "week" ? "active" : ""} onClick={() => setView("week")}>
          <span>📅 Semana</span>
          <small>vista completa</small>
        </button>
        {DAY_NAMES.map((name, i) => (
          <button key={name} className={view === i + 1 ? "active" : ""} onClick={() => setView(i + 1)}>
            <span>
              {warningDays.has(i + 1) && "⚠️ "}
              {name}
            </span>
            <small>{dayTotals[i].kcal > 0 ? `${formatDecimal(dayTotals[i].kcal, 0)} kcal` : "vacío"}</small>
          </button>
        ))}
      </div>

      {view === "week" ? (
        <WeekOverview meals={meals} items={items} data={data} dayTotals={dayTotals} onOpenDay={(d) => setView(d)} />
      ) : (
        <div className="day-layout">
          <div className="stack">
            {dayMeals.length === 0 && <div className="empty-state">Este día no tiene comidas. Añade una abajo.</div>}
            {dayMeals.map((m, idx) => (
              <MealCard
                key={m.id}
                meal={m}
                items={itemsByMeal.get(m.id) ?? []}
                data={data}
                isFirst={idx === 0}
                isLast={idx === dayMeals.length - 1}
                onRename={(name) => run(renameMeal(m.id, name))}
                onMove={(dir) => run(swapMealPositions(m, dayMeals[idx + dir]))}
                onDelete={() =>
                  (itemsByMeal.get(m.id) ?? []).length > 0 ? setMealToDelete(m) : run(deleteMeal(m.id))
                }
                onAddItem={(item: NewDietItem) => run(addItem(m.id, item))}
                onUpdateItem={(item, values) => run(updateItem(item.id, values))}
                onDeleteItem={(item) => run(deleteItem(item.id))}
              />
            ))}
            <div className="button-row no-margin">
              <button className="btn btn-secondary" onClick={() => run(addMeal(diet.id, view, "Nueva comida"))}>
                ➕ Añadir otra comida
              </button>
              <button className="btn btn-secondary" onClick={() => setCopyFrom(view)}>
                📋 Copiar este día a otros días…
              </button>
            </div>
          </div>

          <aside className="card day-summary">
            <h2>Total del {DAY_NAMES[view - 1].toLowerCase()}</h2>
            <div className="big-number">
              {formatDecimal(dayTotals[view - 1].kcal, 0)} <small>kcal</small>
            </div>
            <dl>
              <dt>Proteínas</dt>
              <dd>
                {formatDecimal(dayTotals[view - 1].protein_g, 0)} g
                {dayShare && <span className="muted"> · {formatDecimal(dayShare.p, 0)} %</span>}
              </dd>
              <dt>Grasas</dt>
              <dd>
                {formatDecimal(dayTotals[view - 1].fat_g, 0)} g
                {dayShare && <span className="muted"> · {formatDecimal(dayShare.f, 0)} %</span>}
              </dd>
              <dt>Hidratos</dt>
              <dd>
                {formatDecimal(dayTotals[view - 1].carbs_g, 0)} g
                {dayShare && <span className="muted"> · {formatDecimal(dayShare.c, 0)} %</span>}
              </dd>
              <dt>Fibra</dt>
              <dd>{formatDecimal(dayTotals[view - 1].fiber_g, 0)} g</dd>
            </dl>
            <p className="hint no-margin">Los % son la parte de las calorías que viene de cada nutriente. Lo escrito «tal cual» no suma calorías.</p>
          </aside>
        </div>
      )}

      <CopyDayDialog
        fromDay={copyFrom}
        onClose={() => setCopyFrom(null)}
        onCopy={(toDays) => {
          const from = copyFrom;
          setCopyFrom(null);
          if (from !== null) run(copyDay(diet.id, from, toDays)).then(() => setMessage("Día copiado ✔"));
        }}
      />

      <ConfirmDialog
        open={mealToDelete !== null}
        title={`¿Borrar «${mealToDelete?.name}»?`}
        confirmLabel="Sí, borrar"
        danger
        onConfirm={() => {
          if (mealToDelete) run(deleteMeal(mealToDelete.id));
          setMealToDelete(null);
        }}
        onCancel={() => setMealToDelete(null)}
      >
        <p>Se borrará esta comida del {mealToDelete ? DAY_NAMES[mealToDelete.day - 1].toLowerCase() : ""} con todo lo que lleva.</p>
      </ConfirmDialog>
    </section>
  );
}
