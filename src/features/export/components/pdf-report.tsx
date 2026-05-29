import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import {
  BOARD_COLUMNS,
  COLUMN_META,
  type BoardAggregate,
  type BoardColumn,
} from "@/features/board/model/types";
import {
  getCardCounts,
  getCardsByColumn,
} from "@/features/board/model/selectors";
import { messages } from "@/shared/messages";

type RetroPdfDocumentProps = {
  aggregate: BoardAggregate;
};

const palette = {
  background: "#f5f7fa",
  card: "#ffffff",
  surface: "#f1f4f8",
  border: "#e2e6ee",
  borderSubtle: "#eaedf3",
  foreground: "#161a26",
  muted: "#646b7d",
  primary: "#1c8aa6",
  primarySoft: "#e8f4f8",
  emerald: "#0f7a55",
  emeraldSoft: "#ecfdf5",
  emeraldBorder: "#bce8d4",
  rose: "#a3253c",
  roseSoft: "#fff1f2",
};

const COLUMN_PILL: Record<
  BoardColumn,
  { background: string; color: string }
> = {
  good: { background: "#e6f7ee", color: palette.emerald },
  bad: { background: palette.roseSoft, color: palette.rose },
  improvement: { background: palette.primarySoft, color: palette.primary },
};

const styles = StyleSheet.create({
  page: {
    padding: 28,
    backgroundColor: palette.background,
    color: palette.foreground,
    fontSize: 10,
  },
  shell: {
    padding: 28,
    border: `1 solid ${palette.border}`,
    backgroundColor: palette.card,
    borderRadius: 16,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 24,
  },
  eyebrow: {
    color: palette.primary,
    fontSize: 9,
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 6,
  },
  title: {
    fontSize: 26,
    marginBottom: 6,
  },
  meta: {
    color: palette.muted,
    fontSize: 11,
  },
  metricsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    width: 280,
    marginTop: 0,
  },
  metric: {
    width: 132,
    border: `1 solid ${palette.borderSubtle}`,
    backgroundColor: palette.surface,
    borderRadius: 10,
    padding: 10,
  },
  metricAccent: {
    width: 132,
    border: `1 solid ${palette.primary}33`,
    backgroundColor: palette.primarySoft,
    borderRadius: 10,
    padding: 10,
  },
  metricLabel: {
    color: palette.muted,
    fontSize: 8,
    textTransform: "uppercase",
    letterSpacing: 1.2,
  },
  metricValue: {
    fontSize: 22,
    marginTop: 4,
  },
  metricValueAccent: {
    fontSize: 22,
    marginTop: 4,
    color: palette.primary,
  },
  divider: {
    height: 1,
    backgroundColor: palette.borderSubtle,
    marginVertical: 18,
  },
  columns: {
    flexDirection: "row",
    gap: 10,
  },
  column: {
    width: "33%",
    border: `1 solid ${palette.borderSubtle}`,
    backgroundColor: palette.surface,
    borderRadius: 12,
    padding: 12,
  },
  columnHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  pill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    fontSize: 8,
  },
  countBadge: {
    backgroundColor: palette.card,
    color: palette.muted,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
    fontSize: 8,
  },
  columnTitle: {
    fontSize: 12,
    marginTop: 4,
    marginBottom: 8,
  },
  card: {
    border: `1 solid ${palette.borderSubtle}`,
    backgroundColor: palette.card,
    borderRadius: 8,
    padding: 8,
    marginBottom: 6,
  },
  cardText: {
    fontSize: 9.5,
    lineHeight: 1.45,
  },
  cardAuthor: {
    color: palette.muted,
    fontSize: 8,
    marginTop: 4,
  },
  empty: {
    color: palette.muted,
    fontSize: 9,
    fontStyle: "italic",
    border: `1 dashed ${palette.border}`,
    borderRadius: 8,
    padding: 8,
    backgroundColor: palette.card,
  },
  actions: {
    marginTop: 18,
    border: `1 solid ${palette.emeraldBorder}`,
    backgroundColor: palette.emeraldSoft,
    borderRadius: 12,
    padding: 14,
  },
  actionTitle: {
    fontSize: 14,
    color: "#0a4f37",
    marginBottom: 8,
  },
  actionItem: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 6,
    color: "#0a4f37",
  },
  actionNumber: {
    width: 16,
    height: 16,
    borderRadius: 999,
    backgroundColor: palette.emerald,
    color: "#ffffff",
    fontSize: 8,
    textAlign: "center",
    paddingTop: 3,
  },
  actionText: {
    flex: 1,
    fontSize: 10,
  },
});

