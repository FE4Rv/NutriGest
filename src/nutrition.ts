import type { Food } from "./foods";
import type { DietItem } from "./diets";
import type { RecipeIngredient } from "./recipes";
import type { Restriction } from "./restrictions";
import { normalizeForSearch } from "./search";

export type Nutrients = { kcal: number; protein_g: number; fat_g: number; carbs_g: number; fiber_g: number };

export const ZERO: Nutrients = { kcal: 0, protein_g: 0, fat_g: 0, carbs_g: 0, fiber_g: 0 };

export const addNutrients = (a: Nutrients, b: Nutrients): Nutrients => ({
  kcal: a.kcal + b.kcal,
  protein_g: a.protein_g + b.protein_g,
  fat_g: a.fat_g + b.fat_g,
  carbs_g: a.carbs_g + b.carbs_g,
  fiber_g: a.fiber_g + b.fiber_g,
});

export const scaleNutrients = (n: Nutrients, factor: number): Nutrients => ({
  kcal: n.kcal * factor,
  protein_g: n.protein_g * factor,
  fat_g: n.fat_g * factor,
  carbs_g: n.carbs_g * factor,
  fiber_g: n.fiber_g * factor,
});

export const sumNutrients = (list: Nutrients[]) => list.reduce(addNutrients, ZERO);

export const foodNutrients = (food: Food, grams: number): Nutrients => scaleNutrients(food, grams / 100);

export type NutritionContext = {
  foods: Map<number, Food>;
  ingredientsByRecipe: Map<number, RecipeIngredient[]>;
};

export function buildIngredientsMap(ingredients: RecipeIngredient[]): Map<number, RecipeIngredient[]> {
  const map = new Map<number, RecipeIngredient[]>();
  for (const i of ingredients) map.set(i.recipe_id, [...(map.get(i.recipe_id) ?? []), i]);
  return map;
}

export function recipeTotals(ingredients: RecipeIngredient[], foods: Map<number, Food>) {
  let grams = 0;
  let nutrients = ZERO;
  for (const i of ingredients) {
    const food = foods.get(i.food_id);
    grams += i.grams;
    if (food) nutrients = addNutrients(nutrients, foodNutrients(food, i.grams));
  }
  return { grams, nutrients };
}

export function itemNutrients(item: DietItem, ctx: NutritionContext): Nutrients | null {
  if (item.grams === null) return null;
  if (item.food_id !== null) {
    const food = ctx.foods.get(item.food_id);
    return food ? foodNutrients(food, item.grams) : null;
  }
  if (item.recipe_id !== null) {
    const { grams, nutrients } = recipeTotals(ctx.ingredientsByRecipe.get(item.recipe_id) ?? [], ctx.foods);
    return grams > 0 ? scaleNutrients(nutrients, item.grams / grams) : null;
  }
  return null;
}

function variants(word: string): string[] {
  const result = [word];
  if (word.length > 4 && word.endsWith("ces")) result.push(`${word.slice(0, -3)}z`);
  if (word.length > 4 && word.endsWith("es")) result.push(word.slice(0, -2));
  if (word.length > 3 && word.endsWith("s")) result.push(word.slice(0, -1));
  if (word.length > 3 && word.endsWith("z")) result.push(`${word.slice(0, -1)}c`);
  return result;
}

export function textMatchesTerm(text: string, term: string): boolean {
  const target = normalizeForSearch(text);
  const words = normalizeForSearch(term).split(/[^a-z0-9]+/).filter((w) => w.length > 1);
  return words.length > 0 && words.every((w) => variants(w).some((v) => target.includes(v)));
}

function foodHits(food: Food, restrictions: Restriction[]): Restriction[] {
  return restrictions.filter(
    (r) =>
      (r.food_id !== null && r.food_id === food.id) ||
      (r.food_group_id !== null && r.food_group_id === food.food_group_id) ||
      (r.custom_name !== null && textMatchesTerm(food.name, r.custom_name)),
  );
}

export type RestrictionHit = { restriction: Restriction; via: string | null };

export function itemRestrictionHits(
  item: DietItem,
  ctx: NutritionContext,
  recipeNames: Map<number, string>,
  restrictions: Restriction[],
): RestrictionHit[] {
  if (restrictions.length === 0) return [];
  const hits: RestrictionHit[] = [];
  const push = (list: Restriction[], via: string | null) =>
    list.forEach((r) => {
      if (!hits.some((h) => h.restriction.id === r.id)) hits.push({ restriction: r, via });
    });

  if (item.food_id !== null) {
    const food = ctx.foods.get(item.food_id);
    if (food) push(foodHits(food, restrictions), null);
  } else if (item.recipe_id !== null) {
    const name = recipeNames.get(item.recipe_id) ?? "";
    push(
      restrictions.filter((r) => r.custom_name !== null && textMatchesTerm(name, r.custom_name)),
      null,
    );
    for (const ing of ctx.ingredientsByRecipe.get(item.recipe_id) ?? []) {
      const food = ctx.foods.get(ing.food_id);
      if (food) push(foodHits(food, restrictions), food.name);
    }
  } else if (item.custom_name !== null) {
    const text = item.custom_name;
    push(
      restrictions.filter(
        (r) =>
          (r.custom_name !== null && textMatchesTerm(text, r.custom_name)) ||
          (r.food_name !== null && textMatchesTerm(text, r.food_name.split(",")[0])),
      ),
      null,
    );
  }
  return hits;
}
