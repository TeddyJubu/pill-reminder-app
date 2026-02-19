import { useCallback, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
} from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { COLORS } from "@/lib/constants";
import {
  getMedications,
  getTodayLog,
  logDose,
  Medication,
  LogEntry,
} from "@/lib/storage";

interface ScheduledDose {
  medication: Medication;
  time: string;
  taken: boolean;
}

export default function TodayScreen() {
  const router = useRouter();
  const [doses, setDoses] = useState<ScheduledDose[]>([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      loadDoses();
    }, [])
  );

  async function loadDoses() {
    const meds = await getMedications();
    const todayLog = await getTodayLog();
    const activeMeds = meds.filter((m) => m.active);

    const scheduled: ScheduledDose[] = [];
    for (const med of activeMeds) {
      if (med.frequency === "as_needed") continue;
      for (const time of med.times) {
        const taken = todayLog.some(
          (l) => l.medicationId === med.id && l.scheduled === time
        );
        scheduled.push({ medication: med, time, taken });
      }
    }

    scheduled.sort((a, b) => a.time.localeCompare(b.time));
    setDoses(scheduled);
    setLoading(false);
  }

  async function handleTakeDose(dose: ScheduledDose) {
    if (dose.taken) return;
    const entry: LogEntry = {
      id: Date.now().toString(),
      medicationId: dose.medication.id,
      takenAt: new Date().toISOString(),
      scheduled: dose.time,
    };
    await logDose(entry);
    await loadDoses();
  }

  const takenCount = doses.filter((d) => d.taken).length;
  const totalCount = doses.length;

  function renderDose({ item }: { item: ScheduledDose }) {
    return (
      <TouchableOpacity
        style={[styles.doseCard, item.taken && styles.doseCardTaken]}
        onPress={() => handleTakeDose(item)}
        activeOpacity={item.taken ? 1 : 0.7}
      >
        <View
          style={[
            styles.pillDot,
            { backgroundColor: item.medication.color },
            item.taken && styles.pillDotTaken,
          ]}
        >
          {item.taken && (
            <Ionicons name="checkmark" size={14} color="#fff" />
          )}
        </View>
        <View style={styles.doseInfo}>
          <Text style={[styles.doseName, item.taken && styles.doseNameTaken]}>
            {item.medication.name}
          </Text>
          <Text style={styles.doseMeta}>
            {item.medication.dosage} &middot; {item.time}
          </Text>
        </View>
        {!item.taken && (
          <View style={styles.takeBtn}>
            <Text style={styles.takeBtnText}>Take</Text>
          </View>
        )}
      </TouchableOpacity>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.greeting}>{"Today's Schedule"}</Text>
        {totalCount > 0 && (
          <View style={styles.progress}>
            <View style={styles.progressBar}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width:
                      totalCount > 0
                        ? `${(takenCount / totalCount) * 100}%`
                        : "0%",
                  },
                ]}
              />
            </View>
            <Text style={styles.progressText}>
              {takenCount}/{totalCount} taken
            </Text>
          </View>
        )}
      </View>

      {doses.length === 0 && !loading ? (
        <View style={styles.empty}>
          <Ionicons name="medical-outline" size={64} color={COLORS.border} />
          <Text style={styles.emptyTitle}>No medications scheduled</Text>
          <Text style={styles.emptySubtitle}>
            Add a medication to get started
          </Text>
          <TouchableOpacity
            style={styles.addBtn}
            onPress={() => router.push("/add")}
          >
            <Ionicons name="add" size={20} color="#fff" />
            <Text style={styles.addBtnText}>Add Medication</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={doses}
          keyExtractor={(item) => `${item.medication.id}-${item.time}`}
          renderItem={renderDose}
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
  header: {
    padding: 20,
    paddingTop: 8,
  },
  greeting: {
    fontSize: 28,
    fontWeight: "700",
    color: COLORS.text,
  },
  progress: {
    marginTop: 12,
  },
  progressBar: {
    height: 8,
    backgroundColor: COLORS.border,
    borderRadius: 4,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    backgroundColor: COLORS.success,
    borderRadius: 4,
  },
  progressText: {
    marginTop: 4,
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  list: {
    padding: 20,
    paddingTop: 0,
  },
  doseCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 16,
    marginBottom: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  doseCardTaken: {
    opacity: 0.6,
  },
  pillDot: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
  },
  pillDotTaken: {
    opacity: 0.8,
  },
  doseInfo: {
    flex: 1,
    marginLeft: 12,
  },
  doseName: {
    fontSize: 16,
    fontWeight: "600",
    color: COLORS.text,
  },
  doseNameTaken: {
    textDecorationLine: "line-through",
    color: COLORS.textSecondary,
  },
  doseMeta: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  takeBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  takeBtnText: {
    color: "#fff",
    fontWeight: "600",
    fontSize: 14,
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
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 25,
    marginTop: 20,
  },
  addBtnText: {
    color: "#fff",
    fontWeight: "600",
    marginLeft: 6,
  },
});
