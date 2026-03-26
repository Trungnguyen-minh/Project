import React, { useEffect, useState } from "react";
import { View, Text, FlatList, StyleSheet } from "react-native";
import { ref, onValue, set } from "firebase/database";
import { db } from "../firebase/firebaseConfig";
import { useUser } from "../context/UserContext";
import { getRank } from "../utils/rank";

export type LeaderboardItem = {
  uid: string;
  username: string;
  points: number;
};

export let LeaderboardItemList: LeaderboardItem[] = [];

export default function Leaderboard() {
  const { currentUser } = useUser();
  const myUid = currentUser?.uid;

  const [list, setList] = useState<LeaderboardItem[]>([]);

  useEffect(() => {
    const usersRef = ref(db, "users");
    const missionsRef = ref(db, "adminMissions");
    const leaderboardRef = ref(db, "leaderboard");

    // 1. Lắng nghe dữ liệu users + missions, tính điểm và lưu vào leaderboard
    const calculateLeaderboard = () => {
      onValue(usersRef, (usersSnap) => {
        if (!usersSnap.exists()) return;

        onValue(missionsRef, (missionsSnap) => {
          const arr: LeaderboardItem[] = [];

          usersSnap.forEach((userSnap) => {
            const uid = userSnap.key!;
            const username = userSnap.val().username || "Người dùng";

            let completedCount = 0;
            missionsSnap.forEach((missionSnap) => {
              const m = missionSnap.val();
              const submission = m.userSubmissions?.[uid];
              if (submission?.status === "completed") completedCount++;
            });

            const points = completedCount * 10;

            arr.push({ uid, username, points });

            // Lưu từng người dùng vào node leaderboard
            set(ref(db, `leaderboard/${uid}`), { username, points });
          });

          arr.sort((a, b) => b.points - a.points);
          setList(arr);
          LeaderboardItemList = arr;
        });
      });
    };

    calculateLeaderboard();

    // 2. Lắng nghe thay đổi từ leaderboard để cập nhật UI realtime
    const unsubscribe = onValue(leaderboardRef, (snap) => {
      if (!snap.exists()) return;

      const arr: LeaderboardItem[] = [];
      snap.forEach((childSnap) => {
        arr.push({ uid: childSnap.key!, ...childSnap.val() });
      });
      arr.sort((a, b) => b.points - a.points);
      setList(arr);
      LeaderboardItemList = arr;
    });

    return () => unsubscribe();
  }, []);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>🏆 Bảng xếp hạng</Text>
      <FlatList
        data={list}
        keyExtractor={(i) => i.uid}
        renderItem={({ item, index }) => {
          const isMe = item.uid === myUid;
          return (
            <View style={[styles.row, isMe && styles.myRow]}>
              <Text style={[styles.rank, isMe && styles.myText]}>#{index + 1}</Text>
              <Text style={[styles.name, isMe && styles.myText]}>{item.username}</Text>
              <Text style={[styles.points, isMe && styles.myText]}>{item.points} ⭐</Text>
              <Text style={[styles.badge, isMe && styles.myText]}>{getRank(item.points)}</Text>
            </View>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: "#F5F5F5" },
  title: { fontSize: 22, fontWeight: "700", marginBottom: 16, textAlign: "center" },
  row: { flexDirection: "row", justifyContent: "space-between", padding: 12, backgroundColor: "#fff", borderRadius: 8, marginBottom: 10 },
  myRow: { backgroundColor: "#E0F7FA" },
  rank: { fontWeight: "700", fontSize: 16 },
  name: { fontSize: 16 },
  points: { fontWeight: "700", color: "#4CAF50" },
  badge: { fontSize: 16 },
  myText: { color: "#00796B", fontWeight: "800" },
});
