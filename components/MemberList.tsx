import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  TextInput,
  Dimensions,
} from "react-native";
import { ref, onValue, update } from "firebase/database";
import { db } from "../firebase/firebaseConfig";
import { AppColors } from "../constants/theme";
import { Ionicons } from "@expo/vector-icons";

interface MemberListProps {
  currentRoom: string | null;
  currentUser: string;
}

const screenWidth = Dimensions.get("window").width;

export default function MemberList({
  currentRoom,
  currentUser,
}: MemberListProps) {
  const [members, setMembers] = useState<string[]>([]);
  const [owner, setOwner] = useState<string>("");
  const [showNewMemberInput, setShowNewMemberInput] = useState(false);
  const [newMember, setNewMember] = useState("");

  useEffect(() => {
    if (!currentRoom) return;

    const roomRef = ref(db, `rooms/${currentRoom}`);
    const unsubscribe = onValue(roomRef, (snap) => {
      const data = snap.val();
      if (data) {
        setOwner(data.owner || "");
        setMembers(Array.isArray(data.members) ? data.members : []);
      }
    });

    return () => unsubscribe();
  }, [currentRoom]);

  const isOwner = currentUser === owner;

  /* ================= ACTIONS ================= */

  const handleAddMember = async () => {
    if (!currentRoom || !isOwner) {
      Alert.alert("Lỗi", "Chỉ chủ phòng mới được thêm thành viên");
      return;
    }

    const trimmed = newMember.trim();
    if (!trimmed) {
      Alert.alert("Lỗi", "Tên thành viên không được để trống");
      return;
    }
    if (members.includes(trimmed)) {
      Alert.alert("Cảnh báo", "Thành viên đã có trong phòng");
      return;
    }

    try {
      await update(ref(db, `rooms/${currentRoom}`), {
        members: [...members, trimmed],
      });
      setNewMember("");
      setShowNewMemberInput(false);
      Alert.alert("Thành công", `Đã thêm ${trimmed}`);
    } catch (e) {
      Alert.alert("Lỗi", "Không thể thêm thành viên");
    }
  };

  const handleRemoveMember = (name: string) => {
    if (!isOwner) return;

    if (name === owner) {
      Alert.alert("Cảnh báo", "Không thể xóa chủ phòng");
      return;
    }

    Alert.alert("Xóa thành viên", `Xóa ${name}?`, [
      { text: "Hủy", style: "cancel" },
      {
        text: "Xóa",
        style: "destructive",
        onPress: async () => {
          try {
            await update(ref(db, `rooms/${currentRoom}`), {
              members: members.filter((m) => m !== name),
            });
          } catch {
            Alert.alert("Lỗi", "Không thể xóa thành viên");
          }
        },
      },
    ]);
  };

  const handleTransferOwner = (name: string) => {
    if (!isOwner) return;

    Alert.alert("Nhượng quyền", `Nhượng quyền cho ${name}?`, [
      { text: "Hủy", style: "cancel" },
      {
        text: "Nhượng quyền",
        onPress: async () => {
          try {
            await update(ref(db, `rooms/${currentRoom}`), { owner: name });
          } catch {
            Alert.alert("Lỗi", "Không thể nhượng quyền");
          }
        },
      },
    ]);
  };

  /* ================= RENDER MEMBER ================= */

  const renderMember = (item: string) => (
    <View key={item} style={styles.memberItem}>
      <View style={styles.memberInfo}>
        <View style={[styles.avatar, item === owner && styles.ownerAvatar]}>
          <Text style={styles.avatarText}>
            {item[0]?.toUpperCase() || "?"}
          </Text>
        </View>

        <View style={{ flexShrink: 1 }}>
          <Text style={styles.memberName}>{item}</Text>
          <Text style={styles.memberRole}>
            {item === owner ? "👑 Chủ phòng" : item === currentUser ? "👤 Bạn" : ""}
          </Text>
        </View>
      </View>

      {isOwner && item !== owner && (
        <View style={styles.actions}>
          <TouchableOpacity
            onPress={() => handleTransferOwner(item)}
            style={styles.actionBtn}
          >
            <Ionicons name="person" size={18} color="#1890ff" />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => handleRemoveMember(item)}
            style={styles.actionBtn}
          >
            <Ionicons name="trash" size={18} color="#ff4d4f" />
          </TouchableOpacity>
        </View>
      )}
    </View>
  );

  /* ================= UI ================= */

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.title}>Thành viên ({members.length})</Text>

          {isOwner && (
            <TouchableOpacity
              onPress={() => setShowNewMemberInput(true)}
              style={styles.addMemberBtn}
            >
              <Ionicons name="add-circle" size={24} color={AppColors.primary} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Add member */}
      {showNewMemberInput && isOwner && (
        <View style={styles.inputContainer}>
          <TextInput
            style={styles.input}
            placeholder="Tên thành viên"
            value={newMember}
            onChangeText={setNewMember}
          />
          <View style={styles.inputActions}>
            <TouchableOpacity style={styles.addBtn} onPress={handleAddMember}>
              <Text style={styles.addBtnText}>Thêm</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.cancelBtn}
              onPress={() => {
                setShowNewMemberInput(false);
                setNewMember("");
              }}
            >
              <Text style={styles.cancelBtnText}>Hủy</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* MEMBERS – NO FLATLIST */}
      {members.length === 0 ? (
        <Text style={styles.emptyText}>Chưa có thành viên</Text>
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingVertical: 10 }}
        >
          {members.map(renderMember)}
        </ScrollView>
      )}
    </View>
  );
}

