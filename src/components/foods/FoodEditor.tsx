import { useEffect, useState } from "react";
import Modal from "../Modal";
import ConfirmDialog from "../ConfirmDialog";
import { countFoodUsage, createFood, deleteFood, estimateKcal, Food, FoodGroup, updateFood } from "../../foods";
import { decimalToInput, formatDecimal, parseDecimal } from "../../numbers";

type Props = {
  food: Food | null;
  open: boolean;
  groups: FoodGroup[];
  initialName?: string;
  onClose: () => void;
  onSaved: (id: number) => void;
  onDeleted: () => void;
};

type Form = { name: string; group: string; kcal: string; protein: string; fat: string; carbs: string; fiber: string };

const EMPTY: Form = { name: "", group: "", kcal: "", protein: "", fat: "", carbs: "", fiber: "" };

export default function FoodEditor({ food, open, groups, initialName, onClose, onSaved, onDeleted }: Props) {
  const [form, setForm] = useState<Form>(EMPTY);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [usage, setUsage] = useState<{ recipes: number; diets: number } | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setForm(
      food
        ? {
            name: food.name,
            group: food.food_group_id === null ? "" : String(food.food_group_id),
            kcal: decimalToInput(food.kcal),
            protein: decimalToInput(food.protein_g),
            fat: decimalToInput(food.fat_g),
            carbs: decimalToInput(food.carbs_g),
            fiber: decimalToInput(food.fiber_g),
          }
        : { ...EMPTY, name: initialName ?? "" },
    );
  }, [open, food, initialName]);

  const update = (key: keyof Form, value: string) => setForm((f) => ({ ...f, [key]: value }));
  const num = (s: string) => parseDecimal(s) ?? 0;
  const estimated = estimateKcal(num(form.protein), num(form.fat), num(form.carbs), num(form.fiber));

  async function handleSave() {
    if (form.name.trim() === "") return setError("Escribe el nombre del alimento.");
    const bad = (["kcal", "protein", "fat", "carbs", "fiber"] as const).find(
      (k) => form[k].trim() !== "" && parseDecimal(form[k]) === null,
    );
    if (bad) return setError("Revisa los números: usa solo cifras y una coma para los decimales.");
    const input = {
      name: form.name,
      food_group_id: form.group === "" ? null : Number(form.group),
      kcal: form.kcal.trim() === "" ? Math.round(estimated * 10) / 10 : num(form.kcal),
      protein_g: num(form.protein),
      fat_g: num(form.fat),
      carbs_g: num(form.carbs),
      fiber_g: num(form.fiber),
    };
    try {
      if (food) {
        await updateFood(food.id, input);
        onSaved(food.id);
      } else {
        onSaved(await createFood(input));
      }
    } catch (e) {
      setError(`No se pudo guardar: ${String(e)}`);
    }
  }

  async function askDelete() {
    if (!food) return;
    setUsage(await countFoodUsage(food.id));
    setConfirmDelete(true);
  }

  async function handleDelete() {
    if (!food) return;
    await deleteFood(food.id);
    setConfirmDelete(false);
    onDeleted();
  }

  const inUse = usage !== null && usage.recipes + usage.diets > 0;

  return (
    <>
      <Modal
        open={open}
        title={food ? "Cambiar alimento" : "Nuevo alimento"}
        onClose={onClose}
        footer={
          <>
            {food && (
              <button className="btn btn-danger-outline push-left" onClick={askDelete}>
                🗑️ Borrar
              </button>
            )}
            <button className="btn btn-secondary" onClick={onClose}>
              Cancelar
            </button>
            <button className="btn btn-primary" onClick={handleSave}>
              Guardar
            </button>
          </>
        }
      >
        <div className="form-grid">
          <label className="full-width">
            Nombre
            <input
              className="big-input"
              value={form.name}
              onChange={(e) => update("name", e.target.value)}
              autoFocus
              placeholder="Por ejemplo: Pan de espelta de la panadería"
            />
          </label>
          <label className="full-width">
            Grupo (opcional)
            <select className="big-input" value={form.group} onChange={(e) => update("group", e.target.value)}>
              <option value="">Sin grupo</option>
              {groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p className="hint form-section">Valores por cada 100 g (los que no sepas, déjalos vacíos):</p>
        <div className="measure-grid">
          <label>
            Proteínas (g)
            <input className="big-input" inputMode="decimal" value={form.protein} onChange={(e) => update("protein", e.target.value)} />
          </label>
          <label>
            Grasas (g)
            <input className="big-input" inputMode="decimal" value={form.fat} onChange={(e) => update("fat", e.target.value)} />
          </label>
          <label>
            Hidratos (g)
            <input className="big-input" inputMode="decimal" value={form.carbs} onChange={(e) => update("carbs", e.target.value)} />
          </label>
          <label>
            Fibra (g)
            <input className="big-input" inputMode="decimal" value={form.fiber} onChange={(e) => update("fiber", e.target.value)} />
          </label>
          <label>
            Kcal
            <input
              className="big-input"
              inputMode="decimal"
              value={form.kcal}
              onChange={(e) => update("kcal", e.target.value)}
              placeholder={estimated > 0 ? formatDecimal(estimated, 0) : ""}
            />
          </label>
        </div>
        {form.kcal.trim() === "" && estimated > 0 && (
          <p className="hint form-section">Si dejas las kcal vacías se calcularán solas: unas {formatDecimal(estimated, 0)} kcal.</p>
        )}
        {error && <p className="error">{error}</p>}
      </Modal>

      <ConfirmDialog
        open={confirmDelete}
        title={inUse ? "No se puede borrar" : "¿Borrar este alimento?"}
        confirmLabel={inUse ? "Entendido" : "Sí, borrar"}
        danger={!inUse}
        onConfirm={inUse ? () => setConfirmDelete(false) : handleDelete}
        onCancel={() => setConfirmDelete(false)}
      >
        {inUse ? (
          <p>
            Este alimento se usa en {usage!.recipes > 0 && `${usage!.recipes} receta(s)`}
            {usage!.recipes > 0 && usage!.diets > 0 && " y en "}
            {usage!.diets > 0 && `${usage!.diets} elemento(s) de dietas`}. Quítalo de ahí primero.
          </p>
        ) : (
          <p>Se borrará «{food?.name}». Esto no se puede deshacer.</p>
        )}
      </ConfirmDialog>
    </>
  );
}
