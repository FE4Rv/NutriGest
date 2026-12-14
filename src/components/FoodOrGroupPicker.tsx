import { useEffect, useState } from "react";
import SearchBox, { SearchOption } from "./SearchBox";
import { Food, FoodGroup, listFoodGroups, listFoods } from "../foods";
import { matchesSearch } from "../search";

export type FoodOrGroup =
  | { kind: "food"; id: number; name: string }
  | { kind: "group"; id: number; name: string }
  | { kind: "custom"; name: string };

type Props = {
  value: FoodOrGroup | null;
  onChange: (value: FoodOrGroup | null) => void;
};

const MAX_FOODS = 8;

export default function FoodOrGroupPicker({ value, onChange }: Props) {
  const [foods, setFoods] = useState<Food[]>([]);
  const [groups, setGroups] = useState<FoodGroup[]>([]);

  useEffect(() => {
    Promise.all([listFoods(), listFoodGroups()]).then(([f, g]) => {
      setFoods(f);
      setGroups(g);
    });
  }, []);

  if (value) {
    return (
      <div className="picker-selected">
        <span>
          {value.kind === "group" ? "📂 Todo el grupo: " : value.kind === "custom" ? "✏️ " : "🥄 "}
          <strong>{value.name}</strong>
        </span>
        <button type="button" className="btn btn-secondary btn-small" onClick={() => onChange(null)}>
          Cambiar
        </button>
      </div>
    );
  }

  const getOptions = (query: string): SearchOption[] => {
    const text = query.trim();
    const custom: SearchOption = {
      key: "custom",
      label: (
        <>
          ✏️ Escribir tal cual: <strong>«{text}»</strong>
        </>
      ),
      onSelect: () => onChange({ kind: "custom", name: text }),
    };
    const groupOptions = groups
      .filter((g) => matchesSearch(g.name, query))
      .map<SearchOption>((g) => ({
        key: `g${g.id}`,
        label: (
          <>
            📂 <strong>Todo el grupo:</strong> {g.name}
          </>
        ),
        onSelect: () => onChange({ kind: "group", id: g.id, name: g.name }),
      }));
    const foodOptions = foods
      .filter((f) => matchesSearch(f.name, query))
      .slice(0, MAX_FOODS)
      .map<SearchOption>((f) => ({
        key: `f${f.id}`,
        label: (
          <>
            🥄 {f.name}
            {f.group_name && <span className="muted"> · {f.group_name}</span>}
          </>
        ),
        onSelect: () => onChange({ kind: "food", id: f.id, name: f.name }),
      }));
    return [custom, ...groupOptions, ...foodOptions];
  };

  return (
    <SearchBox
      placeholder="Escribe un alimento o un grupo (por ejemplo: zanahoria, frutos secos)…"
      getOptions={getOptions}
      maxResults={14}
    />
  );
}
