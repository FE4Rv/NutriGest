import { useEffect, useState } from "react";
import { decimalToInput, parseDecimal } from "../numbers";

type Props = {
  value: number;
  onCommit: (grams: number) => void;
};

export default function GramsInput({ value, onCommit }: Props) {
  const [text, setText] = useState(decimalToInput(value));

  useEffect(() => setText(decimalToInput(value)), [value]);

  const commit = () => {
    const n = parseDecimal(text);
    if (n !== null && n > 0 && n !== value) onCommit(n);
    else setText(decimalToInput(value));
  };

  return (
    <input
      className="big-input grams-input"
      inputMode="decimal"
      value={text}
      onChange={(e) => setText(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
      aria-label="Gramos"
    />
  );
}
