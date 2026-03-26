import React, { useEffect, useState, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  ScrollView,
  Image,
  StyleSheet,
  Platform,
  SafeAreaView,
  StatusBar,
  Alert,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import { ref, push, update, remove, get } from "firebase/database";
import { db } from "../../firebase/firebaseConfig";
import { AppColors } from "../../constants/theme";
import { useUser } from "@/context/UserContext";

/* ===== MAP ===== */
let MapView: any, Marker: any;
if (Platform.OS !== "web") {
  const maps = require("react-native-maps");
  MapView = maps.default;
  Marker = maps.Marker;
}

/* ===== DATE ===== */
const getTodayKey = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
    2,
    "0"
  )}-${String(d.getDate()).padStart(2, "0")}`;
};

export default function AdminMission() {
  const { currentUser } = useUser();
  const isAdmin = currentUser?.role === "admin";

  const [missions, setMissions] = useState<any[]>([]);
  const [selectedMission, setSelectedMission] = useState<any | null>(null);

  /* ===== CREATE ===== */
  const [missionName, setMissionName] = useState("");
  const [timeLimitMinutes, setTimeLimitMinutes] = useState("15");
  const [gpsEndSample, setGpsEndSample] = useState<any>(null);
  const [sampleImages, setSampleImages] = useState<string[]>([]);

  /* ===== EDIT ===== */
  const [editName, setEditName] = useState("");
  const [editTime, setEditTime] = useState("");
  const [editGps, setEditGps] = useState<any>(null);
  const [editImages, setEditImages] = useState<string[]>([]);

  /* ===== SEARCH ===== */
  const [searchText, setSearchText] = useState("");
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const mapRef = useRef<any>(null);

  /* ===== LOAD MISSIONS ===== */
  const loadMissions = async () => {
    const snap = await get(ref(db, "adminMissions"));
    if (!snap.exists()) return setMissions([]);
    const list: any[] = [];
    snap.forEach((c) => {
  list.push({ id: c.key, ...c.val() });
});

    list.sort((a, b) => (b.activatedAt || 0) - (a.activatedAt || 0));
    setMissions(list);
  };

  useEffect(() => {
    if (isAdmin) loadMissions();
  }, [isAdmin]);

  /* ===== IMAGE ===== */
  const pickImage = async (setter: any, images: string[]) => {
    if (images.length >= 5) return Alert.alert("Tối đa 5 ảnh");

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.7,
    });

    if (!result.canceled && result.assets[0]?.uri) {
      setter((prev: string[]) => [...prev, result.assets[0].uri]);
    }
  };

  const removeImage = (setter: any, index: number) => {
    setter((prev: string[]) => prev.filter((_: any, i: number) => i !== index));
  };

  /* ===== SEARCH LOCATION ===== */
  const searchLocation = async (text: string) => {
    setSearchText(text);
    if (!text.trim()) {
      setSuggestions([]);
      return;
    }
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
        text
      )}&limit=5&countrycodes=vn`;
      const res = await fetch(url, { headers: { "User-Agent": "AdminMissionApp/1.0" } });
      const data = await res.json();
      setSuggestions(Array.isArray(data) ? data : []);
    } catch {
      setSuggestions([]);
    }
  };

  const selectSuggestion = (item: any) => {
    const lat = parseFloat(item.lat);
    const lng = parseFloat(item.lon);

    mapRef.current?.animateToRegion({
      latitude: lat,
      longitude: lng,
      latitudeDelta: 0.01,
      longitudeDelta: 0.01,
    });

    setGpsEndSample({ latitude: lat, longitude: lng });
    setSearchText(item.display_name);
    setSuggestions([]);
  };

  /* ===== CREATE MISSION ===== */
  const saveMission = async () => {
    if (!missionName || !gpsEndSample || sampleImages.length !== 5)
      return Alert.alert("Thiếu dữ liệu hoặc chưa đủ 5 ảnh");

    await push(ref(db, "adminMissions"), {
      name: missionName,
      gpsEndSample,
      sampleImages,
      radius: 40,
      timeLimit: Number(timeLimitMinutes) * 60,
      isActive: false,
      scheduledFor: null,
      activatedAt: null,
      createdAt: Date.now(),
    });

    setMissionName("");
    setTimeLimitMinutes("15");
    setGpsEndSample(null);
    setSampleImages([]);
    setSearchText("");
    setSuggestions([]);
    loadMissions();
  };

  /* ===== EDIT / TOGGLE / DELETE ===== */
  const saveEditMission = async () => {
    if (!selectedMission?.id) return;
    if (!editName || !editGps || editImages.length !== 5)
      return Alert.alert("Thiếu dữ liệu");

    await update(ref(db, `adminMissions/${selectedMission.id}`), {
      name: editName,
      timeLimit: Number(editTime) * 60,
      gpsEndSample: editGps,
      sampleImages: editImages,
    });

    setSelectedMission(null);
    loadMissions();
  };

  const toggleMissionStatus = async () => {
    if (!selectedMission?.id) return;
    const open = !selectedMission.isActive;
    await update(ref(db, `adminMissions/${selectedMission.id}`), {
      isActive: open,
      activatedAt: open ? Date.now() : null,
      scheduledFor: open ? getTodayKey() : null,
    });
    setSelectedMission(null);
    loadMissions();
  };

  const deleteMission = async (id?: string) => {
    if (!id) return;
    Alert.alert("Xác nhận", "Xóa nhiệm vụ này?", [
      { text: "Hủy", style: "cancel" },
      {
        text: "Xóa",
        style: "destructive",
        onPress: async () => {
          await remove(ref(db, `adminMissions/${id}`));
          setSelectedMission(null);
          loadMissions();
        },
      },
    ]);
  };

  if (!currentUser || !isAdmin) return (
    <View style={styles.center}>
      <Text>Không có quyền</Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView style={styles.container}>
        {/* ===== CREATE ===== */}
        <View style={styles.box}>
          <TextInput
            style={styles.input}
            placeholder="Tên nhiệm vụ"
            value={missionName}
            onChangeText={setMissionName}
          />
          <TextInput
            style={styles.input}
            placeholder="Thời gian (phút)"
            keyboardType="numeric"
            value={timeLimitMinutes}
            onChangeText={setTimeLimitMinutes}
          />

          {/* ===== SEARCH LOCATION ===== */}
          <TextInput
            style={styles.input}
            placeholder="Tìm địa điểm..."
            value={searchText}
            onChangeText={searchLocation}
          />
          {suggestions.length > 0 && (
            <View style={styles.suggestionBox}>
              <FlatList
                data={suggestions}
                keyExtractor={(_, i) => i.toString()}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={styles.suggestionItem}
                    onPress={() => selectSuggestion(item)}
                  >
                    <Text>{item.display_name}</Text>
                  </TouchableOpacity>
                )}
              />
            </View>
          )}

          {Platform.OS !== "web" && (
            <MapView
              ref={mapRef}
              style={styles.map}
              initialRegion={{
                latitude: 10.762622,
                longitude: 106.660172,
                latitudeDelta: 0.01,
                longitudeDelta: 0.01,
              }}
              onPress={(e: any) => setGpsEndSample(e.nativeEvent.coordinate)}
            >
              {gpsEndSample && <Marker coordinate={gpsEndSample} />}
            </MapView>
          )}

          <TouchableOpacity style={styles.btn} onPress={() => pickImage(setSampleImages, sampleImages)}>
            <Text>Ảnh mẫu ({sampleImages.length}/5)</Text>
          </TouchableOpacity>

          <FlatList
            horizontal
            data={sampleImages}
            keyExtractor={(_, i) => i.toString()}
            renderItem={({ item, index }) => (
              <View>
                <Image source={{ uri: item }} style={styles.imgMini} />
                <TouchableOpacity
                  style={styles.removeImgBtn}
                  onPress={() => removeImage(setSampleImages, index)}
                >
                  <Text style={{ color: "#fff" }}>X</Text>
                </TouchableOpacity>
              </View>
            )}
          />

          <TouchableOpacity style={styles.saveBtn} onPress={saveMission}>
            <Text style={{ color: "#fff" }}>LƯU</Text>
          </TouchableOpacity>
        </View>

        {/* ===== LIST MISSIONS ===== */}
        {missions.map((m) => (
          <TouchableOpacity
            key={m.id}
            style={styles.listItem}
            onPress={() => {
              setSelectedMission(m);
              setEditName(m.name);
              setEditTime(String(m.timeLimit / 60));
              setEditGps(m.gpsEndSample);
              setEditImages(m.sampleImages || []);
            }}
          >
            <Text style={styles.listTitle}>{m.name}</Text>
            <Text style={styles.listSub}>
              {m.isActive ? "ĐANG MỞ" : "TẮT"} • {m.scheduledFor || getTodayKey()}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* ===== MODAL EDIT ===== */}
      {selectedMission?.id && (
        <View style={styles.overlay}>
          <View style={styles.modalBox}>
            <ScrollView>
              <TextInput style={styles.input} value={editName} onChangeText={setEditName} />
              <TextInput style={styles.input} keyboardType="numeric" value={editTime} onChangeText={setEditTime} />

              {Platform.OS !== "web" && editGps && (
                <MapView
                  style={styles.map}
                  initialRegion={{
                    latitude: editGps.latitude,
                    longitude: editGps.longitude,
                    latitudeDelta: 0.01,
                    longitudeDelta: 0.01,
                  }}
                  onPress={(e: any) => setEditGps(e.nativeEvent.coordinate)}
                >
                  <Marker coordinate={editGps} />
                </MapView>
              )}

              <TouchableOpacity style={styles.btn} onPress={() => pickImage(setEditImages, editImages)}>
                <Text>Ảnh ({editImages.length}/5)</Text>
              </TouchableOpacity>

              <FlatList
                horizontal
                data={editImages}
                keyExtractor={(_, i) => i.toString()}
                renderItem={({ item, index }) => (
                  <View>
                    <Image source={{ uri: item }} style={styles.imgMini} />
                    <TouchableOpacity
                      style={styles.removeImgBtn}
                      onPress={() => removeImage(setEditImages, index)}
                    >
                      <Text style={{ color: "#fff" }}>X</Text>
                    </TouchableOpacity>
                  </View>
                )}
              />

              <TouchableOpacity style={styles.saveBtn} onPress={saveEditMission}>
                <Text style={{ color: "#fff" }}>LƯU THAY ĐỔI</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.saveBtn, { backgroundColor: selectedMission.isActive ? "#f44336" : "#4caf50" }]}
                onPress={toggleMissionStatus}
              >
                <Text style={{ color: "#fff" }}>
                  {selectedMission.isActive ? "TẮT NHIỆM VỤ" : "MỞ NHIỆM VỤ"}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.deleteBtn} onPress={() => deleteMission(selectedMission.id)}>
                <Text style={{ color: "#fff" }}>XÓA</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.closeBtn} onPress={() => setSelectedMission(null)}>
                <Text style={styles.closeText}>ĐÓNG</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

