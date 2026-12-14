import { KeyboardEvent, ReactNode, useEffect, useState } from "react";

export type SearchOption = {
  key: string;
  label: ReactNode;
  onSelect: () => void;
};

type Props = {
  placeholder: string;
  getOptions: (query: string) => SearchOption[];
  emptyText?: string;
  autoFocus?: boolean;
  maxResults?: number;
};

export default function SearchBox({ placeholder, getOptions, emptyText, autoFocus = false, maxResults = 10 }: Props) {
  const [query, setQuery] = useState("");
  const [highlighted, setHighlighted] = useState(0);

  const options = query.trim() === "" ? [] : getOptions(query);
  const visible = options.slice(0, maxResults);

  useEffect(() => setHighlighted(0), [query]);

  const choose = (option: SearchOption) => {
    option.onSelect();
    setQuery("");
  };

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (visible.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlighted((h) => Math.min(h + 1, visible.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlighted((h) => Math.max(h - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      choose(visible[highlighted]);
    } else if (e.key === "Escape") {
      setQuery("");
    }
  }

  return (
    <div className="picker">
      <input
        className="big-input"
        type="search"
        placeholder={placeholder}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={onKeyDown}
        autoFocus={autoFocus}
      />
      {query.trim() !== "" && (
        <ul className="picker-results">
          {visible.map((o, i) => (
            <li key={o.key}>
              <button type="button" className={i === highlighted ? "highlighted" : ""} onClick={() => choose(o)}>
                {o.label}
              </button>
            </li>
          ))}
          {visible.length === 0 && <li className="picker-empty">{emptyText ?? "No hay resultados."}</li>}
          {options.length > visible.length && (
            <li className="picker-empty">Hay más resultados: escribe más letras para afinar.</li>
          )}
        </ul>
      )}
    </div>
  );
}
