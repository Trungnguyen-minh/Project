// RoomList.tsx
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  Alert,
} from 'react-native';
import { ref, onValue, push, get, update, remove, DataSnapshot } from 'firebase/database';
import { db } from '../firebase/firebaseConfig';

// ================= TYPES =================
interface RoomData {
  name: string;
  code: string;
  owner: string;
  members?: string[] | null;
}

export interface Room extends RoomData {
  key: string;
}

interface RoomListProps {
  currentRoom: string | null;
  setCurrentRoom: (roomId: string | null) => void;
  username?: string | null; // có thể null nếu chưa login
}

// ================= COMPONENT =================
const RoomList: React.FC<RoomListProps> = ({ currentRoom, setCurrentRoom, username }) => {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [roomName, setRoomName] = useState('');
  const [searchCode, setSearchCode] = useState('');

  // Load rooms chỉ cho user đã login
  useEffect(() => {
    if (!username) {
      setRooms([]);
      return;
    }

    const roomsRef = ref(db, 'rooms');
    const unsubscribe = onValue(roomsRef, (snap: DataSnapshot) => {
      const list: Room[] = [];

      snap.forEach((childSnap) => {
        const val: RoomData = childSnap.val() as RoomData;
        const members: string[] = Array.isArray(val.members) ? val.members : [];
        if (members.includes(username)) {
          list.push({
            key: childSnap.key || '',
            name: val.name,
            code: val.code,
            owner: val.owner,
            members,
          });
        }
      });

      setRooms(list);
    });

    return () => unsubscribe();
  }, [username]);

  // Tạo mã phòng
  const generateCode = () => Math.random().toString(36).substring(2, 8).toUpperCase();

  // Tạo phòng
  const handleCreateRoom = async () => {
    if (!username) return Alert.alert('Lỗi', 'Bạn phải đăng nhập mới tạo phòng');
    if (!roomName.trim()) return Alert.alert('Lỗi', 'Tên phòng không được để trống');

    const code = generateCode();
    const roomData: RoomData = {
      name: roomName.trim(),
      code,
      owner: username,
      members: [username],
    };

    try {
      await push(ref(db, 'rooms'), roomData);
      setRoomName('');
      Alert.alert('Thành công', `Tạo phòng thành công! Mã phòng: ${code}`);
    } catch (err) {
      console.error(err);
      Alert.alert('Lỗi', 'Không thể tạo phòng');
    }
  };

  // Tìm phòng
  const handleSearchRoom = async () => {
    if (!username) return Alert.alert('Lỗi', 'Bạn phải đăng nhập mới vào phòng');
    if (!searchCode.trim()) return Alert.alert('Lỗi', 'Nhập mã phòng để tìm');

    const roomsRef = ref(db, 'rooms');
    const snap = await get(roomsRef);

    let found: Room | null = null;

    snap.forEach((childSnap) => {
      const val: RoomData = childSnap.val() as RoomData;
      const members: string[] = Array.isArray(val.members) ? val.members : [];
      if (val.code === searchCode.trim().toUpperCase()) {
        found = {
          key: childSnap.key || '',
          name: val.name,
          code: val.code,
          owner: val.owner,
          members,
        };
      }
    });

    if (!found) return Alert.alert('Lỗi', 'Không tìm thấy phòng');

    const roomFound = found as Room;

    // Thêm user vào members nếu chưa có
    if (!Array.isArray(roomFound.members)) roomFound.members = [];
    if (!roomFound.members.includes(username)) {
      const updated = [...roomFound.members, username];
      await update(ref(db, `rooms/${roomFound.key}`), { members: updated });
      roomFound.members = updated;
    }

    setCurrentRoom(roomFound.key);
    Alert.alert('Thành công', `Bạn đã vào phòng: ${roomFound.name}`);
  };

  // Xóa phòng
  const handleDeleteRoom = async (room: Room) => {
    if (!username) return Alert.alert('Lỗi', 'Bạn phải đăng nhập mới xóa phòng');
    if (room.owner !== username) return Alert.alert('Lỗi', 'Chỉ chủ phòng mới xóa được phòng');

    Alert.alert('Xác nhận', `Xóa phòng "${room.name}"?`, [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Xóa',
        style: 'destructive',
        onPress: async () => {
          try {
            await remove(ref(db, `rooms/${room.key}`));
            if (currentRoom === room.key) setCurrentRoom(null);
          } catch (err) {
            console.error(err);
            Alert.alert('Lỗi', 'Xóa phòng thất bại');
          }
        },
      },
    ]);
  };

  return (
    <View style={{ flex: 1, padding: 12 }}>
      {!username && (
        <Text style={{ color: 'red', textAlign: 'center', marginBottom: 10 }}>
          Vui lòng đăng nhập để xem và tạo phòng
        </Text>
      )}

      {/* Input tìm phòng */}
      <View style={{ flexDirection: 'row', marginBottom: 8 }}>
        <TextInput
          style={styles.input}
          placeholder="Nhập mã phòng"
          value={searchCode}
          onChangeText={setSearchCode}
          editable={!!username}
        />
        <TouchableOpacity
          style={styles.button}
          onPress={handleSearchRoom}
          disabled={!username}
        >
          <Text style={styles.buttonText}>Tìm</Text>
        </TouchableOpacity>
      </View>

      {/* Input tạo phòng */}
      <View style={{ flexDirection: 'row', marginBottom: 8 }}>
        <TextInput
          style={styles.input}
          placeholder="Tên phòng mới"
          value={roomName}
          onChangeText={setRoomName}
          editable={!!username}
        />
        <TouchableOpacity
          style={styles.button}
          onPress={handleCreateRoom}
          disabled={!username}
        >
          <Text style={styles.buttonText}>Tạo</Text>
        </TouchableOpacity>
      </View>

      {/* Danh sách phòng */}
      <FlatList
        data={rooms}
        keyExtractor={(item) => item.key}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={{
              padding: 10,
              borderRadius: 6,
              flexDirection: 'row',
              alignItems: 'center',
              marginBottom: 6,
              backgroundColor: currentRoom === item.key ? '#e6f7ff' : '#fff',
              borderWidth: 1,
              borderColor: '#eee',
            }}
            onPress={() => setCurrentRoom(item.key)}
            disabled={!username}
          >
            <Text style={{ flex: 1, fontWeight: 'bold' }}>
              {item.name}{' '}
              <Text style={{ fontWeight: 'normal', color: '#888' }}>#{item.code}</Text>
            </Text>

            {item.owner === username && (
              <TouchableOpacity onPress={() => handleDeleteRoom(item)}>
                <Text style={{ color: 'red', fontWeight: 'bold' }}>X</Text>
              </TouchableOpacity>
            )}
          </TouchableOpacity>
        )}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 6,
    paddingHorizontal: 8,
    height: 36,
    backgroundColor: '#fff',
  },
  button: {
    marginLeft: 8,
    backgroundColor: '#1890ff',
    paddingHorizontal: 12,
    justifyContent: 'center',
    borderRadius: 6,
  },
  buttonText: {
    color: '#fff',
    fontWeight: '600',
  },
});

export default RoomList;
