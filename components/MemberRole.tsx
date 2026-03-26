// MemberRole.ts
import { ref, get, update } from "firebase/database";
import { db } from "../firebase/firebaseConfig";

// -------------------------------
// 📌 Kiểu dữ liệu (interface)
// -------------------------------
export interface RoomRoles {
  owner: string;
  members: string[];
}

// -------------------------------
// ✅ Lấy dữ liệu vai trò
// -------------------------------
export const getRoomRoles = async (roomId: string): Promise<RoomRoles> => {
  const roomRef = ref(db, `rooms/${roomId}`);
  const snap = await get(roomRef);

  if (!snap.exists()) {
    return { owner: "", members: [] };
  }

  const data = snap.val();

  return {
    owner: data.owner ?? "",
    members: Array.isArray(data.members) ? data.members : []
  };
};

// -------------------------------
// ✅ Kiểm tra quyền chủ phòng
// -------------------------------
export const isRoomOwner = (user: string, owner: string): boolean => {
  return user === owner;
};

// -------------------------------
// ✅ Thêm thành viên
// -------------------------------
export const addMember = async (
  roomId: string,
  members: string[],
  newMember: string
): Promise<string[]> => {
  const updated = [...members, newMember];
  await update(ref(db, `rooms/${roomId}`), { members: updated });
  return updated;
};

// -------------------------------
// ✅ Xóa thành viên
// -------------------------------
export const removeMember = async (
  roomId: string,
  members: string[],
  memberName: string
): Promise<string[]> => {
  const updated = members.filter((m) => m !== memberName);
  await update(ref(db, `rooms/${roomId}`), { members: updated });
  return updated;
};

// -------------------------------
// ✅ Nhượng quyền chủ phòng
// -------------------------------
export const transferOwner = async (
  roomId: string,
  newOwner: string
): Promise<string> => {
  await update(ref(db, `rooms/${roomId}`), { owner: newOwner });
  return newOwner;
};
