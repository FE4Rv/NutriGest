import { useEffect, useState } from "react";
import SearchBox, { SearchOption } from "../SearchBox";
import ItemRow from "./ItemRow";
import NutrientsLine from "./NutrientsLine";
import { DietItem, DietMeal, NewDietItem } from "../../diets";
import { sumNutrients } from "../../nutrition";
import { matchesSearch } from "../../search";
import { formatDecimal } from "../../numbers";
import { EditorData, nutrientsOf } from "./editorData";

type Props = {
  meal: DietMeal;
  items: DietItem[];
  data: EditorData;
  isFirst: boolean;
  isLast: boolean;
  onRename: (name: string) => void;
  onMove: (direction: -1 | 1) => void;
  onDelete: () => void;
  onAddItem: (item: NewDietItem) => void;
  onUpdateItem: (item: DietItem, values: Pick<DietItem, "grams" | "display_qty">) => void;
  onDeleteItem: (item: DietItem) => void;
};

const MAX_FOODS = 8;
const MAX_RECIPES = 4;

export default function MealCard({
  meal,
  items,
  data,
  isFirst,
  isLast,
  onRename,
  onMove,
  onDelete,
  onAddItem,
  onUpdateItem,
  onDeleteItem,
}: Props) {
  const [name, setName] = useState(meal.name);
  useEffect(() => setName(meal.name), [meal.name]);

  const totals = sumNutrients(items.map((i) => nutrientsOf(i, data)).filter((n) => n !== null));

  const getOptions = (query: string): SearchOption[] => {
    const text = query.trim();
    const recipes = data.recipes
      .filter((r) => matchesSearch(r.name, query))
      .slice(0, MAX_RECIPES)
      .map<SearchOption>((r) => ({
        key: `r${r.id}`,
        label: (
          <>
            📖 <strong>{r.name}</strong>
            <span className="muted"> · receta, {formatDecimal(r.total_grams, 0)} g</span>
          </>
        ),
        onSelect: () => onAddItem({ kind: "recipe", id: r.id, grams: r.total_grams > 0 ? r.total_grams : 100 }),
      }));
    const foods = data.foods
      .filter((f) => matchesSearch(f.name, query))
      .slice(0, MAX_FOODS)
      .map<SearchOption>((f) => ({
        key: `f${f.id}`,
        label: (
          <>
            🥄 {f.name}
            <span className="muted"> · {formatDecimal(f.kcal, 0)} kcal/100 g</span>
          </>
        ),
        onSelect: () => onAddItem({ kind: "food", id: f.id, grams: 100 }),
      }));
    const custom: SearchOption = {
      key: "custom",
      label: (
        <>
          ✏️ Escribir tal cual: <strong>«{text}»</strong> <span className="muted">(sin calorías)</span>
        </>
      ),
      onSelect: () => onAddItem({ kind: "custom", name: text }),
    };
    return [...recipes, ...foods, custom];
  };

  return (
    <div className="meal-card">
      <div className="meal-header">
        <input
          className="meal-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onBlur={() => (name.trim() === "" ? setName(meal.name) : name !== meal.name && onRename(name))}
          onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
          aria-label="Nombre de la comida"
        />
        {items.length > 0 && <NutrientsLine n={totals} />}
        <div className="meal-buttons">
          <button className="icon-button" title="Subir" aria-label="Subir comida" disabled={isFirst} onClick={() => onMove(-1)}>
            ▲
          </button>
          <button className="icon-button" title="Bajar" aria-label="Bajar comida" disabled={isLast} onClick={() => onMove(1)}>
            ▼
          </button>
          <button className="icon-button" title="Borrar comida" aria-label="Borrar comida" onClick={onDelete}>
            🗑️
          </button>
        </div>
      </div>

      {items.length > 0 && (
        <ul className="diet-items">
          {items.map((i) => (
            <ItemRow
              key={i.id}
              item={i}
              data={data}
              onChange={(values) => onUpdateItem(i, values)}
              onDelete={() => onDeleteItem(i)}
            />
          ))}
        </ul>
      )}

      <SearchBox
        placeholder="➕ Añadir: escribe un alimento, una receta o cualquier texto…"
        getOptions={getOptions}
        maxResults={MAX_FOODS + MAX_RECIPES + 1}
      />
    </div>
  );
}
