import { useState } from "react";
import FoodsPanel from "../components/foods/FoodsPanel";
import RecipesPanel from "../components/foods/RecipesPanel";

type Tab = "foods" | "recipes";

export default function FoodsPage() {
  const [tab, setTab] = useState<Tab>("foods");

  return (
    <section>
      <h1>Alimentos y recetas</h1>
      <p className="subtitle">Los alimentos de BEDCA, los que crees tú y tus recetas.</p>

      <div className="tabs tabs-spaced">
        <button className={tab === "foods" ? "active" : ""} onClick={() => setTab("foods")}>
          🥕 Alimentos
        </button>
        <button className={tab === "recipes" ? "active" : ""} onClick={() => setTab("recipes")}>
          📖 Recetas
        </button>
      </div>

      {tab === "foods" ? <FoodsPanel /> : <RecipesPanel />}
    </section>
  );
}
