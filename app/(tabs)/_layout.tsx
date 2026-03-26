import { Tabs } from "expo-router";
import React from "react";
import { HapticTab } from "@/components/haptic-tab";
import IconSymbol from "@/components/ui/icon-symbol";
import { Colors } from "@/constants/theme";
import { Ionicons } from "@expo/vector-icons";
import { useColorScheme } from "react-native";
import { useUser } from "@/context/UserContext";

export default function TabLayout() {
  const colorScheme = useColorScheme();
  const { currentUser } = useUser();

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: Colors[colorScheme ?? "light"].tint,
        headerShown: false,
        tabBarButton: HapticTab,
        tabBarStyle: {
          backgroundColor: "#0f172a",
          borderTopWidth: 0,
          elevation: 8,
          shadowColor: "#00ffff33",
          height: 70,
          paddingBottom: 4,
        },
        tabBarActiveBackgroundColor: "#1e293b",
        tabBarInactiveTintColor: "#94a3b8",
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
          tabBarIcon: ({ color }) => <IconSymbol size={26} name="house.fill" color={color} />,
        }}
      />

      <Tabs.Screen
        name="missionmaneger"
        options={{
          title: "Lịch sử",
          tabBarIcon: ({ color }) => <IconSymbol size={26} name="clock.fill" color={color} />,
        }}
      />

      <Tabs.Screen
        name="Setting"
        options={{
          title: "Settings",
          tabBarIcon: ({ color }) => <Ionicons name="settings-outline" size={26} color={color} />,
        }}
      />

      <Tabs.Screen
        name="HomeChat"
        options={{
          title: "Chat",
          tabBarIcon: ({ color }) => <Ionicons name="chatbubble-outline" size={26} color={color} />,
        }}
      />

      {/* Tab Admin luôn tồn tại, nhưng ẩn nếu không phải admin */}
      <Tabs.Screen
        name="adminmission"
        options={{
          title: "Admin",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="shield-checkmark-outline" size={size} color={color} />
          ),
          tabBarButton: (props) =>
            currentUser?.role === "admin" ? <HapticTab {...props} /> : null,
        }}
      />
    </Tabs>
  );
}

