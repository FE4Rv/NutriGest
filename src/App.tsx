import { useEffect, useState } from "react";
import { getDb } from "./db";
import "./App.css";

type Condition = { id: number; name: string; icon: string; color: string };

function App() {
  const [conditions, setConditions] = useState<Condition[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getDb()
      .then((db) => db.select<Condition[]>("SELECT id, name, icon, color FROM conditions ORDER BY name"))
      .then(setConditions)
      .catch((e) => setError(String(e)));
  }, []);

  return (
    <main className="container">
      <h1>Nutri Gestión</h1>
      {error && <p style={{ color: "#c0392b" }}>No se pudo abrir la base de datos: {error}</p>}
      <ul style={{ listStyle: "none", padding: 0, fontSize: "1.25rem" }}>
        {conditions.map((c) => (
          <li key={c.id} style={{ color: c.color }}>
            {c.icon} {c.name}
          </li>
        ))}
      </ul>
    </main>
  );
}

export default App;
