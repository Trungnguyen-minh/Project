import React, { useEffect, useRef, useState } from "react";
import {
  View,
  StyleSheet,
  Modal,
  Alert,
  ActivityIndicator,
  Animated,
  Easing,
  Image,
  FlatList,
  Text,
  TouchableOpacity,
  Platform,
  StatusBar,
} from "react-native";
import { ref, onValue, set, update } from "firebase/database";
import { db } from "../../firebase/firebaseConfig";
import { AppColors } from "../../constants/theme";
import { useUser } from "@/context/UserContext";
import CalendarGrid from "@/components/CalendarGrid";
import UserMission, { Mission } from "@/components/usermission";
import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";

interface AdminMission {
  id: string;
  name: string;
  gpsEndSample: { latitude: number; longitude: number };
  sampleImages: string[];
  timeLimit: number;
  isActive: boolean;
  activatedAt: number | null;
  scheduledFor: string | null;
}

export default function HomeScreen() {
  const { currentUser } = useUser();
  const userId = currentUser?.uid ?? null;

  const [missions, setMissions] = useState<Mission[]>([]);
  const [missionsOfDay, setMissionsOfDay] = useState<Mission[]>([]);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split("T")[0]);
  const [selectedMission, setSelectedMission] = useState<Mission | null>(null);
  const [showMissionDetail, setShowMissionDetail] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const [adminMissions, setAdminMissions] = useState<AdminMission[]>([]);
  const [timer, setTimer] = useState(Date.now());

  const floatAnim = useRef(new Animated.Value(0)).current;

  /** Float Avatar */
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, { toValue: -10, duration: 2000, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(floatAnim, { toValue: 0, duration: 2000, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ])
    ).start();
  }, []);

  /** Load Admin Missions */
  useEffect(() => {
    const adminRef = ref(db, "adminMissions");
    return onValue(adminRef, (snap) => {
      const data = snap.val() || {};
      const list: AdminMission[] = Object.keys(data).map((k) => ({
        id: k,
        name: data[k].name || "",
        gpsEndSample: data[k].gpsEndSample,
        sampleImages: data[k].sampleImages || [],
        timeLimit: data[k].timeLimit || 900,
        isActive: data[k].isActive || false,
        activatedAt: data[k].activatedAt || null,
        scheduledFor: data[k].scheduledFor || null,
      }));
      list.sort((a, b) => (b.activatedAt || 0) - (a.activatedAt || 0));
      setAdminMissions(list);

      const adminAsMission: Mission[] = list.map((m) => ({
        firebaseKey: m.id,
        title: m.name,
        scheduledFor: m.scheduledFor ? new Date(m.scheduledFor).getTime() : Date.now(),
        createdAt: m.activatedAt || Date.now(),
        type: "admin",
        completed: !m.isActive,
      }));
      setMissions(prev => [...prev.filter(m => m.type !== "admin"), ...adminAsMission]);
    });
  }, []);

  /** Load User Missions */
  useEffect(() => {
    if (!userId) return;
    const userRef = ref(db, `userMissions/${userId}`);
    return onValue(userRef, (snap) => {
      const data = snap.val() || {};
      const list: Mission[] = Object.keys(data).map((k) => ({
        firebaseKey: k,
        title: data[k].title || "",
        scheduledFor: data[k].scheduledFor || Date.now(),
        createdAt: data[k].createdAt || Date.now(),
        type: "user",
        completed: data[k].completed || false,
      }));
      setMissions(prev => [...prev.filter(m => m.type !== "user"), ...list]);
    });
  }, [userId]);

  /** Filter Missions theo ngày */
  useEffect(() => {
    const missionsForDate = missions.filter((m) => {
      const missionDate = new Date(m.scheduledFor).toISOString().split("T")[0];
      return missionDate === selectedDate;
    });
    setMissionsOfDay(missionsForDate);
  }, [missions, selectedDate]);

  /** Countdown */
  useEffect(() => {
    const interval = setInterval(() => setTimer(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

  /** Modal open/close */
  const openMissionDetail = (mission: Mission | null, creating?: boolean) => {
    if (!userId) {
      Alert.alert("⚠️ Vui lòng đăng nhập để xem hoặc tạo nhiệm vụ");
      return;
    }
    if (creating) setIsCreating(true);
    else if (mission) setSelectedMission(mission);
    setShowMissionDetail(true);
  };
  const closeMissionDetail = () => {
    setShowMissionDetail(false);
    setSelectedMission(null);
    setIsCreating(false);
  };

  /** Request permissions */
  const requestPermissions = async (): Promise<boolean> => {
    const { status: camStatus } = await ImagePicker.requestCameraPermissionsAsync();
    const { status: locStatus } = await Location.requestForegroundPermissionsAsync();
    if (camStatus !== "granted" || locStatus !== "granted") {
      Alert.alert("⚠️ Yêu cầu quyền camera và vị trí");
      return false;
    }
    return true;
  };

  const takePhotoAndLocation = async (): Promise<{ uri: string; location: { latitude: number; longitude: number } } | null> => {
    try {
      const result = await ImagePicker.launchCameraAsync({ quality: 0.7 });
      if (result.canceled || !result.assets?.length) return null;
      const uri = result.assets[0].uri;
      const loc = await Location.getCurrentPositionAsync({});
      return { uri, location: { latitude: loc.coords.latitude, longitude: loc.coords.longitude } };
    } catch (err: any) {
      Alert.alert("❌ Lỗi khi chụp ảnh hoặc lấy vị trí", err.message || "");
      return null;
    }
  };

  /** Complete User Mission */
  const handleCompleteMission = async () => {
    if (!selectedMission || !userId) return;
    if (!(await requestPermissions())) return;

    const end = await takePhotoAndLocation();
    if (!end) return;

    const missionRef = ref(db, `userMissions/${userId}/${selectedMission.firebaseKey}`);
    await update(missionRef, {
      completed: true,
      completedAt: Date.now(),
      endPhoto: end.uri,
      endLocation: end.location,
    });

    Alert.alert("✅ Nhiệm vụ cá nhân hoàn thành");
    closeMissionDetail();
  };

  /** START ADMIN MISSION */
  const handleStartAdminMission = async (admin: AdminMission) => {
    if (!userId) return;
    if (!(await requestPermissions())) return;

    await update(ref(db, `adminMissions/${admin.id}`), { isActive: true, activatedAt: Date.now() });

    const end = await takePhotoAndLocation();
    if (!end) return;

    const distance = Math.sqrt(
      Math.pow(end.location.latitude - admin.gpsEndSample.latitude, 2) +
      Math.pow(end.location.longitude - admin.gpsEndSample.longitude, 2)
    );
    const success = distance < 0.001;

    await update(ref(db, `adminMissions/${admin.id}/results/${userId}`), {
      completedAt: Date.now(),
      endPhoto: end.uri,
      endLocation: end.location,
      success,
    });

    Alert.alert(success ? "✅ Hoàn thành nhiệm vụ admin" : "❌ Thất bại (chưa tới vị trí GPS mẫu)");
  };

  /** Render Mission Item */
  const renderMissionItem = ({ item }: { item: Mission }) => {
    if (item.type === "admin") {
      const admin = adminMissions.find(a => a.id === item.firebaseKey);
      if (!admin) return null;

      let remaining = 0;
      if (admin.isActive && admin.activatedAt) {
        remaining = Math.max(0, admin.timeLimit * 1000 - (Date.now() - admin.activatedAt));
      }
      const minutes = Math.floor(remaining / 1000 / 60);
      const seconds = Math.floor((remaining / 1000) % 60);

      return (
        <View style={styles.item}>
          <Text style={styles.title}>{admin.name}</Text>
          <Text style={styles.sub}>Loại: Hệ thống</Text>
          {admin.isActive && admin.activatedAt ? (
            <Text style={styles.sub}>
              Thời gian còn lại: {minutes.toString().padStart(2,"0")}:{seconds.toString().padStart(2,"0")}
            </Text>
          ) : (
            <Text style={styles.sub}>Chưa mở</Text>
          )}
          <Text style={styles.sub}>
            GPS mẫu: {admin.gpsEndSample.latitude.toFixed(5)}, {admin.gpsEndSample.longitude.toFixed(5)}
          </Text>
          <FlatList horizontal data={admin.sampleImages} keyExtractor={(_, i) => i.toString()}
            renderItem={({ item }) => <Image source={{ uri: item }} style={styles.imgMini} />}
          />
          {!admin.isActive && (
            <TouchableOpacity style={styles.startBtn} onPress={() => handleStartAdminMission(admin)}>
              <Text style={{ color: "#fff", fontWeight: "700" }}>Bắt đầu</Text>
            </TouchableOpacity>
          )}
        </View>
      );
    }

    return (
      <TouchableOpacity style={styles.item} onPress={() => openMissionDetail(item)}>
        <Text style={styles.title}>{item.title}</Text>
        <Text style={styles.sub}>
          Loại: Cá nhân • {item.scheduledFor ? new Date(item.scheduledFor).toLocaleTimeString() : "-"}
        </Text>
        <Text style={styles.sub}>
          Trạng thái: {item.completed ? "✅ Hoàn thành" : "⏱ Đang làm"}
        </Text>
      </TouchableOpacity>
    );
  };

  /** Nếu chưa đăng nhập */
  if (!currentUser) {
    return (
      <View style={[styles.container, { justifyContent: "center", alignItems: "center" }]}>
        <Text style={{ fontSize: 18, fontWeight: "700", color: "#333" }}>Vui lòng đăng nhập để xem nhiệm vụ</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Animated.View style={{ transform: [{ translateY: floatAnim }] }}>
        <Image source={require("../../assets/character/chibi.jpg")} style={styles.avatar} />
      </Animated.View>

      <CalendarGrid missions={missions} onSelectDate={setSelectedDate} />

      <View style={styles.missionBox}>
        <TouchableOpacity style={styles.createBtn} onPress={() => openMissionDetail(null, true)}>
          <Text style={styles.createBtnText}>+ Tạo nhiệm vụ mới</Text>
        </TouchableOpacity>

        {missionsOfDay.length === 0 ? (
          <Text style={styles.noMissionText}>Không có nhiệm vụ</Text>
        ) : (
          <FlatList data={missionsOfDay} keyExtractor={(item) => item.firebaseKey || Math.random().toString()} renderItem={renderMissionItem} />
        )}
      </View>

      <Modal visible={showMissionDetail} transparent animationType="fade">
        <View style={styles.modalBg}>
          {isCreating ? (
            <View style={styles.createMissionBox}>
              <UserMission
                scheduledForDate={selectedDate}
                onSave={async (mission) => {
                  if (!userId) return;
                  setIsLoading(true);
                  try {
                    const missionKey = `mission_${Date.now()}_${Math.random().toString(36).substr(2,9)}`;
                    mission.firebaseKey = missionKey;
                    mission.type = "user";
                    mission.createdAt = Date.now();
                    mission.scheduledFor = new Date(selectedDate).getTime();
                    await set(ref(db, `userMissions/${userId}/${missionKey}`), mission);
                    Alert.alert("✅ Nhiệm vụ đã được tạo");
                    closeMissionDetail();
                  } catch (err: any) {
                    Alert.alert("❌ Lỗi khi tạo nhiệm vụ", err.message || "");
                  } finally {
                    setIsLoading(false);
                  }
                }}
                onClose={closeMissionDetail}
              />
            </View>
          ) : selectedMission ? (
            <View style={styles.detailBox}>
              <Text style={styles.detailTitle}>{selectedMission.title}</Text>
              <Text>Loại: {selectedMission.type === "admin" ? "Hệ thống" : "Cá nhân"}</Text>
              <Text>Trạng thái: {selectedMission.completed ? "✅ Hoàn thành" : "⏱ Đang làm"}</Text>
              <Text>Tạo lúc: {new Date(selectedMission.createdAt!).toLocaleString()}</Text>

              {!selectedMission.completed && selectedMission.type === "user" && (
                <TouchableOpacity style={[styles.detailClose, { backgroundColor: AppColors.success }]} onPress={handleCompleteMission}>
                  <Text style={styles.detailCloseText}>Hoàn thành nhiệm vụ (chụp ảnh cuối)</Text>
                </TouchableOpacity>
              )}

              <TouchableOpacity style={styles.detailClose} onPress={closeMissionDetail}>
                <Text style={styles.detailCloseText}>Đóng</Text>
              </TouchableOpacity>
            </View>
          ) : null}

          {isLoading && (
            <View style={styles.loadingOverlay}>
              <ActivityIndicator size="large" color="#fff" />
              <Text style={{ color: "#fff", marginTop: 10 }}>Đang xử lý...</Text>
            </View>
          )}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: AppColors.bgMain, padding: 12, paddingTop: Platform.OS === "android" ? StatusBar.currentHeight : 0 },
  avatar: { width: 50, height: 50, borderRadius: 25, marginBottom: 12 },
  missionBox: { flex: 1, marginTop: 12, backgroundColor: AppColors.bgPanel, borderRadius: 10, padding: 10 },
  createBtn: { backgroundColor: "#4caf50", padding: 12, borderRadius: 8, marginBottom: 10, alignItems: "center" },
  createBtnText: { color: "#fff", fontWeight: "700" },
  noMissionText: { textAlign: "center", marginTop: 20, color: "#666" },
  item: { backgroundColor: "#fff", padding: 12, borderRadius: 10, marginBottom: 10 },
  title: { fontWeight: "700", fontSize: 16 },
  sub: { color: "#666", marginTop: 4 },
  modalBg: { flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "center", alignItems: "center", padding: 12 },
  createMissionBox: { width: "95%", height: "85%", backgroundColor: "#fff", borderRadius: 16, padding: 20, shadowColor: "#000", shadowOffset: { width: 0, height: 5 }, shadowOpacity: 0.3, shadowRadius: 10, elevation: 10 },
  detailBox: { backgroundColor: "#fff", borderRadius: 12, padding: 20, width: "85%", maxHeight: "80%" },
  detailTitle: { fontSize: 20, fontWeight: "700", marginBottom: 12 },
  detailClose: { backgroundColor: AppColors.primary, padding: 12, borderRadius: 8, marginTop: 16, alignItems: "center" },
  detailCloseText: { color: "#fff", fontWeight: "700" },
  loadingOverlay: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "center", alignItems: "center" },
  imgMini: { width: 70, height: 70, marginRight: 6, borderRadius: 6 },
  startBtn: { backgroundColor: "#f57c00", padding: 10, borderRadius: 8, marginTop: 10, alignItems: "center" },
});
