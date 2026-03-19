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
import Toast from "react-native-toast-message";

const RegisterScreen = ({ navigation }: any) => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [loading, setLoading] = useState(false);
  const { setAuth } = useAuthStore();

  const handleRegister = async () => {
    if (!name || !email || !password || !passwordConfirmation) {
      Alert.alert("Error", "Please fill all fields");
      return;
    }
    if (password !== passwordConfirmation) {
      Alert.alert("Error", "Passwords do not match");
      return;
    }

    setLoading(true);
    try {
      const response = await authService.register({
        name,
        email,
        password,
        password_confirmation: passwordConfirmation,
      });
      Toast.show({
        type: "success",
        text1: "Berhasil",
        text2: "Akun Anda berhasil didaftarkan!",
      });
      setAuth(response.user, response.token);
    } catch (error: any) {
      // Parsing error Laravel
      const errorData = error.response?.data;
      let errorMsg = "Terjadi kesalahan saat pendaftaran";

      if (errorData) {
        // Jika Laravel mengembalikan objek validasi (key: [messages])
        const firstErrorKey = Object.keys(errorData)[0];
        if (Array.isArray(errorData[firstErrorKey])) {
          errorMsg = errorData[firstErrorKey][0];
        } else if (typeof errorData.message === "string") {
          errorMsg = errorData.message;
        }
      }

      Toast.show({
        type: "error",
        text1: "Pendaftaran Gagal",
        text2: errorMsg,
      });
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
          <Text style={styles.subtitle}>
            Sign up to see photos and videos from your friends.
          </Text>

          <TextInput
            style={styles.input}
            placeholder="Full Name"
            placeholderTextColor={Colors.textSecondary}
            value={name}
            onChangeText={setName}
            autoCapitalize="words"
          />

          <TextInput
            style={styles.input}
            placeholder="Email address"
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

          <TextInput
            style={styles.input}
            placeholder="Confirm Password"
            placeholderTextColor={Colors.textSecondary}
            secureTextEntry
            value={passwordConfirmation}
            onChangeText={setPasswordConfirmation}
          />

          <TouchableOpacity
            style={[styles.button, loading && { opacity: 0.7 }]}
            onPress={handleRegister}
            disabled={loading}
          >
            <Text style={styles.buttonText}>
              {loading ? "Creating account..." : "Sign Up"}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Have an account? </Text>
          <TouchableOpacity onPress={() => navigation.navigate("Login")}>
            <Text style={styles.footerAction}>Log In</Text>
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
    alignItems: "center",
  },
  formContainer: {
    width: "100%",
    maxWidth: 400,
    alignItems: "center",
    backgroundColor: Platform.OS === "web" ? "#fff" : "transparent",
    padding: Platform.OS === "web" ? 40 : 0,
    borderWidth: Platform.OS === "web" ? 1 : 0,
    borderColor: Colors.border,
    borderRadius: Platform.OS === "web" ? 8 : 0,
  },
  logo: {
    fontSize: 40,
    fontWeight: "bold",
    color: Colors.text,
    marginBottom: 10,
    fontFamily: Platform.OS === "ios" ? "Snell Roundhand" : "serif",
  },
  subtitle: {
    fontSize: 16,
    color: Colors.textSecondary,
    textAlign: "center",
    marginBottom: 24,
    fontWeight: "600",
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
  footer: {
    flexDirection: "row",
    position: Platform.OS === "web" ? "relative" : "absolute",
    bottom: Platform.OS === "web" ? 0 : 20,
    marginTop: Platform.OS === "web" ? 20 : 0,
    alignSelf: "center",
    borderTopWidth: Platform.OS === "web" ? 0 : 0.5,
    borderTopColor: Colors.border,
    paddingTop: 15,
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

export default RegisterScreen;
