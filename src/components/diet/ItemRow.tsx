import { useEffect, useState } from "react";
import GramsInput from "../GramsInput";
import AutoTextarea from "../AutoTextarea";
import { DietItem } from "../../diets";
import { RESTRICTION_LABELS, restrictionName } from "../../restrictions";
import { formatDecimal } from "../../numbers";
import { EditorData, hitsOf, itemKind, itemLabel, nutrientsOf } from "./editorData";

type Props = {
  item: DietItem;
  data: EditorData;
  onChange: (values: Pick<DietItem, "grams" | "display_qty">) => void;
  onDelete: () => void;
};

const KIND_TAG = { food: null, recipe: "Receta", custom: "Texto libre" } as const;

export default function ItemRow({ item, data, onChange, onDelete }: Props) {
  const [qty, setQty] = useState(item.display_qty ?? "");
  useEffect(() => setQty(item.display_qty ?? ""), [item.display_qty]);

  const kind = itemKind(item);
  const nutrients = nutrientsOf(item, data);
  const hits = hitsOf(item, data);
  const tag = KIND_TAG[kind];

  const commitQty = () => {
    if (qty.trim() !== (item.display_qty ?? "")) onChange({ grams: item.grams, display_qty: qty });
  };

  return (
    <li className={hits.length > 0 ? "diet-item has-warning" : "diet-item"}>
      <div className="diet-item-name">
        <span>
          {hits.length > 0 && <span aria-hidden>⚠️ </span>}
          {itemLabel(item, data)}
          {tag && <span className="tag">{tag}</span>}
        </span>
        {hits.map((h) => (
          <span key={h.restriction.id} className="item-warning">
            {RESTRICTION_LABELS[h.restriction.type].one}: {restrictionName(h.restriction)}
            {h.via && ` (lleva ${h.via})`}
          </span>
        ))}
      </div>
      <div className="diet-item-grams">
        {item.grams === null ? (
          <span className="muted">—</span>
        ) : (
          <>
            <GramsInput value={item.grams} onCommit={(g) => onChange({ grams: g, display_qty: item.display_qty })} />
            <span className="muted">g</span>
          </>
        )}
      </div>
      <AutoTextarea
        className="big-input diet-item-qty"
        value={qty}
        onChange={(e) => setQty(e.target.value.replace(/\r?\n/g, " "))}
        onBlur={commitQty}
        onKeyDown={(e) => {
          if (e.key !== "Enter") return;
          e.preventDefault();
          e.currentTarget.blur();
        }}
        placeholder="Texto para el paciente (ej. 2 rebanadas)"
        aria-label="Texto para el paciente"
      />
      <span className="diet-item-kcal">{nutrients ? `${formatDecimal(nutrients.kcal, 0)} kcal` : ""}</span>
      <button className="icon-button" title="Quitar" aria-label={`Quitar ${itemLabel(item, data)}`} onClick={onDelete}>
        ✕
      </button>
    </li>
  );
}
