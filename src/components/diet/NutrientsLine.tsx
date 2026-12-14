import { Nutrients } from "../../nutrition";
import { formatDecimal } from "../../numbers";

export default function NutrientsLine({ n, strong = false }: { n: Nutrients; strong?: boolean }) {
  return (
    <span className={strong ? "nutrients strong" : "nutrients"}>
      <span className="kcal">{formatDecimal(n.kcal, 0)} kcal</span>
      <span>P {formatDecimal(n.protein_g, 0)} g</span>
      <span>G {formatDecimal(n.fat_g, 0)} g</span>
      <span>HC {formatDecimal(n.carbs_g, 0)} g</span>
      <span>Fibra {formatDecimal(n.fiber_g, 0)} g</span>
    </span>
  );
}
