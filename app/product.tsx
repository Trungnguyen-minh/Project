import React, { useEffect, useState } from "react";
import { View, FlatList, Pressable, Alert, StyleSheet } from "react-native";
import { ref, onValue, update } from "firebase/database";
import { db } from "../firebase/firebaseConfig"; // đúng đường dẫn của bạn
import { ThemedText } from "../components/themed-text";
import { useUser } from "../context/UserContext";

const PRODUCTS = [
  { id: "p1", name: "🎫 Voucher 50k", cost: 50 },
  { id: "p2", name: "☕ Ly nước miễn phí", cost: 30 },
  { id: "p3", name: "👕 Áo thun", cost: 120 },
];

export default function Product() {
  const { currentUser } = useUser(); // lấy user từ context
  const [points, setPoints] = useState(0);

  useEffect(() => {
    if (!currentUser) return;

    const userRef = ref(db, `leaderboard/${currentUser.uid}`);

    // Lắng nghe realtime điểm của user
    const unsubscribe = onValue(userRef, (snap) => {
      if (snap.exists()) {
        const data = snap.val();
        setPoints(data.points || 0);
      } else {
        setPoints(0);
      }
    });

    return () => unsubscribe();
  }, [currentUser]);

  const redeem = (product: typeof PRODUCTS[number]) => {
    if (!currentUser) return;

    if (points < product.cost) {
      Alert.alert("❌ Không đủ điểm");
      return;
    }

    const userRef = ref(db, `leaderboard/${currentUser.uid}`);
    update(userRef, { points: points - product.cost })
      .then(() => Alert.alert("🎉 Đổi quà thành công!"))
      .catch(() => Alert.alert("❌ Lỗi khi trừ điểm"));
  };

  if (!currentUser) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ThemedText>Vui lòng đăng nhập để đổi quà</ThemedText>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, padding: 16 }}>
      <ThemedText type="title">🎁 Đổi quà</ThemedText>
      <ThemedText style={{ marginVertical: 8 }}>
        Điểm hiện có: {points} ⭐
      </ThemedText>

      <FlatList
        data={PRODUCTS}
        keyExtractor={(i) => i.id}
        contentContainerStyle={{ gap: 12 }}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <ThemedText style={styles.name}>{item.name}</ThemedText>
            <ThemedText>🎯 {item.cost} điểm</ThemedText>

            <Pressable
              style={[
                styles.btn,
                points < item.cost && { backgroundColor: "#999" },
              ]}
              onPress={() => redeem(item)}
            >
              <ThemedText style={{ color: "#fff" }}>Đổi</ThemedText>
            </Pressable>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: "#fff", padding: 14, borderRadius: 12 },
  name: { fontSize: 16, fontWeight: "700" },
  btn: {
    marginTop: 8,
    backgroundColor: "#4CAF50",
    padding: 10,
    borderRadius: 8,
    alignItems: "center",
  },
});
