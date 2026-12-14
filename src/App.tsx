import { NavLink, Route, Routes } from "react-router";
import HomePage from "./pages/HomePage";
import PatientsPage from "./pages/PatientsPage";
import PatientPage from "./pages/PatientPage";
import FoodsPage from "./pages/FoodsPage";
import SettingsPage from "./pages/SettingsPage";
import PlaceholderPage from "./pages/PlaceholderPage";
import "./App.css";

const NAV = [
  { to: "/", label: "Inicio", icon: "🏠" },
  { to: "/pacientes", label: "Pacientes", icon: "👥" },
  { to: "/agenda", label: "Agenda", icon: "📅" },
  { to: "/alimentos", label: "Alimentos y recetas", icon: "🥕" },
  { to: "/ajustes", label: "Ajustes", icon: "⚙️" },
];

function App() {
  return (
    <div className="layout">
      <nav className="sidebar">
        <div className="brand">Nutri Gestión</div>
        {NAV.map((item) => (
          <NavLink key={item.to} to={item.to} end={item.to === "/"} className="nav-button">
            <span className="nav-icon">{item.icon}</span>
            {item.label}
          </NavLink>
        ))}
      </nav>
      <main className="content">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/pacientes" element={<PatientsPage />} />
          <Route path="/pacientes/:id" element={<PatientPage />} />
          <Route path="/agenda" element={<PlaceholderPage title="Agenda" />} />
          <Route path="/alimentos" element={<FoodsPage />} />
          <Route path="/ajustes" element={<SettingsPage />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;
