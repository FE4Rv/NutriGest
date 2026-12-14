import { Document, Image, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { ACCENT, LINE, LINE_SOFT, MUTED, TEXT } from "./theme";

export type RecipePdfData = {
  nutritionistName: string;
  nutritionistPhone: string;
  logoDataUrl: string;
  name: string;
  ingredients: { name: string; qty: string }[];
  steps: string[];
};

const styles = StyleSheet.create({
  page: {
    paddingTop: 36,
    paddingBottom: 56,
    paddingHorizontal: 48,
    fontFamily: "Inter",
    fontSize: 10,
    color: TEXT,
    backgroundColor: "#ffffff",
  },

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingBottom: 14,
    borderBottomWidth: 0.5,
    borderBottomColor: LINE,
  },
  brand: { flexDirection: "row", alignItems: "center" },
  logo: { height: 36, maxWidth: 100, marginRight: 12, objectFit: "contain" },
  brandAccent: { width: 3, height: 30, backgroundColor: ACCENT, borderRadius: 2, marginRight: 10 },
  name: { fontSize: 13, fontWeight: 700, color: ACCENT },
  role: { fontSize: 8.5, color: MUTED, marginTop: 2 },
  kind: {
    fontSize: 7.5,
    fontWeight: 600,
    color: MUTED,
    textTransform: "uppercase",
    letterSpacing: 1.4,
  },

  title: { fontSize: 22, fontWeight: 700, color: TEXT, marginTop: 26, letterSpacing: -0.3 },
  titleBar: { width: 36, height: 3, backgroundColor: ACCENT, borderRadius: 2, marginTop: 10, marginBottom: 24 },

  sectionTitle: {
    fontSize: 8,
    fontWeight: 700,
    color: ACCENT,
    textTransform: "uppercase",
    letterSpacing: 1.4,
    marginBottom: 8,
  },
  section: { marginBottom: 26 },

  ingredient: {
    flexDirection: "row",
    alignItems: "flex-start",
    paddingVertical: 6,
    borderBottomWidth: 0.5,
    borderBottomColor: LINE_SOFT,
  },
  bullet: { width: 4, height: 4, borderRadius: 2, backgroundColor: ACCENT, marginTop: 4.5, marginRight: 10 },
  ingredientName: { flex: 1, paddingRight: 12 },
  ingredientQty: { fontWeight: 600, color: TEXT },

  step: { flexDirection: "row", marginBottom: 10 },
  stepNumber: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: ACCENT,
    color: ACCENT,
    fontSize: 8,
    fontWeight: 700,
    textAlign: "center",
    paddingTop: 3.5,
    marginRight: 10,
  },
  stepText: { flex: 1, paddingTop: 3 },
  paragraph: { marginBottom: 6 },

  footer: {
    position: "absolute",
    bottom: 24,
    left: 48,
    right: 48,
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

export default function RecipePdf({ data }: { data: RecipePdfData }) {
  const role = ["Dietista-Nutricionista", data.nutritionistPhone].filter(Boolean).join(" · ");
  const numbered = data.steps.length > 1;

  return (
    <Document title={data.name} author={data.nutritionistName}>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View style={styles.brand}>
            {data.logoDataUrl ? <Image src={data.logoDataUrl} style={styles.logo} /> : <View style={styles.brandAccent} />}
            <View>
              {data.nutritionistName !== "" && <Text style={styles.name}>{data.nutritionistName}</Text>}
              <Text style={styles.role}>{role}</Text>
            </View>
          </View>
          <Text style={styles.kind}>Receta</Text>
        </View>

        <Text style={styles.title}>{data.name}</Text>
        <View style={styles.titleBar} />

        {data.ingredients.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Ingredientes</Text>
            {data.ingredients.map((i, n) => (
              <View key={n} style={styles.ingredient} wrap={false}>
                <View style={styles.bullet} />
                <Text style={styles.ingredientName}>{i.name}</Text>
                <Text style={styles.ingredientQty}>{i.qty}</Text>
              </View>
            ))}
          </View>
        )}

        {data.steps.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle} minPresenceAhead={40}>
              Preparación
            </Text>
            {numbered
              ? data.steps.map((s, n) => (
                  <View key={n} style={styles.step} wrap={false}>
                    <Text style={styles.stepNumber}>{n + 1}</Text>
                    <Text style={styles.stepText}>{s}</Text>
                  </View>
                ))
              : data.steps.map((s, n) => (
                  <Text key={n} style={styles.paragraph}>
                    {s}
                  </Text>
                ))}
          </View>
        )}

        <View style={styles.footer} fixed>
          <Text>{data.nutritionistName}</Text>
          <View style={styles.footerRight}>
            <Text>{role}</Text>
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
