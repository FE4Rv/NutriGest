import { useEffect, useState } from "react";
import { Link, NavLink, Route, Routes } from "react-router";
import HomePage from "./pages/HomePage";
import PatientsPage from "./pages/PatientsPage";
import PatientPage from "./pages/PatientPage";
import AgendaPage from "./pages/AgendaPage";
import DietEditorPage from "./pages/DietEditorPage";
import FoodsPage from "./pages/FoodsPage";
import SettingsPage from "./pages/SettingsPage";
import { autoBackup } from "./backup";
import logo from "./assets/logo.svg";
import "./App.css";

const NAV = [
  { to: "/", label: "Inicio", icon: "🏠" },
  { to: "/pacientes", label: "Pacientes", icon: "👥" },
  { to: "/agenda", label: "Agenda", icon: "📅" },
  { to: "/alimentos", label: "Alimentos y recetas", icon: "🥕" },
  { to: "/ajustes", label: "Ajustes", icon: "⚙️" },
];

function App() {
  const [backupError, setBackupError] = useState<string | null>(null);

  useEffect(() => {
    autoBackup().catch((e) => setBackupError(String(e).replace(/^Error: /, "")));
  }, []);

  return (
    <div className="layout">
      <nav className="sidebar">
        <div className="brand">
          <img className="brand-mark" src={logo} alt="" aria-hidden />
          Nutri Gestión
        </div>
        {NAV.map((item) => (
          <NavLink key={item.to} to={item.to} end={item.to === "/"} className="nav-button">
            <span className="nav-icon" aria-hidden>
              {item.icon}
            </span>
            {item.label}
          </NavLink>
        ))}
      </nav>
      <main className="content">
        {backupError && (
          <div className="alert-danger app-alert">
            <span>
              💾 No se ha podido hacer la copia de seguridad de hoy: {backupError}{" "}
              <Link to="/ajustes" onClick={() => setBackupError(null)}>
                Ir a Ajustes
              </Link>
            </span>
            <button className="icon-button" aria-label="Cerrar aviso" onClick={() => setBackupError(null)}>
              ✕
            </button>
          </div>
        )}
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/pacientes" element={<PatientsPage />} />
          <Route path="/pacientes/:id" element={<PatientPage />} />
          <Route path="/pacientes/:id/dietas/:dietId" element={<DietEditorPage />} />
          <Route path="/agenda" element={<AgendaPage />} />
          <Route path="/alimentos" element={<FoodsPage />} />
          <Route path="/ajustes" element={<SettingsPage />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;
