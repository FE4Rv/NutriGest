import { useEffect, useMemo, useState } from "react";
import { Food, FoodGroup, listFoodGroups, listFoods } from "../foods";
import { matchesSearch } from "../search";

export type FoodOrGroup = { kind: "food" | "group"; id: number; name: string };

type Props = {
  value: FoodOrGroup | null;
  onChange: (value: FoodOrGroup | null) => void;
};

const MAX_FOODS = 8;

export default function FoodOrGroupPicker({ value, onChange }: Props) {
  const [foods, setFoods] = useState<Food[]>([]);
  const [groups, setGroups] = useState<FoodGroup[]>([]);
  const [search, setSearch] = useState("");

  useEffect(() => {
    Promise.all([listFoods(), listFoodGroups()]).then(([f, g]) => {
      setFoods(f);
      setGroups(g);
    });
  }, []);

  const matchingGroups = useMemo(
    () => (search.trim() === "" ? [] : groups.filter((g) => matchesSearch(g.name, search))),
    [groups, search],
  );
  const matchingFoods = useMemo(
    () => (search.trim() === "" ? [] : foods.filter((f) => matchesSearch(f.name, search))),
    [foods, search],
  );

  if (value) {
    return (
      <div className="picker-selected">
        <span>
          {value.kind === "group" ? "📂 Todo el grupo: " : "🥄 "}
          <strong>{value.name}</strong>
        </span>
        <button type="button" className="btn btn-secondary btn-small" onClick={() => onChange(null)}>
          Cambiar
        </button>
      </div>
    );
  }

  const choose = (v: FoodOrGroup) => {
    onChange(v);
    setSearch("");
  };

  return (
    <div className="picker">
      <input
        className="big-input"
        type="search"
        placeholder="Escribe un alimento o un grupo (por ejemplo: leche, frutos secos)…"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      {search.trim() !== "" && (
        <ul className="picker-results">
          {matchingGroups.map((g) => (
            <li key={`g${g.id}`}>
              <button type="button" onClick={() => choose({ kind: "group", id: g.id, name: g.name })}>
                📂 <strong>Todo el grupo:</strong> {g.name}
              </button>
            </li>
          ))}
          {matchingFoods.slice(0, MAX_FOODS).map((f) => (
            <li key={`f${f.id}`}>
              <button type="button" onClick={() => choose({ kind: "food", id: f.id, name: f.name })}>
                🥄 {f.name}
                {f.group_name && <span className="muted"> · {f.group_name}</span>}
              </button>
            </li>
          ))}
          {matchingGroups.length === 0 && matchingFoods.length === 0 && (
            <li className="picker-empty">No hay ningún alimento ni grupo con ese nombre.</li>
          )}
          {matchingFoods.length > MAX_FOODS && (
            <li className="picker-empty">Hay más resultados: escribe más letras para afinar.</li>
          )}
        </ul>
      )}
    </div>
  );
}