/* ================= STYLES ================= */

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: AppColors.bgMain, padding: 12 },

  header: {
    marginBottom: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: AppColors.borderColor,
  },
  headerLeft: { flexDirection: "row", alignItems: "center" },
  title: { fontSize: 16, fontWeight: "700", color: AppColors.primaryDark },
  addMemberBtn: { marginLeft: 6 },

  inputContainer: {
    marginBottom: 12,
    padding: 8,
    backgroundColor: AppColors.bgLight,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: AppColors.borderColor,
  },
  input: {
    borderWidth: 1,
    borderColor: AppColors.borderColor,
    borderRadius: 6,
    padding: 8,
    fontSize: 14,
    backgroundColor: AppColors.bgLight,
  },
  inputActions: { flexDirection: "row", marginTop: 7 },
  addBtn: {
    backgroundColor: AppColors.success,
    padding: 6,
    borderRadius: 6,
    flex: 1,
    alignItems: "center",
    marginRight: 4,
  },
  addBtnText: { color: "#fff", fontWeight: "600" },
  cancelBtn: {
    backgroundColor: AppColors.bgPanel,
    padding: 6,
    borderRadius: 6,
    flex: 1,
    alignItems: "center",
    marginLeft: 4,
  },
  cancelBtnText: { fontWeight: "600" },

  memberItem: {
    width: screenWidth * 0.45,
    marginRight: 12,
    backgroundColor: AppColors.bgLight,
    borderRadius: 8,
    padding: 8,
    borderWidth: 1,
    borderColor: AppColors.borderColor,
    justifyContent: "space-between",
  },
  memberInfo: { flexDirection: "row", alignItems: "center" },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: AppColors.primaryLight,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 8,
  },
  ownerAvatar: { backgroundColor: AppColors.primary },
  avatarText: { color: "#fff", fontWeight: "700" },

  memberName: { fontSize: 14, fontWeight: "600" },
  memberRole: { fontSize: 12, opacity: 0.7 },

  actions: {
    flexDirection: "row",
    marginTop: 6,
    justifyContent: "flex-end",
    gap: 6,
  },
  actionBtn: {
    padding: 6,
    borderRadius: 6,
    backgroundColor: AppColors.bgPanel,
  },

  emptyText: {
    textAlign: "center",
    marginTop: 20,
    opacity: 0.6,
  },
});
