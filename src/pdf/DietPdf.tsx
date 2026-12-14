import { Document, Font, Image, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import inter400 from "@fontsource/inter/files/inter-latin-400-normal.woff?url";
import inter600 from "@fontsource/inter/files/inter-latin-600-normal.woff?url";
import inter700 from "@fontsource/inter/files/inter-latin-700-normal.woff?url";
import { DAY_NAMES } from "../diets";

Font.register({
  family: "Inter",
  fonts: [
    { src: inter400, fontWeight: 400 },
    { src: inter600, fontWeight: 600 },
    { src: inter700, fontWeight: 700 },
  ],
});
Font.registerHyphenationCallback((word) => [word]);

const ACCENT = "#2f6f62";
const TEXT = "#1f2a28";
const MUTED = "#5f6b69";
const LINE = "#cfd6d4";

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
    paddingTop: 28,
    paddingBottom: 46,
    paddingHorizontal: 30,
    fontFamily: "Inter",
    fontSize: 8.5,
    color: TEXT,
    backgroundColor: "#ffffff",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    paddingBottom: 10,
    marginBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: ACCENT,
  },
  headerLeft: { flexDirection: "row", alignItems: "center" },
  logo: { height: 38, maxWidth: 110, marginRight: 12, objectFit: "contain" },
  name: { fontSize: 15, fontWeight: 700, color: ACCENT },
  role: { fontSize: 9, color: MUTED, marginTop: 2 },
  patientLabel: { fontSize: 10, color: MUTED },
  patientName: { fontWeight: 600, color: TEXT },
  table: { borderTopWidth: 0.5, borderLeftWidth: 0.5, borderColor: LINE },
  row: { flexDirection: "row" },
  headCell: {
    flex: 1,
    paddingVertical: 6,
    paddingHorizontal: 5,
    borderRightWidth: 0.5,
    borderBottomWidth: 0.5,
    borderColor: LINE,
    fontSize: 9,
    fontWeight: 600,
    color: ACCENT,
    textAlign: "center",
  },
  mealHead: {
    width: 76,
    paddingVertical: 6,
    paddingHorizontal: 5,
    borderRightWidth: 0.5,
    borderBottomWidth: 0.5,
    borderColor: LINE,
  },
  mealCell: {
    width: 76,
    paddingVertical: 6,
    paddingHorizontal: 6,
    borderRightWidth: 0.5,
    borderBottomWidth: 0.5,
    borderColor: LINE,
    fontWeight: 600,
    color: ACCENT,
  },
  cell: {
    flex: 1,
    paddingVertical: 5,
    paddingHorizontal: 5,
    borderRightWidth: 0.5,
    borderBottomWidth: 0.5,
    borderColor: LINE,
  },
  item: { marginBottom: 3 },
  qty: { color: MUTED },
  dash: { color: "#9aa5a3", textAlign: "center" },
  notes: { marginTop: 16 },
  notesTitle: { fontSize: 9.5, fontWeight: 600, color: ACCENT, marginBottom: 4 },
  notesText: { fontSize: 9 },
  footer: {
    position: "absolute",
    bottom: 18,
    left: 30,
    right: 30,
    flexDirection: "row",
    justifyContent: "space-between",
    paddingTop: 6,
    borderTopWidth: 0.5,
    borderTopColor: LINE,
    fontSize: 7.5,
    color: MUTED,
  },
});

export default function DietPdf({ data }: { data: DietPdfData }) {
  const role = ["Dietista-Nutricionista", data.nutritionistPhone].filter(Boolean).join(" · ");

  return (
    <Document title={`Plan de ${data.patientName}`} author={data.nutritionistName}>
      <Page size="A4" orientation="landscape" style={styles.page}>
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            {data.logoDataUrl && <Image src={data.logoDataUrl} style={styles.logo} />}
            <View>
              {data.nutritionistName !== "" && <Text style={styles.name}>{data.nutritionistName}</Text>}
              <Text style={styles.role}>{role}</Text>
            </View>
          </View>
          <Text style={styles.patientLabel}>
            Paciente: <Text style={styles.patientName}>{data.patientName}</Text>
          </Text>
        </View>

        <View style={styles.table}>
          <View style={styles.row} wrap={false}>
            <View style={styles.mealHead} />
            {DAY_NAMES.map((d) => (
              <Text key={d} style={styles.headCell}>
                {d}
              </Text>
            ))}
          </View>
          {data.rows.map((row, r) => (
            <View key={r} style={styles.row} wrap={false}>
              <Text style={styles.mealCell}>{row.meal}</Text>
              {row.cells.map((items, c) => (
                <View key={c} style={styles.cell}>
                  {items && items.length > 0 ? (
                    items.map((it, i) => (
                      <Text key={i} style={styles.item}>
                        {it.name}
                        {it.qty && <Text style={styles.qty}> · {it.qty}</Text>}
                      </Text>
                    ))
                  ) : (
                    <Text style={styles.dash}>—</Text>
                  )}
                </View>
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
          <Text>{data.nutritionistName}</Text>
        </View>
      </Page>
    </Document>
  );
}
