import { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
} from "react-native";
import { useRouter } from "expo-router";
import { COLORS, PILL_COLORS } from "@/lib/constants";
import { saveMedication, Medication } from "@/lib/storage";
import { scheduleReminders } from "@/lib/notifications";

const FREQUENCIES = [
  { key: "daily", label: "Once daily" },
  { key: "twice_daily", label: "Twice daily" },
  { key: "weekly", label: "Weekly" },
  { key: "as_needed", label: "As needed" },
] as const;

const TIME_PRESETS: Record<string, string[]> = {
  daily: ["08:00"],
  twice_daily: ["08:00", "20:00"],
  weekly: ["08:00"],
  as_needed: [],
};

export default function AddMedicationScreen() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [dosage, setDosage] = useState("");
  const [frequency, setFrequency] =
    useState<Medication["frequency"]>("daily");
  const [times, setTimes] = useState<string[]>(["08:00"]);
  const [notes, setNotes] = useState("");
  const [color, setColor] = useState(PILL_COLORS[0]);

  function handleFrequencyChange(freq: Medication["frequency"]) {
    setFrequency(freq);
    setTimes(TIME_PRESETS[freq]);
  }

  function updateTime(index: number, value: string) {
    // Basic validation: allow typing in HH:MM format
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
    if (!name.trim()) {
      Alert.alert("Missing Name", "Please enter a medication name.");
      return;
    }
    if (!dosage.trim()) {
      Alert.alert("Missing Dosage", "Please enter the dosage.");
      return;
    }

    const med: Medication = {
      id: Date.now().toString(),
      name: name.trim(),
      dosage: dosage.trim(),
      frequency,
      times,
      notes: notes.trim(),
      color,
      active: true,
      createdAt: new Date().toISOString(),
    };

    await saveMedication(med);
    await scheduleReminders(med);
    router.back();
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.label}>Medication Name</Text>
      <TextInput
        style={styles.input}
        placeholder="e.g. Ibuprofen"
        placeholderTextColor={COLORS.textSecondary}
        value={name}
        onChangeText={setName}
        autoFocus
      />

      <Text style={styles.label}>Dosage</Text>
      <TextInput
        style={styles.input}
        placeholder="e.g. 200mg, 1 tablet"
        placeholderTextColor={COLORS.textSecondary}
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
            onPress={() => handleFrequencyChange(f.key)}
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
                placeholder="HH:MM"
                placeholderTextColor={COLORS.textSecondary}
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

      <Text style={styles.label}>Notes (optional)</Text>
      <TextInput
        style={[styles.input, styles.notesInput]}
        placeholder="Take with food, etc."
        placeholderTextColor={COLORS.textSecondary}
        value={notes}
        onChangeText={setNotes}
        multiline
      />

      <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
        <Text style={styles.saveBtnText}>Save Medication</Text>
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
});
