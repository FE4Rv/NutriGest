export default function SettingsPage() {
  return (
    <section>
      <h1>Ajustes</h1>

      <div className="card">
        <h2>Fuente de los datos de alimentos</h2>
        <p>
          Los valores nutricionales de los alimentos proceden de:
          <br />
          <strong>AESAN/BEDCA Base de Datos Española de Composición de Alimentos v1.0 (2010)</strong>
        </p>
        <p className="muted">www.bedca.net</p>
      </div>
    </section>
  );
}
