import type { DietItem } from "../../diets";
import type { Food } from "../../foods";
import type { RecipeSummary } from "../../recipes";
import type { Restriction } from "../../restrictions";
import { itemNutrients, itemRestrictionHits, NutritionContext, Nutrients, RestrictionHit } from "../../nutrition";

export type EditorData = {
  foods: Food[];
  foodsById: Map<number, Food>;
  recipes: RecipeSummary[];
  recipeNames: Map<number, string>;
  ctx: NutritionContext;
  restrictions: Restriction[];
};

export type ItemKind = "food" | "recipe" | "custom";

export function itemKind(item: DietItem): ItemKind {
  if (item.food_id !== null) return "food";
  if (item.recipe_id !== null) return "recipe";
  return "custom";
}

export function itemLabel(item: DietItem, data: EditorData): string {
  if (item.food_id !== null) return data.foodsById.get(item.food_id)?.name ?? "Alimento borrado";
  if (item.recipe_id !== null) return data.recipeNames.get(item.recipe_id) ?? "Receta borrada";
  return item.custom_name ?? "";
}

export const nutrientsOf = (item: DietItem, data: EditorData): Nutrients | null => itemNutrients(item, data.ctx);

export const hitsOf = (item: DietItem, data: EditorData): RestrictionHit[] =>
  itemRestrictionHits(item, data.ctx, data.recipeNames, data.restrictions);
