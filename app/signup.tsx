import { useRouter } from "expo-router";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

export default function SignupScreen() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Sign-Up</Text>
      <Text style={styles.message}>
        Sign-up करने के लिए हमारी टीम से contact करें।{"\n"}
        Thank you from <Text style={styles.brand}>Digital Menu</Text>.
      </Text>

      <TouchableOpacity style={styles.button} onPress={() => router.push("/")}>
        <Text style={styles.buttonText}>Back to Login</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#f8f9fa",
    padding: 20,
  },
  title: { fontSize: 30, fontWeight: "bold", marginBottom: 20, color: "#333" },
  message: {
    fontSize: 18,
    textAlign: "center",
    color: "#555",
    marginBottom: 30,
    lineHeight: 26,
  },
  brand: { fontWeight: "bold", color: "#ff9800" },
  button: {
    backgroundColor: "#007bff",
    padding: 12,
    borderRadius: 8,
    width: "70%",
    alignItems: "center",
  },
  buttonText: { color: "#fff", fontWeight: "bold", fontSize: 16 },
});
