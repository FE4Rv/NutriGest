import { useCallback, useEffect, useMemo, useState } from "react";
import FoodEditor from "./FoodEditor";
import { Food, FoodGroup, listFoodGroups, listFoods } from "../../foods";
import { formatDecimal } from "../../numbers";
import { matchesSearch } from "../../search";

const MAX_ROWS = 200;

type SourceFilter = "all" | "custom" | "bedca";

export default function FoodsPanel() {
  const [foods, setFoods] = useState<Food[]>([]);
  const [groups, setGroups] = useState<FoodGroup[]>([]);
  const [search, setSearch] = useState("");
  const [groupId, setGroupId] = useState<number | "all">("all");
  const [source, setSource] = useState<SourceFilter>("all");
  const [editing, setEditing] = useState<{ food: Food | null } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    () =>
      Promise.all([listFoods(), listFoodGroups()])
        .then(([f, g]) => {
          setFoods(f);
          setGroups(g);
        })
        .catch((e) => setError(String(e))),
    [],
  );

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(
    () =>
      foods.filter(
        (f) =>
          (groupId === "all" || f.food_group_id === groupId) &&
          (source === "all" || f.source === source) &&
          matchesSearch(f.name, search),
      ),
    [foods, search, groupId, source],
  );

  const customCount = foods.filter((f) => f.source === "custom").length;

  return (
    <>
      {error && <p className="error">No se pudieron cargar los alimentos: {error}</p>}

      <div className="toolbar">
        <input
          className="big-input"
          type="search"
          placeholder="Buscar alimento… (por ejemplo: yogur)"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          autoFocus
        />
        <select
          className="big-input"
          value={groupId}
          onChange={(e) => setGroupId(e.target.value === "all" ? "all" : Number(e.target.value))}
        >
          <option value="all">Todos los grupos</option>
          {groups.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>
        <div className="segmented">
          <button className={source === "all" ? "active" : ""} onClick={() => setSource("all")}>
            Todos
          </button>
          <button className={source === "custom" ? "active" : ""} onClick={() => setSource("custom")}>
            Míos ({customCount})
          </button>
          <button className={source === "bedca" ? "active" : ""} onClick={() => setSource("bedca")}>
            BEDCA
          </button>
        </div>
        <button className="btn btn-primary" onClick={() => setEditing({ food: null })}>
          ➕ Nuevo alimento
        </button>
      </div>

      <p className="muted">
        {filtered.length === foods.length ? `${foods.length} alimentos` : `${filtered.length} de ${foods.length} alimentos`}
        {filtered.length > MAX_ROWS && ` · se muestran los primeros ${MAX_ROWS}, escribe para afinar la búsqueda`}
        {" · valores por 100 g"}
      </p>

      {filtered.length === 0 ? (
        <div className="empty-state">
          {source === "custom" && customCount === 0
            ? "Todavía no has creado alimentos propios. Pulsa «Nuevo alimento» para añadir uno."
            : "Ningún alimento coincide con la búsqueda. Si no está, puedes crearlo con «Nuevo alimento»."}
        </div>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Alimento</th>
                <th>Grupo</th>
                <th className="num">Kcal</th>
                <th className="num">Proteínas (g)</th>
                <th className="num">Grasas (g)</th>
                <th className="num">Hidratos (g)</th>
                <th className="num">Fibra (g)</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {filtered.slice(0, MAX_ROWS).map((f) => (
                <tr key={f.id}>
                  <td>
                    {f.name}
                    {f.source === "custom" && <span className="tag">Mío</span>}
                  </td>
                  <td className="muted">{f.group_name ?? "—"}</td>
                  <td className="num">{formatDecimal(f.kcal, 0)}</td>
                  <td className="num">{formatDecimal(f.protein_g)}</td>
                  <td className="num">{formatDecimal(f.fat_g)}</td>
                  <td className="num">{formatDecimal(f.carbs_g)}</td>
                  <td className="num">{formatDecimal(f.fiber_g)}</td>
                  <td className="row-actions">
                    {f.source === "custom" && (
                      <button className="btn btn-secondary btn-small" onClick={() => setEditing({ food: f })}>
                        Cambiar
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <FoodEditor
        open={editing !== null}
        food={editing?.food ?? null}
        groups={groups}
        initialName={search}
        onClose={() => setEditing(null)}
        onSaved={() => {
          setEditing(null);
          load();
        }}
        onDeleted={() => {
          setEditing(null);
          load();
        }}
      />
    </>
  );
}
