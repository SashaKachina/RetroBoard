import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import {
  BOARD_COLUMNS,
  COLUMN_META,
  type BoardAggregate,
} from "@/features/board/model/types";
import {
  getCardCounts,
  getCardsByColumn,
} from "@/features/board/model/selectors";

type RetroPdfDocumentProps = {
  aggregate: BoardAggregate;
};

const styles = StyleSheet.create({
  page: {
    padding: 32,
    backgroundColor: "#f8fafc",
    color: "#172033",
    fontSize: 10,
  },
  shell: {
    padding: 22,
    border: "1 solid #dbe3ea",
    backgroundColor: "#ffffff",
    borderRadius: 8,
  },
  eyebrow: {
    color: "#2e7b8f",
    fontSize: 9,
    textTransform: "uppercase",
    marginBottom: 8,
  },
  title: {
    fontSize: 26,
    marginBottom: 8,
  },
  muted: {
    color: "#667085",
  },
  metrics: {
    flexDirection: "row",
    gap: 8,
    marginTop: 18,
  },
  metric: {
    border: "1 solid #dbe3ea",
    backgroundColor: "#f8fafc",
    borderRadius: 6,
    padding: 8,
    width: "24%",
  },
  metricValue: {
    fontSize: 18,
    marginTop: 4,
  },
  columns: {
    flexDirection: "row",
    gap: 8,
    marginTop: 20,
  },
  column: {
    width: "33%",
    border: "1 solid #dbe3ea",
    backgroundColor: "#fbfdff",
    borderRadius: 6,
    padding: 10,
  },
  columnTitle: {
    fontSize: 12,
    marginBottom: 10,
  },
  card: {
    border: "1 solid #dbe3ea",
    backgroundColor: "#ffffff",
    borderRadius: 5,
    padding: 8,
    marginBottom: 8,
  },
  actions: {
    marginTop: 20,
    border: "1 solid #c9e4d6",
    backgroundColor: "#f2fbf5",
    borderRadius: 6,
    padding: 12,
  },
  actionTitle: {
    fontSize: 15,
    marginBottom: 10,
  },
  actionItem: {
    marginBottom: 8,
  },
});

export function RetroPdfDocument({ aggregate }: RetroPdfDocumentProps) {
  const cardsByColumn = getCardsByColumn(aggregate.cards);
  const counts = getCardCounts(aggregate.cards);

  return (
    <Document title={aggregate.board.title}>
      <Page size="A4" orientation="landscape" style={styles.page}>
        <View style={styles.shell}>
          <Text style={styles.eyebrow}>QA Retro Report</Text>
          <Text style={styles.title}>{aggregate.board.title}</Text>
          <Text style={styles.muted}>
            {new Date(aggregate.board.date).toLocaleDateString("ru-RU")} ·{" "}
            {aggregate.board.status === "completed" ? "Completed" : "Active"}
          </Text>

          <View style={styles.metrics}>
            <Metric label="Total" value={counts.total} />
            <Metric label="Good" value={counts.good} />
            <Metric label="Bad" value={counts.bad} />
            <Metric label="Actions" value={counts.improvement} />
          </View>

          <View style={styles.columns}>
            {BOARD_COLUMNS.map((column) => (
              <View key={column} style={styles.column}>
                <Text style={styles.columnTitle}>
                  {COLUMN_META[column].title}
                </Text>
                {cardsByColumn[column].length === 0 ? (
                  <Text style={styles.muted}>No cards</Text>
                ) : (
                  cardsByColumn[column].map((card) => (
                    <View key={card.id} style={styles.card}>
                      <Text>{card.text}</Text>
                      {card.authorName ? (
                        <Text style={[styles.muted, { marginTop: 6 }]}>
                          {card.authorName}
                        </Text>
                      ) : null}
                    </View>
                  ))
                )}
              </View>
            ))}
          </View>

          <View style={styles.actions}>
            <Text style={styles.actionTitle}>Improvement actions</Text>
            {cardsByColumn.improvement.length === 0 ? (
              <Text style={styles.muted}>No improvement actions captured.</Text>
            ) : (
              cardsByColumn.improvement.map((card, index) => (
                <Text key={card.id} style={styles.actionItem}>
                  {index + 1}. {card.text}
                </Text>
              ))
            )}
          </View>
        </View>
      </Page>
    </Document>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <View style={styles.metric}>
      <Text style={styles.muted}>{label}</Text>
      <Text style={styles.metricValue}>{value}</Text>
    </View>
  );
}