export function RetroPdfDocument({ aggregate }: RetroPdfDocumentProps) {
  const cardsByColumn = getCardsByColumn(aggregate.cards);
  const counts = getCardCounts(aggregate.cards);

  return (
    <Document title={aggregate.board.title}>
      <Page size="A4" orientation="landscape" style={styles.page}>
        <View style={styles.shell}>
          <View style={styles.headerRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.eyebrow}>{messages.export.report.eyebrow}</Text>
              <Text style={styles.title}>{aggregate.board.title}</Text>
              <Text style={styles.meta}>
                {new Date(aggregate.board.date).toLocaleDateString("ru-RU")}
                {"  ·  "}
                {aggregate.board.status === "completed"
                  ? messages.export.report.statusCompleted
                  : messages.export.report.statusActive}
              </Text>
            </View>
            <View style={styles.metricsGrid}>
              <Metric
                label={messages.export.report.metricTotal}
                value={counts.total}
                accent
              />
              <Metric
                label={messages.export.report.metricGood}
                value={counts.good}
              />
              <Metric
                label={messages.export.report.metricBad}
                value={counts.bad}
              />
              <Metric
                label={messages.export.report.metricActions}
                value={counts.improvement}
              />
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.columns}>
            {BOARD_COLUMNS.map((column) => (
              <View key={column} style={styles.column}>
                <View style={styles.columnHeader}>
                  <Text
                    style={[
                      styles.pill,
                      {
                        backgroundColor: COLUMN_PILL[column].background,
                        color: COLUMN_PILL[column].color,
                      },
                    ]}
                  >
                    {COLUMN_META[column].shortTitle}
                  </Text>
                  <Text style={styles.countBadge}>
                    {cardsByColumn[column].length}
                  </Text>
                </View>
                <Text style={styles.columnTitle}>
                  {COLUMN_META[column].title}
                </Text>
                {cardsByColumn[column].length === 0 ? (
                  <Text style={styles.empty}>
                    {messages.export.report.noCards}
                  </Text>
                ) : (
                  cardsByColumn[column].map((card) => (
                    <View key={card.id} style={styles.card}>
                      <Text style={styles.cardText}>{card.text}</Text>
                      {card.authorName ? (
                        <Text style={styles.cardAuthor}>{card.authorName}</Text>
                      ) : null}
                    </View>
                  ))
                )}
              </View>
            ))}
          </View>

          <View style={styles.actions}>
            <Text style={styles.actionTitle}>
              {messages.export.report.improvementActionsTitle}
            </Text>
            {cardsByColumn.improvement.length === 0 ? (
              <Text style={[styles.cardText, { color: "#0a4f37" }]}>
                {messages.export.report.noImprovementActions}
              </Text>
            ) : (
              cardsByColumn.improvement.map((card, index) => (
                <View key={card.id} style={styles.actionItem}>
                  <Text style={styles.actionNumber}>{index + 1}</Text>
                  <Text style={styles.actionText}>{card.text}</Text>
                </View>
              ))
            )}
          </View>
        </View>
      </Page>
    </Document>
  );
}

type MetricProps = {
  label: string;
  value: number;
  accent?: boolean;
};

function Metric({ label, value, accent }: MetricProps) {
  return (
    <View style={accent ? styles.metricAccent : styles.metric}>
      <Text style={styles.metricLabel}>{label}</Text>
      <Text style={accent ? styles.metricValueAccent : styles.metricValue}>
        {value}
      </Text>
    </View>
  );
}
