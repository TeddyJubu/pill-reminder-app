import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { requestPermissions } from "@/lib/notifications";

export default function RootLayout() {
  useEffect(() => {
    requestPermissions();
  }, []);

  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen
          name="add"
          options={{
            presentation: "modal",
            headerShown: true,
            title: "Add Medication",
            headerTintColor: "#5B8DEF",
          }}
        />
        <Stack.Screen
          name="edit/[id]"
          options={{
            presentation: "modal",
            headerShown: true,
            title: "Edit Medication",
            headerTintColor: "#5B8DEF",
          }}
        />
      </Stack>
    </>
  );
}
