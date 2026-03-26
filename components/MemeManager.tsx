import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Alert,
  Image,
  ScrollView,
} from "react-native";
import { ref, onValue, set, remove, update } from "firebase/database";
import { db } from "../firebase/firebaseConfig";
import { AppColors } from "../constants/theme";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";

export interface MemeItem {
  id: string;
  name: string;
  image?: string | null;
}

const MemeManager: React.FC = () => {
  const [memes, setMemes] = useState<MemeItem[]>([]);
  const [newMemeName, setNewMemeName] = useState<string>("");
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState<string>("");

  /* ================= LOAD MEMES ================= */
  useEffect(() => {
    const memeRef = ref(db, "memes");
    const unsubscribe = onValue(memeRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        const list: MemeItem[] = Object.keys(data).map((key) => ({
          id: key,
          name: data[key].name,
          image: data[key].image ?? null,
        }));
        setMemes(list.reverse());
      } else {
        setMemes([]);
      }
    });
    return () => unsubscribe();
  }, []);

  /* ================= PICK IMAGE (FIX FULL LIBRARY) ================= */
  const handlePickImage = async () => {
    try {
      // 🔥 BẮT BUỘC: xin quyền trước
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          "Thiếu quyền",
          "Vui lòng cho phép truy cập toàn bộ ảnh trong Cài đặt"
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: false, // ⚠️ tắt để tránh giới hạn album
        quality: 0.8,
        base64: true,
        selectionLimit: 1, // Android ổn định hơn
      });

      if (!result.canceled && result.assets?.[0]?.base64) {
        setImageBase64(
          `data:image/jpeg;base64,${result.assets[0].base64}`
        );
      }
    } catch (error) {
      Alert.alert("Lỗi", "Không thể mở thư viện ảnh");
      console.error(error);
    }
  };

  /* ================= ADD MEME ================= */
  const handleAddMeme = async () => {
    if (!newMemeName.trim()) {
      Alert.alert("Lỗi", "Nhập tên meme");
      return;
    }

    try {
      const id = Date.now().toString();
      await set(ref(db, `memes/${id}`), {
        name: newMemeName.trim(),
        image: imageBase64 || null,
      });

      setNewMemeName("");
      setImageBase64(null);
      Alert.alert("Thành công", "Đã thêm meme");
    } catch (error) {
      Alert.alert("Lỗi", "Không thể thêm meme");
      console.error(error);
    }
  };

  /* ================= DELETE MEME ================= */
  const handleDeleteMeme = (id: string) => {
    Alert.alert("Xóa meme", "Bạn có chắc muốn xóa?", [
      { text: "Hủy", style: "cancel" },
      {
        text: "Xóa",
        style: "destructive",
        onPress: async () => {
          try {
            await remove(ref(db, `memes/${id}`));
          } catch (error) {
            Alert.alert("Lỗi", "Không thể xóa meme");
          }
        },
      },
    ]);
  };

  /* ================= EDIT MEME ================= */
  const handleEditMeme = (id: string, name: string) => {
    setEditingId(id);
    setEditingName(name);
  };

  const handleSaveMeme = async (id: string) => {
    if (!editingName.trim()) {
      Alert.alert("Lỗi", "Tên meme không được để trống");
      return;
    }

    try {
      await update(ref(db, `memes/${id}`), {
        name: editingName.trim(),
      });
      setEditingId(null);
      setEditingName("");
    } catch (error) {
      Alert.alert("Lỗi", "Không thể cập nhật meme");
    }
  };

  /* ================= UI ================= */
  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* ADD MEME */}
        <View style={styles.addSection}>
          <Text style={styles.sectionTitle}>Thêm Meme Mới</Text>

          <TextInput
            style={styles.input}
            placeholder="Tên meme mới"
            value={newMemeName}
            onChangeText={setNewMemeName}
            placeholderTextColor={AppColors.textPrimary}
          />

          <TouchableOpacity style={styles.btnPick} onPress={handlePickImage}>
            <Ionicons name="image" size={18} color="#fff" />
            <Text style={styles.btnPickText}>Chọn ảnh (toàn bộ thư viện)</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.btnAdd} onPress={handleAddMeme}>
            <Ionicons name="add" size={18} color="#fff" />
            <Text style={styles.btnAddText}>Thêm Meme</Text>
          </TouchableOpacity>
        </View>

        {/* PREVIEW */}
        {imageBase64 && (
          <View style={styles.preview}>
            <Image source={{ uri: imageBase64 }} style={styles.previewImage} />
            <TouchableOpacity onPress={() => setImageBase64(null)}>
              <Ionicons name="close-circle" size={24} color="#ff4d4f" />
            </TouchableOpacity>
          </View>
        )}

        {/* LIST */}
        <Text style={styles.listTitle}>Danh sách Meme ({memes.length})</Text>

        {memes.map((item) => (
          <View key={item.id} style={styles.memeItem}>
            {item.image ? (
              <Image source={{ uri: item.image }} style={styles.memeImage} />
            ) : (
              <View style={[styles.memeImage, styles.imagePlaceholder]}>
                <Ionicons name="image-outline" size={26} color="#ccc" />
              </View>
            )}

            <View style={styles.memeContent}>
              {editingId === item.id ? (
                <View style={styles.editContainer}>
                  <TextInput
                    style={styles.editInput}
                    value={editingName}
                    onChangeText={setEditingName}
                  />
                  <TouchableOpacity onPress={() => handleSaveMeme(item.id)}>
                    <Ionicons
                      name="checkmark-circle"
                      size={22}
                      color="#4CAF50"
                    />
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={styles.nameRow}>
                  <Text style={styles.memeName}>{item.name}</Text>
                  <View style={styles.actions}>
                    <TouchableOpacity
                      onPress={() => handleEditMeme(item.id, item.name)}
                    >
                      <Ionicons name="pencil" size={18} color="#1890ff" />
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => handleDeleteMeme(item.id)}
                    >
                      <Ionicons name="trash" size={18} color="#ff4d4f" />
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
};

export default MemeManager;

/* ================= STYLES ================= */

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: AppColors.bgMain },
  scrollContent: { padding: 12, paddingBottom: 20 },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 12,
    color: AppColors.primaryDark,
  },
  listTitle: {
    fontSize: 16,
    fontWeight: "700",
    marginVertical: 12,
    color: AppColors.primaryDark,
  },
  addSection: {
    backgroundColor: AppColors.bgLight,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: AppColors.borderColor,
  },
  input: {
    borderWidth: 1,
    borderColor: AppColors.borderColor,
    borderRadius: 6,
    padding: 10,
    marginBottom: 8,
    backgroundColor: AppColors.bgPanel,
    color: AppColors.primaryDark,
  },
  btnPick: {
    backgroundColor: AppColors.primary,
    padding: 10,
    borderRadius: 6,
    flexDirection: "row",
    justifyContent: "center",
    marginBottom: 8,
  },
  btnPickText: { color: "#fff", marginLeft: 6 },
  btnAdd: {
    backgroundColor: AppColors.success,
    padding: 10,
    borderRadius: 6,
    flexDirection: "row",
    justifyContent: "center",
  },
  btnAddText: { color: "#fff", marginLeft: 6 },
  preview: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginVertical: 12,
    padding: 12,
    backgroundColor: AppColors.bgLight,
    borderRadius: 8,
  },
  previewImage: { width: 70, height: 70, borderRadius: 6 },
  memeItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: AppColors.bgLight,
    padding: 10,
    borderRadius: 8,
    marginBottom: 8,
  },
  memeImage: { width: 50, height: 50, borderRadius: 6, marginRight: 10 },
  imagePlaceholder: {
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: AppColors.bgPanel,
  },
  memeContent: { flex: 1 },
  nameRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  memeName: { fontWeight: "600", color: AppColors.primaryDark, flex: 1 },
  actions: { flexDirection: "row", gap: 10 },
  editContainer: { flexDirection: "row", alignItems: "center", gap: 8 },
  editInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: AppColors.primary,
    borderRadius: 4,
    padding: 6,
  },
});
