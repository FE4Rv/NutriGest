import { DAY_NAMES, DietItem, DietMeal } from "../../diets";
import { buildWeekRows } from "../../dietTable";
import { Nutrients } from "../../nutrition";
import { formatDecimal } from "../../numbers";
import { EditorData, hitsOf, itemLabel } from "./editorData";

type Props = {
  meals: DietMeal[];
  items: DietItem[];
  data: EditorData;
  dayTotals: Nutrients[];
  onOpenDay: (day: number) => void;
};

export default function WeekOverview({ meals, items, data, dayTotals, onOpenDay }: Props) {
  const rows = buildWeekRows(meals, items);

  return (
    <div className="table-wrap">
      <table className="week-table">
        <thead>
          <tr>
            <th />
            {DAY_NAMES.map((d, i) => (
              <th key={d}>
                <button className="btn btn-link" onClick={() => onOpenDay(i + 1)}>
                  {d}
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.key}>
              <th scope="row">{row.meal}</th>
              {row.cells.map((cell, d) => (
                <td key={d} onClick={() => onOpenDay(d + 1)} title={`Abrir ${DAY_NAMES[d]}`}>
                  {cell && cell.length > 0 ? (
                    <ul>
                      {cell.map((i) => (
                        <li key={i.id} className={hitsOf(i, data).length > 0 ? "has-warning" : ""}>
                          {itemLabel(i, data)}
                          {i.display_qty && <span className="muted"> · {i.display_qty}</span>}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <span className="muted">—</span>
                  )}
                </td>
              ))}
            </tr>
          ))}
          <tr className="week-totals">
            <th scope="row">Total</th>
            {dayTotals.map((t, d) => (
              <td key={d}>{t.kcal > 0 ? `${formatDecimal(t.kcal, 0)} kcal` : "—"}</td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
}
