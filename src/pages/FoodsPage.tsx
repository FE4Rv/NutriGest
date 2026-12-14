import { useEffect, useMemo, useState } from "react";
import { Food, FoodGroup, listFoodGroups, listFoods } from "../foods";
import { matchesSearch } from "../search";

const MAX_ROWS = 200;

const formatNumber = (n: number, decimals = 1) =>
  n.toLocaleString("es-ES", { minimumFractionDigits: 0, maximumFractionDigits: decimals });

export default function FoodsPage() {
  const [foods, setFoods] = useState<Food[]>([]);
  const [groups, setGroups] = useState<FoodGroup[]>([]);
  const [search, setSearch] = useState("");
  const [groupId, setGroupId] = useState<number | "all">("all");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([listFoods(), listFoodGroups()])
      .then(([f, g]) => {
        setFoods(f);
        setGroups(g);
      })
      .catch((e) => setError(String(e)));
  }, []);

  const filtered = useMemo(
    () =>
      foods.filter(
        (f) => (groupId === "all" || f.food_group_id === groupId) && matchesSearch(f.name, search),
      ),
    [foods, search, groupId],
  );

  return (
    <section>
      <h1>Alimentos</h1>
      {error && <p className="error">No se pudieron cargar los alimentos: {error}</p>}

      <div className="toolbar">
        <input
          className="big-input"
          type="search"
          placeholder="Buscar alimento… (por ejemplo: plátano)"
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
      </div>

      <p className="muted">
        {filtered.length === foods.length
          ? `${foods.length} alimentos`
          : `${filtered.length} de ${foods.length} alimentos`}
        {filtered.length > MAX_ROWS && ` · se muestran los primeros ${MAX_ROWS}, escribe para afinar la búsqueda`}
        {" · valores por 100 g"}
      </p>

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
            </tr>
          </thead>
          <tbody>
            {filtered.slice(0, MAX_ROWS).map((f) => (
              <tr key={f.id}>
                <td>{f.name}</td>
                <td className="muted">{f.group_name ?? "—"}</td>
                <td className="num">{formatNumber(f.kcal, 0)}</td>
                <td className="num">{formatNumber(f.protein_g)}</td>
                <td className="num">{formatNumber(f.fat_g)}</td>
                <td className="num">{formatNumber(f.carbs_g)}</td>
                <td className="num">{formatNumber(f.fiber_g)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
