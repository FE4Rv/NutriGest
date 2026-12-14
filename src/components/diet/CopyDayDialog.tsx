import { useEffect, useState } from "react";
import Modal from "../Modal";
import { DAY_NAMES } from "../../diets";

type Props = {
  fromDay: number | null;
  onClose: () => void;
  onCopy: (toDays: number[]) => void;
};

export default function CopyDayDialog({ fromDay, onClose, onCopy }: Props) {
  const [selected, setSelected] = useState<Set<number>>(new Set());

  useEffect(() => setSelected(new Set()), [fromDay]);

  if (fromDay === null) return null;

  const toggle = (day: number) => {
    const next = new Set(selected);
    if (next.has(day)) next.delete(day);
    else next.add(day);
    setSelected(next);
  };

  const others = DAY_NAMES.map((_, i) => i + 1).filter((d) => d !== fromDay);

  return (
    <Modal
      open
      title={`Copiar el ${DAY_NAMES[fromDay - 1].toLowerCase()} a otros días`}
      onClose={onClose}
      footer={
        <>
          <button className="btn btn-secondary" onClick={onClose}>
            Cancelar
          </button>
          <button className="btn btn-primary" disabled={selected.size === 0} onClick={() => onCopy([...selected])}>
            Copiar
          </button>
        </>
      }
    >
      <p>Elige a qué días quieres copiar todas las comidas del {DAY_NAMES[fromDay - 1].toLowerCase()}:</p>
      <div className="chip-grid">
        <button
          className={selected.size === others.length ? "chip-toggle active" : "chip-toggle"}
          onClick={() => setSelected(selected.size === others.length ? new Set() : new Set(others))}
        >
          <span className="chip-check">{selected.size === others.length ? "✔" : ""}</span>
          Todos
        </button>
        {others.map((d) => (
          <button key={d} className={selected.has(d) ? "chip-toggle active" : "chip-toggle"} onClick={() => toggle(d)}>
            <span className="chip-check">{selected.has(d) ? "✔" : ""}</span>
            {DAY_NAMES[d - 1]}
          </button>
        ))}
      </div>
      {selected.size > 0 && (
        <p className="warning">Lo que haya ahora en los días elegidos se sustituirá por la copia.</p>
      )}
    </Modal>
  );
}
