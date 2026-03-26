import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  LayoutChangeEvent,
} from "react-native";
import type { Mission } from "./usermission"; // đảm bảo Mission đã có 'completed'

interface CalendarGridProps {
  missions: Mission[];
  selectedDate?: string; // yyyy-mm-dd
  onSelectDate: (dateKey: string) => void;
  horizontalPadding?: number;
}

const WEEK_DAYS = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];

const getDateKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate()
  ).padStart(2, "0")}`;

const getDateFromMission = (m: Mission): string | null => {
  if (!m?.scheduledFor) return null;
  return getDateKey(new Date(m.scheduledFor));
};

export default function CalendarGrid({
  missions,
  selectedDate: initialSelectedDate,
  onSelectDate,
  horizontalPadding = 8,
}: CalendarGridProps) {
  const today = useMemo(() => new Date(), []);
  const todayKey = useMemo(() => getDateKey(today), []);

  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [selectedDate, setSelectedDate] = useState(initialSelectedDate || todayKey);
  const [containerWidth, setContainerWidth] = useState<number | null>(null);
  const boxMargin = 3;

  const missionsByDate = useMemo(() => {
    const map: Record<string, Mission[]> = {};
    missions.forEach((m) => {
      const key = getDateFromMission(m);
      if (!key) return;
      if (!map[key]) map[key] = [];
      map[key].push(m);
    });
    return map;
  }, [missions]);

  const daySize = useMemo(() => {
    if (!containerWidth) return 0;
    const available = containerWidth - horizontalPadding * 2;
    const totalMargins = boxMargin * 2 * 7;
    return Math.floor((available - totalMargins) / 7);
  }, [containerWidth, horizontalPadding]);

  const onLayout = useCallback((e: LayoutChangeEvent) => {
    setContainerWidth(e.nativeEvent.layout.width);
  }, []);

  const daysArray = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    return [...Array(firstDay).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];
  }, [viewMonth, viewYear]);

  useEffect(() => {
    onSelectDate(selectedDate);
  }, []);

  const changeMonth = (delta: number) => {
    setViewMonth((prev) => {
      const next = prev + delta;
      if (next < 0) {
        setViewYear((y) => y - 1);
        return 11;
      }
      if (next > 11) {
        setViewYear((y) => y + 1);
        return 0;
      }
      return next;
    });
  };

  const handleSelectDate = (dateKey: string) => {
    setSelectedDate(dateKey);
    onSelectDate(dateKey);
  };

  if (!containerWidth || daySize <= 0) return <View onLayout={onLayout} />;

  return (
    <View onLayout={onLayout} style={{ paddingHorizontal: horizontalPadding }}>
      <View style={styles.headerRow}>
        <TouchableOpacity onPress={() => changeMonth(-1)}>
          <Text style={styles.nav}>{"<"}</Text>
        </TouchableOpacity>
        <Text style={styles.header}>Tháng {viewMonth + 1} / {viewYear}</Text>
        <TouchableOpacity onPress={() => changeMonth(1)}>
          <Text style={styles.nav}>{">"}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.weekRow}>
        {WEEK_DAYS.map((d) => (
          <View key={d} style={{ width: daySize, marginHorizontal: boxMargin, alignItems: "center" }}>
            <Text style={styles.weekText}>{d}</Text>
          </View>
        ))}
      </View>

      <View style={styles.grid}>
        {daysArray.map((day, idx) => {
          if (!day)
            return <View key={`empty-${idx}`} style={{ width: daySize, height: daySize, marginHorizontal: boxMargin }} />;

          const dateKey = getDateKey(new Date(viewYear, viewMonth, day));
          const list = missionsByDate[dateKey] || [];
          const hasPending = list.some((m) => !m.completed); // dùng completed
          const isToday = dateKey === todayKey;
          const isSelected = dateKey === selectedDate;

          return (
            <TouchableOpacity
              key={dateKey}
              onPress={() => handleSelectDate(dateKey)}
              style={[
                styles.dayBox,
                { width: daySize, height: daySize, marginHorizontal: boxMargin },
                isToday && styles.today,
                isSelected && styles.selected,
              ]}
            >
              <Text style={[styles.dayText, isToday && styles.todayText]}>{day}</Text>
              {hasPending && <View style={styles.dot} />}
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 6 },
  nav: { fontSize: 20, fontWeight: "700" },
  header: { fontSize: 18, fontWeight: "700" },
  weekRow: { flexDirection: "row", marginBottom: 6 },
  weekText: { textAlign: "center", fontWeight: "700" },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  dayBox: { justifyContent: "center", alignItems: "center", borderRadius: 8 },
  dayText: { fontWeight: "700" },
  today: { borderWidth: 2, borderColor: "#2563eb" },
  todayText: { fontWeight: "900" },
  selected: { backgroundColor: "#fbbf24" },
  dot: { position: "absolute", bottom: 5, right: 5, width: 7, height: 7, borderRadius: 4, backgroundColor: "red" },
});
