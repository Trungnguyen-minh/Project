import React, { useEffect, useState, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  ScrollView,
  Image,
  TouchableOpacity,
  StyleSheet,
  Keyboard,
  Platform,
} from "react-native";
import { ref, onValue, push, set } from "firebase/database";
import { db } from "../firebase/firebaseConfig";
import { Ionicons } from "@expo/vector-icons";

import MemeList from "../components/MemeList";

interface ConversationItem {
  key: string;
  roomId: string;
  from: string;
  content?: string | null;
  imageUrl?: string | null;
  createdAt?: number;
}

interface ConversationContentProps {
  username: string;
  roomId: string | null;
  roomMembers: string[];
  openMemeManager: () => void;
}

const formatTime = (ts?: number | null) => {
  if (!ts) return "";
  const date = new Date(ts);
  return `${date.getHours().toString().padStart(2, "0")}:${date
    .getMinutes()
    .toString()
    .padStart(2, "0")}`;
};

const ConversationContent: React.FC<ConversationContentProps> = ({
  username,
  roomId,
  roomMembers,
  openMemeManager,
}) => {
  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [messageText, setMessageText] = useState("");
  const [search, setSearch] = useState("");
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  const scrollRef = useRef<ScrollView>(null);

  /* ================= LISTEN CONVERSATION ================= */
  useEffect(() => {
    if (!roomId) {
      setConversations([]);
      return;
    }

    const convRef = ref(db, "conversations");
    const unsub = onValue(convRef, (snap) => {
      const arr: ConversationItem[] = [];
      if (snap.exists()) {
        snap.forEach((item) => {
          const val = item.val();
          if (val.roomId === roomId) {
            arr.push({ key: item.key!, ...val });
          }
        });
        arr.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
      }
      setConversations(arr);
    });

    return () => unsub();
  }, [roomId]);

  /* ================= AUTO SCROLL ================= */
  useEffect(() => {
    setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    }, 50);
  }, [conversations]);

  /* ================= KEYBOARD HANDLER ================= */
  useEffect(() => {
    const showSub = Keyboard.addListener("keyboardDidShow", (e) => {
      setKeyboardHeight(e.endCoordinates.height);
      setTimeout(() => {
        scrollRef.current?.scrollToEnd({ animated: true });
      }, 50);
    });

    const hideSub = Keyboard.addListener("keyboardDidHide", () => {
      setKeyboardHeight(0);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  /* ================= SEND MESSAGE ================= */
  const sendMessage = async () => {
    if (!messageText.trim() || !roomId) return;

    const msgRef = push(ref(db, "conversations"));
    await set(msgRef, {
      roomId,
      from: username,
      content: messageText.trim(),
      imageUrl: null,
      createdAt: Date.now(),
    });

    setMessageText("");
    setSearch("");
  };

  const sendImage = async (base64: string | null) => {
    if (!base64 || !roomId) return;

    const msgRef = push(ref(db, "conversations"));
    await set(msgRef, {
      roomId,
      from: username,
      content: null,
      imageUrl: base64,
      createdAt: Date.now(),
    });
  };

  /* ================= EMPTY STATES ================= */
  if (!roomId)
    return (
      <View style={styles.centered}>
        <Text style={{ color: "#888" }}>
          Hãy chọn một phòng để bắt đầu chat!
        </Text>
      </View>
    );

  if (!roomMembers.includes(username))
    return (
      <View style={styles.centered}>
        <Text style={{ color: "#888" }}>
          Bạn chưa phải thành viên phòng này!
        </Text>
      </View>
    );

  /* ================= UI ================= */
  return (
    <View style={styles.container}>
      {/* Messages */}
      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={{ paddingBottom: 12 }}
        keyboardShouldPersistTaps="handled"
      >
        {conversations.length > 0 ? (
          conversations.map((item) => {
            const isMe = item.from === username;
            return (
              <View
                key={item.key}
                style={[
                  styles.messageRow,
                  isMe ? styles.messageRowMe : styles.messageRowOther,
                ]}
              >
                <View
                  style={[
                    styles.bubble,
                    isMe ? styles.bubbleMe : styles.bubbleOther,
                  ]}
                >
                  <Text style={styles.sender}>
                    {isMe ? "Bạn" : item.from}{" "}
                    <Text style={styles.time}>
                      {formatTime(item.createdAt)}
                    </Text>
                  </Text>

                  {item.imageUrl && (
                    <Image
                      source={{ uri: item.imageUrl }}
                      style={styles.image}
                    />
                  )}

                  {item.content && (
                    <Text style={styles.content}>{item.content}</Text>
                  )}
                </View>
              </View>
            );
          })
        ) : (
          <Text style={styles.emptyText}>
            Chưa có cuộc trò chuyện nào.
          </Text>
        )}
      </ScrollView>

      {/* Meme picker */}
      <MemeList
        search={search}
        onSelectMeme={(m: any) => sendImage(m.image)}
      />

      {/* Input bar */}
      <View
        style={[
          styles.inputBarContainer,
          { marginBottom: keyboardHeight },
        ]}
      >
        <View style={styles.inputBar}>
          <TouchableOpacity onPress={openMemeManager}>
            <Ionicons name="happy-outline" size={28} color="#555" />
          </TouchableOpacity>

          <TextInput
            placeholder="Nhập tin nhắn..."
            value={messageText}
            onChangeText={(text) => {
              setMessageText(text);
              setSearch(text);
            }}
            style={styles.textInput}
            onSubmitEditing={sendMessage}
            blurOnSubmit={false}
            returnKeyType="send"
          />

          <TouchableOpacity onPress={sendMessage}>
            <Ionicons name="send" size={28} color="#1890ff" />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

export default ConversationContent;

/* ================= STYLES ================= */

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { flex: 1, padding: 8 },

  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },

  emptyText: {
    color: "#888",
    textAlign: "center",
    marginTop: 20,
  },

  messageRow: {
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "flex-end",
  },
  messageRowMe: { justifyContent: "flex-end" },
  messageRowOther: { justifyContent: "flex-start" },

  bubble: {
    borderRadius: 12,
    padding: 8,
    maxWidth: "80%",
  },
  bubbleMe: { backgroundColor: "#e6f7ff" },
  bubbleOther: { backgroundColor: "#fff" },

  sender: {
    fontSize: 12,
    color: "#888",
    marginBottom: 4,
  },
  time: {
    fontSize: 10,
    color: "#bbb",
  },

  content: {
    fontSize: 14,
  },

  image: {
    width: 200,
    height: 200,
    borderRadius: 8,
    marginBottom: 4,
    resizeMode: "cover",
  },

  inputBarContainer: {
    backgroundColor: "#fff",
    borderTopWidth: 1,
    borderColor: "#eee",
  },

  inputBar: {
    flexDirection: "row",
    alignItems: "center",
    padding: 6,
    gap: 8,
  },

  textInput: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: Platform.OS === "ios" ? 8 : 6,
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 20,
    fontSize: 14,
    backgroundColor: "#fff",
  },
});
