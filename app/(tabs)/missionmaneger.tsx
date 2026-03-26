import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  Pressable,
  Alert,
} from "react-native";
import * as FileSystem from "expo-file-system";
import * as MediaLibrary from "expo-media-library";
import { db } from "../../firebase/firebaseConfig";
import { ref, onValue } from "firebase/database";
import { notifyMissionCompleted } from "@/utils/notifications";
export type MissionType = "ADMIN" | "USER";

export interface Mission {
  firebaseKey: string;
  title: string;
  type: MissionType;
  completed: boolean;
  createdAt: number;
  scheduledFor: number; // ngày được phép làm
  completedAt?: number | null;
  startPhoto?: string;
  startLocation?: { lat: number; lon: number };
  endPhoto?: string;
  endLocation?: { lat: number; lon: number };
  status?: "pending" | "in-progress" | "completed";
}

type Props = {
  userId?: string | null;
};

export default function MissionManager({ userId }: Props) {
  const [missions, setMissions] = useState<Mission[]>([]);

  useEffect(() => {
    missions.forEach((m) => {
      if (!m.completed || !m.completedAt) return;

      const key = `${m.firebaseKey}_${m.completedAt}`;

      // ❌ đã notify rồi → bỏ qua
      if (notifiedRef.current.has(key)) return;

      // ✅ chỉ notify nhiệm vụ hoàn thành gần đây (ví dụ < 10 giây)
      const justCompleted =
        Date.now() - m.completedAt < 10_000;

      if (justCompleted) {
        notifyMissionCompleted(
          "🎉 Hoàn thành nhiệm vụ",
          `${m.title} đã hoàn thành thành công`
        );

        notifiedRef.current.add(key);
      }
    });
  }, [missions]);


  const downloadImage = async (uri: string) => {
    try {
      // @ts-ignore
      const docDir = FileSystem.documentDirectory as string | null;
      if (!docDir) {
        Alert.alert("❌ Không thể truy cập bộ nhớ thiết bị");
        return;
      }

      const fileName = `${Date.now()}_${uri.split("/").pop() ?? "image.jpg"}`;
      const fileUri = docDir + fileName;

      const { uri: localUri } = await FileSystem.downloadAsync(uri, fileUri);

      const { status } = await MediaLibrary.requestPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("❌ Cần cấp quyền lưu ảnh");
        return;
      }

      const asset = await MediaLibrary.createAssetAsync(localUri);
      const album = await MediaLibrary.getAlbumAsync("MissionPhotos");
      if (!album) {
        await MediaLibrary.createAlbumAsync("MissionPhotos", asset, false);
      } else {
        await MediaLibrary.addAssetsToAlbumAsync([asset], album, false);
      }

      Alert.alert("✅ Tải ảnh thành công", "Ảnh đã lưu vào bộ nhớ thiết bị trong album MissionPhotos");
    } catch (err: any) {
      Alert.alert("❌ Lỗi tải ảnh", err.message || "");
    }
  };

  if (!userId) {
    return (
      <View style={styles.emptyBox}>
        <Text>Chưa có dữ liệu người dùng</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      {missions.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text>Chưa có nhiệm vụ nào hoàn thành</Text>
        </View>
      ) : (
        missions.map((m) => (
          <View key={m.firebaseKey} style={styles.card}>
            <Text style={styles.title}>{m.title}</Text>
            <Text>Loại: {m.type === "ADMIN" ? "Hệ thống" : "Cá nhân"}</Text>
            <Text>Ngày thực hiện: {new Date(m.scheduledFor).toLocaleDateString()}</Text>
            <Text>Trạng thái: {m.completed ? "✅ Hoàn thành" : "⏱ Đang làm"}</Text>
            <Text>Ngày tạo: {new Date(m.createdAt).toLocaleString()}</Text>
            <Text>Ngày hoàn thành: {m.completedAt ? new Date(m.completedAt).toLocaleString() : "-"}</Text>

            {/* Vị trí GPS */}
            {m.startLocation && (
              <Text>
                Vị trí bắt đầu: {m.startLocation.lat}, {m.startLocation.lon}
              </Text>
            )}
            {m.endLocation && (
              <Text>
                Vị trí kết thúc: {m.endLocation.lat}, {m.endLocation.lon}
              </Text>
            )}

            {/* Ảnh đầu */}
            {m.startPhoto && (
              <View style={{ marginTop: 10 }}>
                <Text>Ảnh đầu:</Text>
                <Image source={{ uri: m.startPhoto }} style={styles.photo} />
                <Pressable
                  style={styles.downloadBtn}
                  onPress={() => downloadImage(m.startPhoto!)}
                >
                  <Text style={styles.downloadText}>Tải ảnh về</Text>
                </Pressable>
              </View>
            )}

            {/* Ảnh cuối */}
            {m.endPhoto && (
              <View style={{ marginTop: 10 }}>
                <Text>Ảnh cuối:</Text>
                <Image source={{ uri: m.endPhoto }} style={styles.photo} />
                <Pressable
                  style={styles.downloadBtn}
                  onPress={() => downloadImage(m.endPhoto!)}
                >
                  <Text style={styles.downloadText}>Tải ảnh về</Text>
                </Pressable>
              </View>
            )}
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 12, backgroundColor: "#f5f5f5" },
  emptyBox: { padding: 20, alignItems: "center" },
  card: { backgroundColor: "#fff", borderRadius: 10, padding: 12, marginVertical: 8 },
  title: { fontSize: 16, fontWeight: "700", marginBottom: 4 },
  photo: { width: "100%", height: 200, borderRadius: 8, marginTop: 6 },
  downloadBtn: { backgroundColor: "#007AFF", padding: 8, borderRadius: 8, marginTop: 6, alignItems: "center" },
  downloadText: { color: "#fff", fontWeight: "600" },
});
