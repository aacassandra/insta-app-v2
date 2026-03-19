import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Colors } from "../../constants/Colors";
import authService from "../../services/auth.service";
import { useAuthStore } from "../../store/useAuthStore";

const LoginScreen = ({ navigation }: any) => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const { setAuth } = useAuthStore();

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert("Error", "Please fill all fields");
      return;
    }

    setLoading(true);
    try {
      const response = await authService.login({
        email,
        password,
      });
      setAuth(response.user, response.token);
    } catch (error: any) {
      const message = error.response?.data?.message || "Unauthorized";
      Alert.alert("Error", message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.inner}
      >
        <View style={styles.formContainer}>
          <Text style={styles.logo}>InstaApp</Text>

          <TextInput
            style={styles.input}
            placeholder="Phone number, username or email"
            placeholderTextColor={Colors.textSecondary}
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
          />

          <TextInput
            style={styles.input}
            placeholder="Password"
            placeholderTextColor={Colors.textSecondary}
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />

          <TouchableOpacity
            style={[
              styles.button,
              (!email || !password || loading) && { opacity: 0.7 },
            ]}
            onPress={handleLogin}
            disabled={loading || !email || !password}
          >
            <Text style={styles.buttonText}>
              {loading ? "Logging in..." : "Log In"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.forgotPassword}>
            <Text style={styles.forgotPasswordText}>Forgot password?</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Don't have an account? </Text>
          <TouchableOpacity onPress={() => navigation.navigate("Register")}>
            <Text style={styles.footerAction}>Sign Up</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  inner: {
    flex: 1,
    paddingHorizontal: 30,
    justifyContent: "center",
    alignItems: "center", // Added to center on web
  },
  formContainer: {
    width: "100%",
    maxWidth: 400, // Limit width for web/tablets
    alignItems: "center",
    backgroundColor: Platform.OS === "web" ? "#fff" : "transparent",
    padding: Platform.OS === "web" ? 40 : 0,
    borderWidth: Platform.OS === "web" ? 1 : 0,
    borderColor: Colors.border,
    borderRadius: Platform.OS === "web" ? 8 : 0,
  },
  logo: {
    fontSize: 50,
    fontWeight: "bold",
    color: Colors.text,
    marginBottom: 40,
    fontFamily: Platform.OS === "ios" ? "Snell Roundhand" : "serif",
  },
  input: {
    width: "100%",
    height: 48,
    backgroundColor: Colors.surface,
    borderWidth: 0.5,
    borderColor: Colors.border,
    borderRadius: 5,
    paddingHorizontal: 15,
    marginBottom: 12,
    color: Colors.text,
  },
  button: {
    width: "100%",
    height: 48,
    backgroundColor: Colors.primary,
    borderRadius: 5,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 10,
  },
  buttonText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 14,
  },
  forgotPassword: {
    marginTop: 15,
  },
  forgotPasswordText: {
    color: Colors.secondary,
    fontSize: 12,
    fontWeight: "600",
  },
  footer: {
    flexDirection: "row",
    position: Platform.OS === "web" ? "relative" : "absolute", // Change for web
    bottom: Platform.OS === "web" ? 0 : 20,
    marginTop: Platform.OS === "web" ? 20 : 0,
    alignSelf: "center",
    borderTopWidth: 0.5,
    borderTopColor: Colors.border,
    paddingTop: Platform.OS === "web" ? 15 : 15,
    paddingBottom: Platform.OS === "web" ? 15 : 0,
    width: "100%",
    maxWidth: 400,
    justifyContent: "center",
    backgroundColor: Platform.OS === "web" ? "#fff" : "transparent",
    borderWidth: Platform.OS === "web" ? 1 : 0,
    borderColor: Colors.border,
    borderRadius: Platform.OS === "web" ? 8 : 0,
  },
  footerText: {
    color: Colors.textSecondary,
    fontSize: 12,
  },
  footerAction: {
    color: Colors.primary,
    fontSize: 12,
    fontWeight: "bold",
  },
});

export default LoginScreen;
