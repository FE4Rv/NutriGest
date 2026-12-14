import { Document, Font, Image, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import inter400 from "@fontsource/inter/files/inter-latin-400-normal.woff?url";
import inter500 from "@fontsource/inter/files/inter-latin-500-normal.woff?url";
import inter600 from "@fontsource/inter/files/inter-latin-600-normal.woff?url";
import inter700 from "@fontsource/inter/files/inter-latin-700-normal.woff?url";
import { DAY_NAMES } from "../diets";

Font.register({
  family: "Inter",
  fonts: [
    { src: inter400, fontWeight: 400 },
    { src: inter500, fontWeight: 500 },
    { src: inter600, fontWeight: 600 },
    { src: inter700, fontWeight: 700 },
  ],
});
Font.registerHyphenationCallback((word) => [word]);

const ACCENT = "#2f6f62";
const TEXT = "#1f2a28";
const MUTED = "#6b7775";
const LINE = "#cfd6d4";
const LINE_SOFT = "#e4e9e8";
const MEAL_COL = 82;

export type PdfItem = { name: string; qty: string | null };
export type PdfRow = { meal: string; cells: (PdfItem[] | null)[] };

export type DietPdfData = {
  nutritionistName: string;
  nutritionistPhone: string;
  logoDataUrl: string;
  patientName: string;
  rows: PdfRow[];
  notes: string | null;
};

const styles = StyleSheet.create({
  page: {
    paddingTop: 30,
    paddingBottom: 48,
    paddingHorizontal: 32,
    fontFamily: "Inter",
    fontSize: 8.5,
    color: TEXT,
    backgroundColor: "#ffffff",
  },

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    marginBottom: 18,
  },
  brand: { flexDirection: "row", alignItems: "center" },
  logo: { height: 40, maxWidth: 110, marginRight: 12, objectFit: "contain" },
  brandAccent: { width: 3, height: 34, backgroundColor: ACCENT, borderRadius: 2, marginRight: 10 },
  name: { fontSize: 16, fontWeight: 700, color: ACCENT, letterSpacing: -0.2 },
  role: { fontSize: 9, color: MUTED, marginTop: 3 },
  patientBox: { alignItems: "flex-end" },
  patientLabel: {
    fontSize: 7,
    fontWeight: 600,
    color: MUTED,
    textTransform: "uppercase",
    letterSpacing: 1.2,
    marginBottom: 3,
  },
  patientName: { fontSize: 13, fontWeight: 600, color: TEXT },

  headRow: {
    flexDirection: "row",
    borderWidth: 0.75,
    borderColor: LINE,
    borderBottomWidth: 1,
    borderBottomColor: ACCENT,
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
  },
  headCorner: { width: MEAL_COL },
  headCell: {
    flex: 1,
    paddingTop: 9,
    paddingBottom: 7,
    paddingHorizontal: 4,
    fontSize: 7.5,
    fontWeight: 700,
    color: ACCENT,
    textAlign: "center",
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  row: {
    flexDirection: "row",
    borderLeftWidth: 0.75,
    borderRightWidth: 0.75,
    borderBottomWidth: 0.5,
    borderColor: LINE,
  },
  lastRow: {
    borderBottomWidth: 0.75,
    borderBottomLeftRadius: 6,
    borderBottomRightRadius: 6,
  },
  mealCell: {
    width: MEAL_COL,
    flexDirection: "row",
    paddingVertical: 8,
    paddingLeft: 8,
    paddingRight: 6,
  },
  mealBar: { width: 2, backgroundColor: ACCENT, borderRadius: 1, marginRight: 6 },
  mealName: { flex: 1, fontSize: 8.5, fontWeight: 600, color: ACCENT },
  cell: {
    flex: 1,
    paddingVertical: 7,
    paddingHorizontal: 6,
    borderLeftWidth: 0.5,
    borderLeftColor: LINE_SOFT,
  },
  item: { marginBottom: 4 },
  itemName: { fontWeight: 500 },
  qty: { fontSize: 7.5, color: MUTED, marginTop: 0.5 },
  dash: { color: "#a3adab", textAlign: "center", marginTop: 1 },

  notes: {
    marginTop: 16,
    paddingVertical: 8,
    paddingLeft: 12,
    paddingRight: 8,
    borderLeftWidth: 2,
    borderLeftColor: ACCENT,
  },
  notesTitle: {
    fontSize: 7,
    fontWeight: 700,
    color: ACCENT,
    textTransform: "uppercase",
    letterSpacing: 1.2,
    marginBottom: 4,
  },
  notesText: { fontSize: 9 },

  footer: {
    position: "absolute",
    bottom: 20,
    left: 32,
    right: 32,
    flexDirection: "row",
    justifyContent: "space-between",
    paddingTop: 7,
    borderTopWidth: 0.5,
    borderTopColor: LINE,
    fontSize: 7.5,
    color: MUTED,
  },
  footerRight: { flexDirection: "row" },
  pageNumber: { marginLeft: 8 },
});

function Cell({ items }: { items: PdfItem[] | null }) {
  return (
    <View style={styles.cell}>
      {items && items.length > 0 ? (
        items.map((it, i) => (
          <View key={i} style={styles.item}>
            <Text style={styles.itemName}>{it.name}</Text>
            {it.qty && <Text style={styles.qty}>{it.qty}</Text>}
          </View>
        ))
      ) : (
        <Text style={styles.dash}>—</Text>
      )}
    </View>
  );
}

export default function DietPdf({ data }: { data: DietPdfData }) {
  const role = ["Dietista-Nutricionista", data.nutritionistPhone].filter(Boolean).join(" · ");

  return (
    <Document title={`Plan de ${data.patientName}`} author={data.nutritionistName}>
      <Page size="A4" orientation="landscape" style={styles.page}>
        <View style={styles.header}>
          <View style={styles.brand}>
            {data.logoDataUrl ? (
              <Image src={data.logoDataUrl} style={styles.logo} />
            ) : (
              <View style={styles.brandAccent} />
            )}
            <View>
              {data.nutritionistName !== "" && <Text style={styles.name}>{data.nutritionistName}</Text>}
              <Text style={styles.role}>{role}</Text>
            </View>
          </View>
          <View style={styles.patientBox}>
            <Text style={styles.patientLabel}>Paciente</Text>
            <Text style={styles.patientName}>{data.patientName}</Text>
          </View>
        </View>

        <View>
          <View style={styles.headRow} wrap={false} fixed>
            <View style={styles.headCorner} />
            {DAY_NAMES.map((d) => (
              <Text key={d} style={styles.headCell}>
                {d}
              </Text>
            ))}
          </View>
          {data.rows.map((row, r) => (
            <View
              key={r}
              style={r === data.rows.length - 1 ? [styles.row, styles.lastRow] : styles.row}
              wrap={false}
            >
              <View style={styles.mealCell}>
                <View style={styles.mealBar} />
                <Text style={styles.mealName}>{row.meal}</Text>
              </View>
              {row.cells.map((items, c) => (
                <Cell key={c} items={items} />
              ))}
            </View>
          ))}
        </View>

        {data.notes && (
          <View style={styles.notes} wrap={false}>
            <Text style={styles.notesTitle}>Notas</Text>
            <Text style={styles.notesText}>{data.notes}</Text>
          </View>
        )}

        <View style={styles.footer} fixed>
          <Text>Plan personal e intransferible</Text>
          <View style={styles.footerRight}>
            <Text>{data.nutritionistName}</Text>
            <Text
              style={styles.pageNumber}
              render={({ pageNumber, totalPages }) => (totalPages > 1 ? `·  ${pageNumber}/${totalPages}` : "")}
            />
          </View>
        </View>
      </Page>
    </Document>
  );
}
