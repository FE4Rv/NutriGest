import type { DietItem, DietMeal } from "./diets";
import { normalizeForSearch } from "./search";

export type WeekRow = { key: string; meal: string; cells: (DietItem[] | null)[] };

export function buildWeekRows(meals: DietMeal[], items: DietItem[]): WeekRow[] {
  const groups = new Map<string, { label: string; positions: number[] }>();
  for (const m of meals) {
    const key = normalizeForSearch(m.name.trim());
    const g = groups.get(key) ?? { label: m.name.trim(), positions: [] };
    g.positions.push(m.position);
    groups.set(key, g);
  }
  const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
  const order = [...groups.entries()].sort((a, b) => avg(a[1].positions) - avg(b[1].positions));

  return order.map(([key, g]) => ({
    key,
    meal: g.label,
    cells: Array.from({ length: 7 }, (_, d) => {
      const dayMeals = meals.filter((m) => m.day === d + 1 && normalizeForSearch(m.name.trim()) === key);
      if (dayMeals.length === 0) return null;
      const ids = new Set(dayMeals.map((m) => m.id));
      return items.filter((i) => ids.has(i.diet_meal_id));
    }),
  }));
}
