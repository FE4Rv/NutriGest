export default function PlaceholderPage({ title }: { title: string }) {
  return (
    <section>
      <h1>{title}</h1>
      <p className="muted">Esta sección todavía está en preparación.</p>
    </section>
  );
}
