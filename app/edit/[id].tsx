import { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  Switch,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { COLORS, PILL_COLORS } from "@/lib/constants";
import {
  getMedications,
  saveMedication,
  deleteMedication,
  Medication,
} from "@/lib/storage";
import { scheduleReminders, cancelReminders } from "@/lib/notifications";

const FREQUENCIES = [
  { key: "daily", label: "Once daily" },
  { key: "twice_daily", label: "Twice daily" },
  { key: "weekly", label: "Weekly" },
  { key: "as_needed", label: "As needed" },
] as const;

export default function EditMedicationScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [name, setName] = useState("");
  const [dosage, setDosage] = useState("");
  const [frequency, setFrequency] =
    useState<Medication["frequency"]>("daily");
  const [times, setTimes] = useState<string[]>(["08:00"]);
  const [notes, setNotes] = useState("");
  const [color, setColor] = useState(PILL_COLORS[0]);
  const [active, setActive] = useState(true);
  const [originalMed, setOriginalMed] = useState<Medication | null>(null);

  useEffect(() => {
    loadMedication();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function loadMedication() {
    const meds = await getMedications();
    const med = meds.find((m) => m.id === id);
    if (!med) {
      Alert.alert("Not Found", "Medication not found.");
      router.back();
      return;
    }
    setOriginalMed(med);
    setName(med.name);
    setDosage(med.dosage);
    setFrequency(med.frequency);
    setTimes(med.times);
    setNotes(med.notes);
    setColor(med.color);
    setActive(med.active);
  }

  function updateTime(index: number, value: string) {
    const cleaned = value.replace(/[^0-9:]/g, "");
    const updated = [...times];
    updated[index] = cleaned;
    setTimes(updated);
  }

  function addTimeSlot() {
    setTimes([...times, "12:00"]);
  }

  function removeTimeSlot(index: number) {
    setTimes(times.filter((_, i) => i !== index));
  }

  async function handleSave() {
    if (!name.trim() || !originalMed) return;

    const med: Medication = {
      ...originalMed,
      name: name.trim(),
      dosage: dosage.trim(),
      frequency,
      times,
      notes: notes.trim(),
      color,
      active,
    };

    await saveMedication(med);
    await scheduleReminders(med);
    router.back();
  }

  async function handleDelete() {
    Alert.alert(
      "Delete Medication",
      `Are you sure you want to delete ${name}?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            if (id) {
              await deleteMedication(id);
              await cancelReminders(id);
            }
            router.back();
          },
        },
      ]
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.activeRow}>
        <Text style={styles.activeLabel}>Active</Text>
        <Switch
          value={active}
          onValueChange={setActive}
          trackColor={{ true: COLORS.primary }}
        />
      </View>

      <Text style={styles.label}>Medication Name</Text>
      <TextInput
        style={styles.input}
        value={name}
        onChangeText={setName}
      />

      <Text style={styles.label}>Dosage</Text>
      <TextInput
        style={styles.input}
        value={dosage}
        onChangeText={setDosage}
      />

      <Text style={styles.label}>Frequency</Text>
      <View style={styles.freqRow}>
        {FREQUENCIES.map((f) => (
          <TouchableOpacity
            key={f.key}
            style={[
              styles.freqBtn,
              frequency === f.key && styles.freqBtnActive,
            ]}
            onPress={() => {
              setFrequency(f.key);
              if (f.key === "as_needed") setTimes([]);
              else if (times.length === 0) setTimes(["08:00"]);
            }}
          >
            <Text
              style={[
                styles.freqBtnText,
                frequency === f.key && styles.freqBtnTextActive,
              ]}
            >
              {f.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {frequency !== "as_needed" && (
        <>
          <Text style={styles.label}>Reminder Times</Text>
          {times.map((time, index) => (
            <View key={index} style={styles.timeRow}>
              <TextInput
                style={[styles.input, styles.timeInput]}
                value={time}
                onChangeText={(v) => updateTime(index, v)}
                keyboardType="numbers-and-punctuation"
                maxLength={5}
              />
              {times.length > 1 && (
                <TouchableOpacity
                  onPress={() => removeTimeSlot(index)}
                  style={styles.removeTimeBtn}
                >
                  <Text style={styles.removeTimeBtnText}>Remove</Text>
                </TouchableOpacity>
              )}
            </View>
          ))}
          <TouchableOpacity onPress={addTimeSlot} style={styles.addTimeBtn}>
            <Text style={styles.addTimeBtnText}>+ Add time</Text>
          </TouchableOpacity>
        </>
      )}

      <Text style={styles.label}>Color</Text>
      <View style={styles.colorRow}>
        {PILL_COLORS.map((c) => (
          <TouchableOpacity
            key={c}
            style={[
              styles.colorDot,
              { backgroundColor: c },
              color === c && styles.colorDotActive,
            ]}
            onPress={() => setColor(c)}
          />
        ))}
      </View>

      <Text style={styles.label}>Notes</Text>
      <TextInput
        style={[styles.input, styles.notesInput]}
        value={notes}
        onChangeText={setNotes}
        multiline
      />

      <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
        <Text style={styles.saveBtnText}>Save Changes</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.deleteBtn} onPress={handleDelete}>
        <Text style={styles.deleteBtnText}>Delete Medication</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  activeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
  },
  activeLabel: {
    fontSize: 16,
    fontWeight: "600",
    color: COLORS.text,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.text,
    marginBottom: 6,
    marginTop: 16,
  },
  input: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    color: COLORS.text,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  freqRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  freqBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  freqBtnActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  freqBtnText: {
    fontSize: 13,
    color: COLORS.text,
    fontWeight: "500",
  },
  freqBtnTextActive: {
    color: "#fff",
  },
  timeRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  timeInput: {
    flex: 1,
  },
  removeTimeBtn: {
    marginLeft: 10,
  },
  removeTimeBtnText: {
    color: COLORS.danger,
    fontSize: 14,
  },
  addTimeBtn: {
    marginTop: 4,
  },
  addTimeBtnText: {
    color: COLORS.primary,
    fontSize: 14,
    fontWeight: "600",
  },
  colorRow: {
    flexDirection: "row",
    gap: 12,
  },
  colorDot: {
    width: 32,
    height: 32,
    borderRadius: 16,
  },
  colorDotActive: {
    borderWidth: 3,
    borderColor: COLORS.text,
  },
  notesInput: {
    height: 80,
    textAlignVertical: "top",
  },
  saveBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    padding: 16,
    alignItems: "center",
    marginTop: 24,
  },
  saveBtnText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
  },
  deleteBtn: {
    borderRadius: 14,
    padding: 16,
    alignItems: "center",
    marginTop: 10,
    borderWidth: 1,
    borderColor: COLORS.danger,
  },
  deleteBtnText: {
    color: COLORS.danger,
    fontSize: 16,
    fontWeight: "600",
  },
});
