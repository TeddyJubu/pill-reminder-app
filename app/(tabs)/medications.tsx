import { useCallback, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
} from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { COLORS, FREQUENCY_LABELS } from "@/lib/constants";
import { getMedications, deleteMedication, Medication } from "@/lib/storage";
import { cancelReminders } from "@/lib/notifications";

export default function MedicationsScreen() {
  const router = useRouter();
  const [medications, setMedications] = useState<Medication[]>([]);

  useFocusEffect(
    useCallback(() => {
      loadMedications();
    }, [])
  );

  async function loadMedications() {
    const meds = await getMedications();
    setMedications(meds);
  }

  function handleDelete(med: Medication) {
    Alert.alert(
      "Delete Medication",
      `Are you sure you want to delete ${med.name}?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            await deleteMedication(med.id);
            await cancelReminders(med.id);
            await loadMedications();
          },
        },
      ]
    );
  }

  function renderMedication({ item }: { item: Medication }) {
    return (
      <TouchableOpacity
        style={styles.medCard}
        onPress={() => router.push(`/edit/${item.id}`)}
        activeOpacity={0.7}
      >
        <View style={[styles.colorBar, { backgroundColor: item.color }]} />
        <View style={styles.medInfo}>
          <View style={styles.medHeader}>
            <Text style={styles.medName}>{item.name}</Text>
            {!item.active && (
              <View style={styles.inactiveBadge}>
                <Text style={styles.inactiveBadgeText}>Paused</Text>
              </View>
            )}
          </View>
          <Text style={styles.medDosage}>{item.dosage}</Text>
          <Text style={styles.medFrequency}>
            {FREQUENCY_LABELS[item.frequency]} &middot;{" "}
            {item.times.join(", ")}
          </Text>
        </View>
        <TouchableOpacity
          onPress={() => handleDelete(item)}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="trash-outline" size={20} color={COLORS.danger} />
        </TouchableOpacity>
      </TouchableOpacity>
    );
  }

  return (
    <View style={styles.container}>
      {medications.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="medical-outline" size={64} color={COLORS.border} />
          <Text style={styles.emptyTitle}>No medications yet</Text>
          <Text style={styles.emptySubtitle}>
            Tap the + button to add one
          </Text>
        </View>
      ) : (
        <FlatList
          data={medications}
          keyExtractor={(item) => item.id}
          renderItem={renderMedication}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        />
      )}

      <TouchableOpacity
        style={styles.fab}
        onPress={() => router.push("/add")}
      >
        <Ionicons name="add" size={28} color="#fff" />
      </TouchableOpacity>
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
  medCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.card,
    borderRadius: 14,
    marginBottom: 10,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  colorBar: {
    width: 5,
    alignSelf: "stretch",
  },
  medInfo: {
    flex: 1,
    padding: 16,
  },
  medHeader: {
    flexDirection: "row",
    alignItems: "center",
  },
  medName: {
    fontSize: 16,
    fontWeight: "600",
    color: COLORS.text,
  },
  inactiveBadge: {
    backgroundColor: COLORS.warning + "20",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    marginLeft: 8,
  },
  inactiveBadgeText: {
    fontSize: 11,
    color: COLORS.warning,
    fontWeight: "600",
  },
  medDosage: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  medFrequency: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  fab: {
    position: "absolute",
    right: 20,
    bottom: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.primary,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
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