/* ===== STYLES ===== */
const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: AppColors.bgMain, paddingTop: Platform.OS === "android" ? StatusBar.currentHeight : 0 },
  container: { padding: 12 },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  box: { backgroundColor: "#fff", padding: 12, borderRadius: 10, marginBottom: 12 },
  input: { borderWidth: 1, borderColor: "#ccc", padding: 10, borderRadius: 8, marginBottom: 6 },
  suggestionBox: { maxHeight: 150, backgroundColor: "#fff", borderRadius: 8, marginBottom: 6 },
  suggestionItem: { padding: 8, borderBottomWidth: 1, borderColor: "#eee" },
  map: { height: 200, marginVertical: 8 },
  btn: { backgroundColor: "#eee", padding: 12, borderRadius: 8, alignItems: "center", marginTop: 8 },
  saveBtn: { backgroundColor: AppColors.success, padding: 14, borderRadius: 8, alignItems: "center", marginTop: 8 },
  deleteBtn: { backgroundColor: "#f44336", padding: 14, borderRadius: 8, alignItems: "center", marginTop: 8 },
  closeBtn: { backgroundColor: "#f5f5f5", padding: 12, borderRadius: 10, alignItems: "center", marginTop: 10 },
  closeText: { fontWeight: "600" },
  imgMini: { width: 70, height: 70, marginRight: 6, borderRadius: 6 },
  removeImgBtn: { position: "absolute", top: -4, right: -4, backgroundColor: "#f00", width: 18, height: 18, borderRadius: 9, alignItems: "center", justifyContent: "center" },
  listItem: { backgroundColor: "#fff", padding: 12, borderRadius: 10, marginTop: 8 },
  listTitle: { fontWeight: "700", fontSize: 16 },
  listSub: { color: "#666" },
  overlay: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(0,0,0,0.45)", justifyContent: "center", alignItems: "center" },
  modalBox: { backgroundColor: "#fff", width: "94%", borderRadius: 16, padding: 16, maxHeight: "90%" },
});
