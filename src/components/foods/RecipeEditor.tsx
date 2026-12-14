import { useCallback, useEffect, useMemo, useState } from "react";
import Modal from "../Modal";
import ConfirmDialog from "../ConfirmDialog";
import SearchBox, { SearchOption } from "../SearchBox";
import FoodEditor from "./FoodEditor";
import GramsInput from "../GramsInput";
import AutoTextarea from "../AutoTextarea";
import { Food, FoodGroup, listFoodGroups, listFoods } from "../../foods";
import {
  countRecipeUsage,
  createRecipe,
  deleteRecipe,
  listIngredients,
  RecipeIngredient,
  RecipeSummary,
  removeIngredient,
  setIngredient,
  updateRecipe,
} from "../../recipes";
import { foodNutrients, recipeTotals, scaleNutrients } from "../../nutrition";
import { formatDecimal } from "../../numbers";
import { matchesSearch } from "../../search";

type Props = {
  recipe: RecipeSummary | null;
  open: boolean;
  onClose: () => void;
  onChanged: () => void;
};

const MAX_FOODS = 8;

export default function RecipeEditor({ recipe, open, onClose, onChanged }: Props) {
  const [recipeId, setRecipeId] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [instructions, setInstructions] = useState("");
  const [ingredients, setIngredients] = useState<RecipeIngredient[]>([]);
  const [foods, setFoods] = useState<Food[]>([]);
  const [groups, setGroups] = useState<FoodGroup[]>([]);
  const [newFoodName, setNewFoodName] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [deleteState, setDeleteState] = useState<{ usage: number } | null>(null);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [pdfMessage, setPdfMessage] = useState<string | null>(null);

  const foodsById = useMemo(() => new Map(foods.map((f) => [f.id, f])), [foods]);

  const loadFoods = useCallback(
    () =>
      Promise.all([listFoods(), listFoodGroups()]).then(([f, g]) => {
        setFoods(f);
        setGroups(g);
      }),
    [],
  );

  useEffect(() => {
    if (!open) return;
    setRecipeId(recipe?.id ?? null);
    setName(recipe?.name ?? "");
    setInstructions(recipe?.instructions ?? "");
    setIngredients([]);
    setMessage(null);
    setError(null);
    setPdfMessage(null);
    loadFoods();
    if (recipe) listIngredients(recipe.id).then(setIngredients);
  }, [open, recipe, loadFoods]);

  async function ensureRecipeId(): Promise<number> {
    if (recipeId !== null) return recipeId;
    const id = await createRecipe(name.trim() || "Receta sin nombre");
    setRecipeId(id);
    if (name.trim() === "") setName("Receta sin nombre");
    onChanged();
    return id;
  }

  async function reloadIngredients(id: number) {
    setIngredients(await listIngredients(id));
    onChanged();
  }

  async function addFood(foodId: number) {
    const id = await ensureRecipeId();
    if (ingredients.some((i) => i.food_id === foodId)) {
      setMessage("Ese alimento ya está en la receta: cambia sus gramos en la lista.");
      return;
    }
    setMessage(null);
    await setIngredient(id, foodId, 100);
    await reloadIngredients(id);
  }

  async function changeGrams(foodId: number, grams: number) {
    if (recipeId === null) return;
    await setIngredient(recipeId, foodId, grams);
    await reloadIngredients(recipeId);
  }

  async function remove(foodId: number) {
    if (recipeId === null) return;
    await removeIngredient(recipeId, foodId);
    await reloadIngredients(recipeId);
  }

  async function handleSave() {
    if (name.trim() === "") return setError("Escribe el nombre de la receta.");
    const id = await ensureRecipeId();
    await updateRecipe(id, name, instructions);
    onChanged();
    onClose();
  }

  async function handlePdf() {
    setError(null);
    setPdfMessage(null);
    if (name.trim() === "") return setError("Escribe el nombre de la receta.");
    if (ingredients.length === 0 && instructions.trim() === "")
      return setError("Añade algún ingrediente o la preparación antes de descargar el PDF.");
    setPdfBusy(true);
    try {
      const id = await ensureRecipeId();
      await updateRecipe(id, name, instructions);
      onChanged();
      const { exportRecipePdf } = await import("../../pdf/exportRecipePdf");
      if (await exportRecipePdf({ id, name: name.trim(), instructions })) setPdfMessage("PDF guardado ✔");
    } catch (e) {
      setError(`No se pudo crear el PDF: ${String(e)}`);
    } finally {
      setPdfBusy(false);
    }
  }

  async function askDelete() {
    if (recipeId === null) return onClose();
    setDeleteState({ usage: await countRecipeUsage(recipeId) });
  }

  async function handleDelete() {
    if (recipeId === null) return;
    await deleteRecipe(recipeId);
    setDeleteState(null);
    onChanged();
    onClose();
  }

  const getOptions = (query: string): SearchOption[] => {
    const matches = foods.filter((f) => matchesSearch(f.name, query));
    const options = matches.slice(0, MAX_FOODS).map<SearchOption>((f) => ({
      key: `f${f.id}`,
      label: (
        <>
          🥄 {f.name}
          {f.group_name && <span className="muted"> · {f.group_name}</span>}
        </>
      ),
      onSelect: () => addFood(f.id),
    }));
    options.push({
      key: "new",
      label: (
        <>
          ➕ Crear un alimento nuevo: <strong>«{query.trim()}»</strong>
        </>
      ),
      onSelect: () => setNewFoodName(query.trim()),
    });
    return options;
  };

  const totals = recipeTotals(ingredients, foodsById);
  const per100 = totals.grams > 0 ? scaleNutrients(totals.nutrients, 100 / totals.grams) : null;

  return (
    <>
      <Modal
        open={open}
        wide
        title={recipe ? "Receta" : "Nueva receta"}
        onClose={onClose}
        footer={
          <>
            {recipeId !== null && (
              <button className="btn btn-danger-outline push-left" onClick={askDelete}>
                🗑️ Borrar receta
              </button>
            )}
            <button className="btn btn-secondary" onClick={handlePdf} disabled={pdfBusy}>
              {pdfBusy ? "Creando PDF…" : "📄 Descargar PDF"}
            </button>
            <button className="btn btn-primary" onClick={handleSave}>
              Guardar y cerrar
            </button>
          </>
        }
      >
        <label className="field-block">
          <span className="field-label">Nombre de la receta</span>
          <input
            className="big-input wide"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Por ejemplo: Crema de calabacín"
            autoFocus={!recipe}
          />
        </label>

        <h3 className="form-section">Ingredientes</h3>
        {ingredients.length === 0 ? (
          <p className="muted">Todavía no hay ingredientes. Búscalos abajo.</p>
        ) : (
          <div className="table-wrap flat">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Ingrediente</th>
                  <th className="num">Gramos</th>
                  <th className="num">Kcal</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {ingredients.map((i) => {
                  const food = foodsById.get(i.food_id);
                  return (
                    <tr key={i.food_id}>
                      <td>{food?.name ?? "—"}</td>
                      <td className="num">
                        <GramsInput value={i.grams} onCommit={(g) => changeGrams(i.food_id, g)} />
                      </td>
                      <td className="num">{food ? formatDecimal(foodNutrients(food, i.grams).kcal, 0) : "—"}</td>
                      <td className="row-actions">
                        <button className="icon-button" title="Quitar" aria-label="Quitar ingrediente" onClick={() => remove(i.food_id)}>
                          ✕
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="add-row">
          <SearchBox
            placeholder="➕ Añadir ingrediente: escribe su nombre…"
            getOptions={getOptions}
            maxResults={MAX_FOODS + 1}
          />
        </div>
        {message && <p className="warning">{message}</p>}

        {ingredients.length > 0 && per100 && (
          <div className="totals-strip">
            <span>
              <strong>Total:</strong> {formatDecimal(totals.grams, 0)} g · {formatDecimal(totals.nutrients.kcal, 0)} kcal
            </span>
            <span className="muted">
              Por 100 g: {formatDecimal(per100.kcal, 0)} kcal · P {formatDecimal(per100.protein_g)} g · G{" "}
              {formatDecimal(per100.fat_g)} g · HC {formatDecimal(per100.carbs_g)} g
            </span>
          </div>
        )}

        <label className="field-block form-section">
          <span className="field-label">Preparación (opcional)</span>
          <AutoTextarea
            className="big-input wide"
            minRows={4}
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            placeholder={"Escribe cada paso en una línea nueva (pulsa Intro entre pasos).\nEn el PDF saldrán numerados."}
          />
        </label>
        {error && <p className="error">{error}</p>}
        {pdfMessage && <p className="success">{pdfMessage}</p>}
      </Modal>

      <FoodEditor
        open={newFoodName !== null}
        food={null}
        groups={groups}
        initialName={newFoodName ?? ""}
        onClose={() => setNewFoodName(null)}
        onSaved={async (id) => {
          setNewFoodName(null);
          await loadFoods();
          await addFood(id);
        }}
        onDeleted={() => setNewFoodName(null)}
      />

      <ConfirmDialog
        open={deleteState !== null}
        title={deleteState && deleteState.usage > 0 ? "No se puede borrar" : "¿Borrar esta receta?"}
        confirmLabel={deleteState && deleteState.usage > 0 ? "Entendido" : "Sí, borrar"}
        danger={!deleteState || deleteState.usage === 0}
        onConfirm={deleteState && deleteState.usage > 0 ? () => setDeleteState(null) : handleDelete}
        onCancel={() => setDeleteState(null)}
      >
        <p>
          {deleteState && deleteState.usage > 0
            ? `Esta receta se usa en ${deleteState.usage} elemento(s) de dietas. Quítala de esas dietas primero.`
            : `Se borrará «${name}» con sus ingredientes. Esto no se puede deshacer.`}
        </p>
      </ConfirmDialog>
    </>
  );
}
