import React, { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Alert,
  Platform,
  Vibration,
  FlatList,
  ScrollView,
} from "react-native";
import MapView, { Marker } from "react-native-maps";

/* ===== MISSION TYPE ===== */
export interface Mission {
  id?: string;
  firebaseKey?: string;
  title: string;
  scheduledFor: number;
  location?: { latitude: number; longitude: number };
  note?: string;
  time?: string;
  type: "user" | "admin";
  completed?: boolean;
  createdAt?: number;
}

type UserMissionProps = {
  onSave: (mission: Mission) => void;
  onClose?: () => void;
  scheduledForDate?: string;
};

export default function UserMission({ onSave, onClose, scheduledForDate }: UserMissionProps) {
  const initialDate = scheduledForDate ? new Date(scheduledForDate) : new Date();
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");
  const [scheduledDate, setScheduledDate] = useState<Date>(initialDate);
  const [time, setTime] = useState("12:00");

  /* ===== MAP ===== */
  const [location, setLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [searchText, setSearchText] = useState("");
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const mapRef = useRef<any>(null);

  useEffect(() => {
    if (scheduledForDate) setScheduledDate(new Date(scheduledForDate));
  }, [scheduledForDate]);

  const handlePickTime = (t: string) => setTime(t);
  const handleMapPress = (e: any) => setLocation(e.nativeEvent.coordinate);

  const searchLocation = async (text: string) => {
    setSearchText(text);
    if (!text.trim()) return setSuggestions([]);
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
        text
      )}&limit=5&countrycodes=vn`;
      const res = await fetch(url, { headers: { "User-Agent": "UserMissionApp/1.0" } });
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
    setLocation({ latitude: lat, longitude: lng });
    setSearchText(item.display_name);
    setSuggestions([]);
  };

  const handleSave = () => {
    if (!title.trim()) {
      Alert.alert("⚠️ Vui lòng nhập tiêu đề");
      return;
    }

    const [hour, minute] = time.split(":").map(Number);
    const missionDate = new Date(scheduledDate);
    missionDate.setHours(hour, minute, 0, 0);

    const mission: Mission = {
      title,
      scheduledFor: missionDate.getTime(),
      location: location || undefined,
      note: note.trim() || undefined,
      time,
      type: "user",
      completed: false,
      createdAt: Date.now(),
    };

    Vibration.vibrate(500);
    Alert.alert("✅ Nhiệm vụ đã được tạo", `Ngày: ${missionDate.toLocaleString()}`);
    onSave(mission);

    setTitle("");
    setNote("");
    setTime("12:00");
    setLocation(null);
    setScheduledDate(initialDate);
  };

  return (
    <View style={styles.modalContainer}>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        {onClose && (
          <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
            <Text style={styles.closeText}>ĐÓNG</Text>
          </TouchableOpacity>
        )}

        <Text style={styles.label}>Tiêu đề nhiệm vụ</Text>
        <TextInput style={styles.input} placeholder="Nhập tiêu đề" value={title} onChangeText={setTitle} />

        <Text style={styles.label}>Ghi chú (tùy chọn)</Text>
        <TextInput style={styles.input} placeholder="Nhập ghi chú" value={note} onChangeText={setNote} />

        <Text style={styles.label}>Ngày làm</Text>
        <TextInput style={styles.input} value={scheduledDate.toDateString()} editable={false} />

        <Text style={styles.label}>Giờ làm</Text>
        <TextInput style={styles.input} placeholder="HH:mm" value={time} onChangeText={handlePickTime} />

        <Text style={styles.label}>Tìm vị trí</Text>
        <TextInput style={styles.input} placeholder="Nhập địa điểm..." value={searchText} onChangeText={searchLocation} />

        {suggestions.length > 0 && (
          <View style={styles.suggestionBox}>
            <FlatList
              data={suggestions}
              keyExtractor={(_, i) => i.toString()}
              renderItem={({ item }) => (
                <TouchableOpacity style={styles.suggestionItem} onPress={() => selectSuggestion(item)}>
                  <Text>{item.display_name}</Text>
                </TouchableOpacity>
              )}
              scrollEnabled={false}
            />
          </View>
        )}

        <MapView
          ref={mapRef}
          style={styles.map}
          initialRegion={{ latitude: 21.0285, longitude: 105.8542, latitudeDelta: 0.01, longitudeDelta: 0.01 }}
          onPress={handleMapPress}
        >
          {location && <Marker coordinate={location} />}
        </MapView>

        <TouchableOpacity style={[styles.saveBtn, { marginTop: 10 }]} onPress={handleSave}>
          <Text style={{ color: "#fff", fontWeight: "700" }}>Lưu nhiệm vụ</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  modalContainer: { flex: 1, backgroundColor: "#fff", borderRadius: 16, margin: 16, shadowColor: "#000", shadowOffset: { width: 0, height: 5 }, shadowOpacity: 0.3, shadowRadius: 10, elevation: 10 },
  label: { fontWeight: "700", marginTop: 10 },
  input: { borderWidth: 1, borderColor: "#ccc", borderRadius: 8, padding: 10, marginTop: 5 },
  map: { height: 200, marginVertical: 8, borderRadius: 8 },
  suggestionBox: { maxHeight: 150, backgroundColor: "#fff", borderRadius: 8, marginBottom: 6 },
  suggestionItem: { padding: 8, borderBottomWidth: 1, borderColor: "#eee" },
  saveBtn: { backgroundColor: "#28a745", padding: 14, borderRadius: 8, alignItems: "center" },
  closeBtn: { alignSelf: "flex-end", padding: 6, backgroundColor: "#f5f5f5", borderRadius: 10 },
  closeText: { fontWeight: "700", color: "#333" },
});
