import * as Notifications from "expo-notifications";
import { Audio } from "expo-av";

export async function notifyMissionCompleted(title: string, body: string) {
  // 🔔 Notification
  await Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      sound: "default",
    },
    trigger: null,
  });

  // 🔊 Sound
  const { sound } = await Audio.Sound.createAsync(
    require("../assets/sounds/success.mp3")
  );
  await sound.playAsync();
}
