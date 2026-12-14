import { useCallback, useEffect, useMemo, useState } from "react";
import RecipeEditor from "./RecipeEditor";
import { Food, listFoods } from "../../foods";
import { listAllIngredients, listRecipes, RecipeIngredient, RecipeSummary } from "../../recipes";
import { buildIngredientsMap, recipeTotals } from "../../nutrition";
import { formatDecimal } from "../../numbers";
import { matchesSearch } from "../../search";

export default function RecipesPanel() {
  const [recipes, setRecipes] = useState<RecipeSummary[]>([]);
  const [foods, setFoods] = useState<Food[]>([]);
  const [ingredients, setIngredients] = useState<RecipeIngredient[]>([]);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<{ recipe: RecipeSummary | null } | null>(null);

  const load = useCallback(async () => {
    const [r, f, i] = await Promise.all([listRecipes(), listFoods(), listAllIngredients()]);
    setRecipes(r);
    setFoods(f);
    setIngredients(i);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const foodsById = useMemo(() => new Map(foods.map((f) => [f.id, f])), [foods]);
  const byRecipe = useMemo(() => buildIngredientsMap(ingredients), [ingredients]);
  const filtered = recipes.filter((r) => matchesSearch(r.name, search));

  return (
    <>
      <div className="toolbar">
        <input
          className="big-input"
          type="search"
          placeholder="Buscar receta…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <button className="btn btn-primary" onClick={() => setEditing({ recipe: null })}>
          ➕ Nueva receta
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state">
          {recipes.length === 0
            ? "Todavía no hay recetas. Pulsa «Nueva receta» para crear la primera."
            : "Ninguna receta coincide con la búsqueda."}
        </div>
      ) : (
        <ul className="recipe-grid">
          {filtered.map((r) => {
            const totals = recipeTotals(byRecipe.get(r.id) ?? [], foodsById);
            const kcal100 = totals.grams > 0 ? (totals.nutrients.kcal * 100) / totals.grams : null;
            return (
              <li key={r.id}>
                <button className="recipe-card" onClick={() => setEditing({ recipe: r })}>
                  <strong>📖 {r.name}</strong>
                  <span className="muted">
                    {r.ingredient_count === 1 ? "1 ingrediente" : `${r.ingredient_count} ingredientes`} ·{" "}
                    {formatDecimal(r.total_grams, 0)} g
                  </span>
                  {kcal100 !== null && (
                    <span className="muted">
                      {formatDecimal(totals.nutrients.kcal, 0)} kcal en total · {formatDecimal(kcal100, 0)} kcal/100 g
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <RecipeEditor
        open={editing !== null}
        recipe={editing?.recipe ?? null}
        onClose={() => setEditing(null)}
        onChanged={load}
      />
    </>
  );
}
