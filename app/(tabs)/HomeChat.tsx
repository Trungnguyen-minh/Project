// HomeChat.tsx
import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  Animated,
  Pressable,
  Modal,
} from 'react-native';
import { Button } from 'react-native-paper';
import { Ionicons } from '@expo/vector-icons';
import { AppColors } from '../../constants/theme';

import ConversationContent from '../../components/ConversationContent';
import MemberList from '../../components/MemberList';
import RoomList from '../../components/RoomList';
import MemeManager from '../../components/MemeManager';

import { ref, onValue } from 'firebase/database';
import { db } from '../../firebase/firebaseConfig';
import { useUser } from '../../context/UserContext';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const SIDEBAR_WIDTH = SCREEN_WIDTH * 0.9;

const HomeChat: React.FC = () => {
  const { currentUser } = useUser();
  const username = currentUser?.username || null;

  const [currentRoom, setCurrentRoom] = useState<string>('');
  const [roomMembers, setRoomMembers] = useState<Record<string, string[]>>({});
  const [showRooms, setShowRooms] = useState(false);
  const [showMembers, setShowMembers] = useState(false);
  const [showMemeManager, setShowMemeManager] = useState(false);

  const slideRoom = useRef(new Animated.Value(-SIDEBAR_WIDTH)).current;
  const slideMembers = useRef(new Animated.Value(SCREEN_WIDTH)).current;

  /* ================= ROOM MEMBERS ================= */
  useEffect(() => {
    if (!currentRoom || !username) return;

    const roomRef = ref(db, `rooms/${currentRoom}`);
    const unsubscribe = onValue(roomRef, (snap) => {
      const data = snap.val();
      setRoomMembers((prev) => ({
        ...prev,
        [currentRoom]: data?.members || [],
      }));
    });

    return () => unsubscribe();
  }, [currentRoom, username]);

  /* ================= ANIMATIONS ================= */
  useEffect(() => {
    Animated.timing(slideRoom, {
      toValue: showRooms ? 0 : -SIDEBAR_WIDTH,
      duration: 250,
      useNativeDriver: true,
    }).start();
  }, [showRooms]);

  useEffect(() => {
    Animated.timing(slideMembers, {
      toValue: showMembers ? SCREEN_WIDTH - SIDEBAR_WIDTH : SCREEN_WIDTH,
      duration: 250,
      useNativeDriver: true,
    }).start();
  }, [showMembers]);

  if (!username) {
    return (
      <View style={[styles.container, styles.center]}>
        <Text style={styles.loginWarning}>
          Vui lòng đăng nhập từ Cài đặt để xem phòng và chat
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: AppColors.bgMain }]}>
      {/* ================= HEADER ================= */}
      <View style={[styles.header, { backgroundColor: AppColors.primaryLight }]}>
        <View style={styles.row}>
          <TouchableOpacity onPress={() => setShowRooms(true)}>
            <Ionicons name="menu" size={28} color={AppColors.primaryDark} />
          </TouchableOpacity>
          <Text style={[styles.title, { color: AppColors.primaryDark }]}>
            MeMeChat
          </Text>
        </View>

        <View style={styles.row}>
          {currentRoom && (
            <Button
              mode="contained"
              onPress={() => setShowMembers(true)}
              style={{ backgroundColor: AppColors.primary, marginRight: 8 }}
            >
              Thành viên
            </Button>
          )}
          <Button
            mode="contained"
            onPress={() => setShowMemeManager(true)}
            style={{ backgroundColor: AppColors.primary }}
          >
            Meme
          </Button>
        </View>
      </View>

      {/* ================= CHAT ================= */}
      <View style={styles.body}>
        <ConversationContent
          username={username}
          roomId={currentRoom}
          roomMembers={roomMembers[currentRoom] || []}
          openMemeManager={() => setShowMemeManager(true)}
        />
      </View>

      {/* ================= OVERLAY ================= */}
      {(showRooms || showMembers) && (
        <Pressable
          style={styles.overlay}
          onPress={() => {
            setShowRooms(false);
            setShowMembers(false);
          }}
        />
      )}

      {/* ================= ROOMS SIDEBAR ================= */}
      <Animated.View
        style={[
          styles.sidebar,
          {
            left: 0,
            width: SIDEBAR_WIDTH,
            transform: [{ translateX: slideRoom }],
            backgroundColor: AppColors.bgPanel,
          },
        ]}
      >
        <Text style={styles.modalTitle}>Danh sách phòng</Text>

        <RoomList
          currentRoom={currentRoom}
          setCurrentRoom={(room: string | null) => {
            if (room) setCurrentRoom(room);
            setShowRooms(false);
          }}
          username={username}
        />

        <Button onPress={() => setShowRooms(false)} style={{ marginTop: 12 }}>
          Đóng
        </Button>
      </Animated.View>

      {/* ================= MEMBERS SIDEBAR ================= */}
      <Animated.View
        style={[
          styles.sidebar,
          {
            right: 0,
            width: SIDEBAR_WIDTH,
            transform: [{ translateX: slideMembers }],
            backgroundColor: AppColors.bgPanel,
          },
        ]}
      >
        <Text style={styles.modalTitle}>Thành viên phòng</Text>

        <MemberList currentRoom={currentRoom} currentUser={username} />

        <Button onPress={() => setShowMembers(false)} style={{ marginTop: 12 }}>
          Đóng
        </Button>
      </Animated.View>

      {/* ================= MEME MANAGER MODAL ================= */}
      <Modal
        visible={showMemeManager}
        animationType="slide"
        onRequestClose={() => setShowMemeManager(false)}
      >
        <View style={{ flex: 1, backgroundColor: AppColors.bgMain }}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalHeaderTitle}>Quản lý Meme</Text>
            <TouchableOpacity onPress={() => setShowMemeManager(false)}>
              <Ionicons name="close" size={28} color={AppColors.primaryDark} />
            </TouchableOpacity>
          </View>

          {/* 🔥 FIX QUAN TRỌNG: CHỈ MOUNT KHI MODAL ĐÃ OPEN */}
          <View style={{ flex: 1, padding: 12 }}>
            {showMemeManager && <MemeManager />}
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default HomeChat;

/* ================= STYLES ================= */

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { justifyContent: 'center', alignItems: 'center' },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    paddingVertical: 8,
    alignItems: 'center',
  },
  row: { flexDirection: 'row', alignItems: 'center' },
  title: { fontSize: 18, fontWeight: 'bold' },

  body: { flex: 1 },

  sidebar: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    zIndex: 100,
    padding: 8,
  },

  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 8,
  },

  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: AppColors.primaryLight,
    borderBottomWidth: 1,
    borderBottomColor: AppColors.borderColor,
  },

  modalHeaderTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: AppColors.primaryDark,
  },

  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: AppColors.overlay,
    zIndex: 90,
  },

  loginWarning: {
    fontSize: 18,
    color: 'red',
    textAlign: 'center',
    paddingHorizontal: 20,
  },
});
