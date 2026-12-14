import { Font } from "@react-pdf/renderer";
import inter400 from "@fontsource/inter/files/inter-latin-400-normal.woff?url";
import inter500 from "@fontsource/inter/files/inter-latin-500-normal.woff?url";
import inter600 from "@fontsource/inter/files/inter-latin-600-normal.woff?url";
import inter700 from "@fontsource/inter/files/inter-latin-700-normal.woff?url";

Font.register({
  family: "Inter",
  fonts: [
    { src: inter400, fontWeight: 400 },
    { src: inter500, fontWeight: 500 },
    { src: inter600, fontWeight: 600 },
    { src: inter700, fontWeight: 700 },
  ],
});

const LONG_WORD = 18;
const CHUNK = 12;

Font.registerHyphenationCallback((word) => {
  if (word.length <= LONG_WORD) return [word];
  const parts: string[] = [];
  for (let i = 0; i < word.length; i += CHUNK) parts.push(word.slice(i, i + CHUNK));
  return parts;
});

export const ACCENT = "#2f6f62";
export const TEXT = "#1f2a28";
export const MUTED = "#6b7775";
export const LINE = "#cfd6d4";
export const LINE_SOFT = "#e4e9e8";
