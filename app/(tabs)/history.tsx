import { useCallback, useState } from "react";
import { View, Text, StyleSheet, SectionList } from "react-native";
import { useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { COLORS } from "@/lib/constants";
import { getLog, getMedications, LogEntry } from "@/lib/storage";

interface HistoryItem extends LogEntry {
  medicationName: string;
  medicationColor: string;
  dosage: string;
}

interface Section {
  title: string;
  data: HistoryItem[];
}

export default function HistoryScreen() {
  const [sections, setSections] = useState<Section[]>([]);

  useFocusEffect(
    useCallback(() => {
      loadHistory();
    }, [])
  );

  async function loadHistory() {
    const [log, meds] = await Promise.all([getLog(), getMedications()]);
    const medsMap = new Map(meds.map((m) => [m.id, m]));

    const items: HistoryItem[] = log
      .map((entry) => {
        const med = medsMap.get(entry.medicationId);
        return {
          ...entry,
          medicationName: med?.name ?? "Unknown",
          medicationColor: med?.color ?? COLORS.textSecondary,
          dosage: med?.dosage ?? "",
        };
      })
      .sort(
        (a, b) =>
          new Date(b.takenAt).getTime() - new Date(a.takenAt).getTime()
      );

    const grouped = new Map<string, HistoryItem[]>();
    for (const item of items) {
      const date = new Date(item.takenAt).toLocaleDateString("en-US", {
        weekday: "long",
        month: "short",
        day: "numeric",
      });
      if (!grouped.has(date)) grouped.set(date, []);
      grouped.get(date)!.push(item);
    }

    setSections(
      Array.from(grouped.entries()).map(([title, data]) => ({ title, data }))
    );
  }

  function formatTime(iso: string) {
    return new Date(iso).toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
    });
  }

  return (
    <View style={styles.container}>
      {sections.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="time-outline" size={64} color={COLORS.border} />
          <Text style={styles.emptyTitle}>No history yet</Text>
          <Text style={styles.emptySubtitle}>
            Doses you take will appear here
          </Text>
        </View>
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={(item) => item.id}
          renderSectionHeader={({ section }) => (
            <Text style={styles.sectionHeader}>{section.title}</Text>
          )}
          renderItem={({ item }) => (
            <View style={styles.historyCard}>
              <View
                style={[
                  styles.dot,
                  { backgroundColor: item.medicationColor },
                ]}
              />
              <View style={styles.historyInfo}>
                <Text style={styles.historyName}>{item.medicationName}</Text>
                <Text style={styles.historyMeta}>{item.dosage}</Text>
              </View>
              <Text style={styles.historyTime}>
                {formatTime(item.takenAt)}
              </Text>
            </View>
          )}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  list: {
    padding: 20,
  },
  sectionHeader: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.textSecondary,
    marginBottom: 8,
    marginTop: 16,
  },
  historyCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  historyInfo: {
    flex: 1,
    marginLeft: 12,
  },
  historyName: {
    fontSize: 15,
    fontWeight: "600",
    color: COLORS.text,
  },
  historyMeta: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  historyTime: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  empty: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 40,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: COLORS.text,
    marginTop: 16,
  },
  emptySubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
});
