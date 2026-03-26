import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from "react-native";
import { ref, set, get, push, update } from "firebase/database";
import { db } from "../../firebase/firebaseConfig";
import { AppColors } from "../../constants/theme";
import RoleManager from "../../components/RoleManager";
import { useUser } from "../../context/UserContext";
import { router } from "expo-router";

/* ================== TYPE ================== */
type User = {
  uid: string;
  username: string;
  password: string;
  role: "admin" | "user";
  createdAt: number;
  lastLoginAt: number;
};

export default function Setting() {
  /* ================== CONTEXT ================== */
  const { currentUser: contextUser, setCurrentUser } = useUser();

  /* ================== STATE ================== */
  const [mode, setMode] =
    useState<"setting" | "login" | "register" | "account">(contextUser ? "account" : "setting");

  const [username, setUsername] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [confirm, setConfirm] = useState<string>("");

  const [loading, setLoading] = useState<boolean>(false);
  const [showPassword, setShowPassword] = useState<boolean>(false);

  const [showRoleManager, setShowRoleManager] = useState<boolean>(false);

  /* ================== LOGIN ================== */
  const handleLogin = async () => {
    if (!username || !password) {
      Alert.alert("Lỗi", "Nhập đủ tài khoản và mật khẩu");
      return;
    }

    setLoading(true);

    try {
      const snap = await get(ref(db, "users"));

      if (!snap.exists()) {
        Alert.alert("Lỗi", "Chưa có tài khoản nào");
        setLoading(false);
        return;
      }

      let foundUser: User | null = null;

      snap.forEach((child) => {
        const u = child.val() as User;
        if (u.username === username && u.password === password) {
          foundUser = u;
          return true; // dừng forEach
        }
      });

      if (!foundUser) {
        Alert.alert("Lỗi", "Sai tài khoản hoặc mật khẩu");
        setLoading(false);
        return;
      }

      // ❗ Set vào Context
      const user: User = foundUser;
      setCurrentUser({
        uid: user.uid,
        username: user.username,
        password: user.password,
        role: user.role,
        createdAt: user.createdAt,
        lastLoginAt: Date.now(),
      });

      setUsername("");
      setPassword("");
      setMode("account");
    } catch (e) {
      Alert.alert("Lỗi", "Không thể đăng nhập");
    }

    setLoading(false);
  };

  /* ================== REGISTER ================== */
  const handleRegister = async () => {
    if (!username || !password || !confirm) {
      Alert.alert("Lỗi", "Nhập đủ thông tin");
      return;
    }

    if (password !== confirm) {
      Alert.alert("Lỗi", "Mật khẩu không khớp");
      return;
    }

    setLoading(true);

    try {
      const usersRef = ref(db, "users");
      const snap = await get(usersRef);

      snap.forEach((child) => {
        if (child.val().username === username) {
          throw new Error("USERNAME_EXISTS");
        }
      });

      const uid = push(usersRef).key!;
      const isFirstUser = !snap.exists();

      const newUser: User = {
        uid,
        username,
        password,
        role: isFirstUser ? "admin" : "user",
        createdAt: Date.now(),
        lastLoginAt: Date.now(),
      };

      await set(ref(db, `users/${uid}`), newUser);

      Alert.alert(
        "Thành công",
        isFirstUser ? "Bạn là ADMIN đầu tiên" : "Tạo tài khoản thành công"
      );

      setUsername("");
      setPassword("");
      setConfirm("");
      setMode("login");
    } catch (e: any) {
      Alert.alert(
        "Lỗi",
        e.message === "USERNAME_EXISTS"
          ? "Tên đăng nhập đã tồn tại"
          : "Không thể đăng ký"
      );
    }

    setLoading(false);
  };

  /* ================== LOGOUT ================== */
  const handleLogout = () => {
    setCurrentUser(null);
    setShowRoleManager(false);
    setMode("setting");
  };

  /* ================== UI ================== */
  if (mode === "setting") {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Cài đặt</Text>
        <TouchableOpacity style={styles.button} onPress={() => setMode("login")}>
          <Text style={styles.buttonText}>Đăng nhập</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.button}
          onPress={() => setMode("register")}
        >
          <Text style={styles.buttonText}>Đăng ký</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (mode === "login") {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Đăng nhập</Text>

        <TextInput
          style={styles.input}
          placeholder="Username"
          value={username}
          onChangeText={setUsername}
        />

        <TextInput
          style={styles.input}
          placeholder="Password"
          secureTextEntry={!showPassword}
          value={password}
          onChangeText={setPassword}
        />

        <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
          <Text style={styles.link}>
            {showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.button} onPress={handleLogin}>
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>Đăng nhập</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity onPress={() => setMode("register")}>
          <Text style={styles.link}>Chưa có tài khoản? Đăng ký</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (mode === "register") {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Đăng ký</Text>

        <TextInput
          style={styles.input}
          placeholder="Username"
          value={username}
          onChangeText={setUsername}
        />

        <TextInput
          style={styles.input}
          placeholder="Password"
          secureTextEntry={!showPassword}
          value={password}
          onChangeText={setPassword}
        />

        <TextInput
          style={styles.input}
          placeholder="Confirm password"
          secureTextEntry={!showPassword}
          value={confirm}
          onChangeText={setConfirm}
        />

        <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
          <Text style={styles.link}>
            {showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.button} onPress={handleRegister}>
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>Tạo tài khoản</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity onPress={() => setMode("login")}>
          <Text style={styles.link}>Đã có tài khoản? Đăng nhập</Text>
        </TouchableOpacity>
      </View>
    );
  }

  /* ================== ACCOUNT ================== */
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Tài khoản</Text>

      <Text>Username: {contextUser?.username}</Text>
      <Text>Role: {contextUser?.role}</Text>

      <TouchableOpacity
        style={[styles.button, { backgroundColor: "#4CAF50" }]}
        onPress={() => router.push("/product")}
      >
        <Text style={styles.buttonText}>🎁 Đổi quà</Text>
      </TouchableOpacity>

       <TouchableOpacity
               style={[styles.button, { backgroundColor: "#4CAF50" }]}
               onPress={() => router.push("/ranking")}>
               <Text style={styles.buttonText}>bảng xếp hạng</Text>
       </TouchableOpacity>

      {contextUser?.role === "admin" && (
        <>
          <TouchableOpacity
            style={[styles.button, { backgroundColor: AppColors.success }]}
            onPress={() => setShowRoleManager(!showRoleManager)}
          >
            <Text style={styles.buttonText}>Quản lý phân quyền</Text>
          </TouchableOpacity>

          {showRoleManager && (
            <RoleManager currentUser={contextUser} />
          )}
        </>
      )}

      <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
        <Text style={styles.logoutText}>Đăng xuất</Text>
      </TouchableOpacity>
    </View>
  );
}

/* ================== STYLES ================== */
const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
    backgroundColor: AppColors.bgMain,
  },
  title: {
    fontSize: 26,
    fontWeight: "700",
    marginBottom: 20,
    color: AppColors.primaryDark,
  },
  input: {
    width: "100%",
    borderWidth: 1,
    borderColor: AppColors.borderColor,
    padding: 12,
    borderRadius: 8,
    marginBottom: 15,
    backgroundColor: AppColors.bgLight,
    color: AppColors.primaryDark,
  },
  button: {
    width: "100%",
    backgroundColor: AppColors.primary,
    padding: 14,
    borderRadius: 10,
    marginBottom: 12,
  },
  buttonText: {
    color: "#fff",
    textAlign: "center",
    fontSize: 16,
    fontWeight: "700",
  },
  link: {
    color: AppColors.primary,
    marginBottom: 12,
  },
  logoutBtn: {
    backgroundColor: AppColors.error,
    padding: 14,
    borderRadius: 10,
    marginTop: 20,
  },
  logoutText: {
    color: "#fff",
    fontWeight: "700",
  },
});  
