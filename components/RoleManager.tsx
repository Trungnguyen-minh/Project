import React, { useEffect, useState } from "react";
import { View, FlatList, Pressable, StyleSheet, Alert } from "react-native";
import { ThemedText } from "@/components/themed-text";
import { db } from "@/firebase/firebaseConfig";
import { ref, onValue, update, set } from "firebase/database";

type UserRecord = {
  uid: string;
  username?: string;
  role?: string;
};

type RoleManagerProps = {
  currentUser: { username: string; role: string } | null;
};

export default function RoleManager({ currentUser }: RoleManagerProps) {
  const [users, setUsers] = useState<UserRecord[]>([]);

  useEffect(() => {
    if (!currentUser) {
      Alert.alert("Lỗi", "Bạn cần đăng nhập!");
      return;
    }

    if (currentUser.role !== "admin") {
      Alert.alert("Lỗi", "Chỉ admin mới được phép truy cập phân quyền!");
      return;
    }

    const usersRef = ref(db, "users");
    const unsub = onValue(usersRef, (snap) => {
      const data = snap.val() || {};

      const arr = Object.keys(data)
        .filter((k) => data[k]?.username)
        .map((k) => ({ uid: k, ...data[k] }));

      setUsers(arr);
    });

    return () => unsub();
  }, [currentUser]);

  // ✔ FIX: update role bằng set() để đảm bảo hoạt động
  const setRole = async (uid: string, role: string) => {
    if (!currentUser || currentUser.role !== "admin") {
      return Alert.alert("Lỗi", "Chỉ admin mới có quyền thay đổi quyền!");
    }
    try {
      console.log("Updating role for:", uid, "→", role);

      // Cập nhật trực tiếp vào field role
      await set(ref(db, `users/${uid}/role`), role);

      Alert.alert("Thành công", `Đã chuyển quyền sang: ${role}`);
    } catch (err) {
      console.log("Role update error:", err);
      Alert.alert("Lỗi", "Không thể cập nhật quyền!");
    }
  };

  const deleteUser = (uid: string) => {
    if (!currentUser || currentUser.role !== "admin") {
      return Alert.alert("Lỗi", "Chỉ admin mới có quyền xoá user!");
    }

    Alert.alert("Xác nhận", "Bạn có chắc muốn xoá user này?", [
      { text: "Hủy" },
      {
        text: "Xoá",
        style: "destructive",
        onPress: async () => {
          try {
            await set(ref(db, `users/${uid}`), null);
            Alert.alert("Đã xoá", "Tài khoản đã bị xoá");
          } catch (err) {
            console.log(err);
            Alert.alert("Lỗi", "Không thể xoá user!");
          }
        },
      },
    ]);
  };

  const renderItem = ({ item }: { item: UserRecord }) => (
    <View style={styles.row}>
      <View style={{ flex: 1 }}>
        <ThemedText style={{ fontWeight: "700" }}>{item.username}</ThemedText>
        <ThemedText style={{ color: "#888" }}>Role: {item.role}</ThemedText>
      </View>

      <View style={styles.actions}>
        <Pressable style={styles.roleBtn} onPress={() => setRole(item.uid, "user")}>
          <ThemedText>User</ThemedText>
        </Pressable>

        <Pressable style={styles.roleBtn} onPress={() => setRole(item.uid, "moderator")}>
          <ThemedText>Mod</ThemedText>
        </Pressable>

        <Pressable style={[styles.roleBtn, styles.admin]} onPress={() => setRole(item.uid, "admin")}>
          <ThemedText style={{ color: "#fff" }}>Admin</ThemedText>
        </Pressable>

        <Pressable
          style={[styles.roleBtn, { backgroundColor: "#ef4444" }]}
          onPress={() => deleteUser(item.uid)}
        >
          <ThemedText style={{ color: "#fff" }}>Xóa</ThemedText>
        </Pressable>
      </View>
    </View>
  );

  if (!currentUser) {
    return (
      <View style={styles.container}>
        <ThemedText type="title">Quản lý phân quyền</ThemedText>
        <ThemedText style={{ marginTop: 20, color: "red" }}>
          Bạn cần đăng nhập để xem trang này.
        </ThemedText>
      </View>
    );
  }

  if (currentUser.role !== "admin") {
    return (
      <View style={styles.container}>
        <ThemedText type="title">Quản lý phân quyền</ThemedText>
        <ThemedText style={{ marginTop: 20, color: "red" }}>
          Bạn không có quyền truy cập!
        </ThemedText>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ThemedText type="title">Quản lý phân quyền</ThemedText>

      {users.length === 0 ? (
        <ThemedText style={{ marginTop: 20 }}>Chưa có user nào.</ThemedText>
      ) : (
        <FlatList data={users} renderItem={renderItem} keyExtractor={(i) => i.uid} style={{ marginTop: 12 }} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 12, flex: 1 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.1)",
  },
  actions: { flexDirection: "row", flexWrap: "wrap" },
  roleBtn: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: "#e6eefc",
    marginRight: 8,
    marginTop: 4,
  },
  admin: { backgroundColor: "#1f6feb" },
});
