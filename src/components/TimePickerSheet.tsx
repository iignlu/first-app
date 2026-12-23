import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useThemeColors } from '../hooks/useThemeColors';
import { triggerHaptic } from '../utils/haptics';
import { BottomSheet } from './BottomSheet';

const MINUTE_STEP = 5;
const DAY_MINUTES = 24 * 60;

const parse = (time: string) => {
  const [hour, minute] = time.split(':').map(Number);
  return hour * 60 + minute;
};
const pad = (value: number) => String(value).padStart(2, '0');

/** "20:05" -> "8:05 م" */
export const formatTime = (time: string): string => {
  const total = parse(time);
  const hour = Math.floor(total / 60);
  return `${hour % 12 || 12}:${pad(total % 60)} ${hour < 12 ? 'ص' : 'م'}`;
};

interface TimePickerSheetProps {
  visible: boolean;
  value: string; // HH:mm
  onSave: (time: string) => void;
  onClose: () => void;
}

export const TimePickerSheet: React.FC<TimePickerSheetProps> = ({ visible, value, onSave, onClose }) => {
  const theme = useThemeColors();
  const [total, setTotal] = useState(() => parse(value));

  useEffect(() => {
    if (visible) setTotal(parse(value));
  }, [visible, value]);

  const hour = Math.floor(total / 60);
  const minute = total % 60;
  const isMorning = hour < 12;

  const move = (minutes: number) => {
    triggerHaptic('light');
    setTotal((current) => (current + minutes + DAY_MINUTES) % DAY_MINUTES);
  };
  // Minutes wrap within the same hour
  const moveMinute = (step: number) => {
    triggerHaptic('light');
    setTotal((current) => current - (current % 60) + (((current % 60) + step + 60) % 60));
  };

  const column = (label: string, text: string, up: () => void, down: () => void) => (
    <View style={styles.column}>
      <TouchableOpacity style={styles.arrow} onPress={up} accessibilityRole="button" accessibilityLabel={`زيادة ${label}`}>
        <Ionicons name="chevron-up" size={28} color={theme.primary} />
      </TouchableOpacity>
      <Text style={[styles.digits, { color: theme.text, backgroundColor: theme.surface, borderColor: theme.border }]}>
        {text}
      </Text>
      <TouchableOpacity style={styles.arrow} onPress={down} accessibilityRole="button" accessibilityLabel={`إنقاص ${label}`}>
        <Ionicons name="chevron-down" size={28} color={theme.primary} />
      </TouchableOpacity>
      <Text style={[styles.label, { color: theme.subtext }]}>{label}</Text>
    </View>
  );

  const period = (label: string, selected: boolean) => (
    <TouchableOpacity
      style={[styles.period, { borderColor: theme.primary }, selected && { backgroundColor: theme.primary }]}
      onPress={() => !selected && move(12 * 60)}
      accessibilityRole="button"
      accessibilityState={{ selected }}
    >
      <Text style={[styles.periodText, { color: selected ? theme.onPrimary : theme.primary }]}>{label}</Text>
    </TouchableOpacity>
  );

  return (
    <BottomSheet visible={visible} title="وقت التذكير" onClose={onClose}>
      {/* Clock digits read left to right, also in Arabic */}
      <View style={styles.clock}>
        {column('الساعة', String(hour % 12 || 12), () => move(60), () => move(-60))}
        <Text style={[styles.colon, { color: theme.text }]}>:</Text>
        {column('الدقيقة', pad(minute), () => moveMinute(MINUTE_STEP), () => moveMinute(-MINUTE_STEP))}
      </View>
      <View style={styles.periods}>
        {period('صباحًا', isMorning)}
        {period('مساءً', !isMorning)}
      </View>
      <TouchableOpacity
        style={[styles.save, { backgroundColor: theme.primary }]}
        onPress={() => onSave(`${pad(hour)}:${pad(minute)}`)}
        accessibilityRole="button"
      >
        <Text style={[styles.saveText, { color: theme.onPrimary }]}>حفظ الوقت</Text>
      </TouchableOpacity>
    </BottomSheet>
  );
};

const styles = StyleSheet.create({
  clock: {
    direction: 'ltr',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 14,
  },
  column: {
    alignItems: 'center',
  },
  arrow: {
    width: 64,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  digits: {
    width: 92,
    paddingVertical: 14,
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
    fontSize: 38,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  label: {
    fontSize: 14,
    fontFamily: 'Amiri-Regular',
  },
  colon: {
    fontSize: 36,
    fontWeight: 'bold',
    marginBottom: 22,
  },
  periods: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 18,
  },
  period: {
    flex: 1,
    height: 46,
    borderRadius: 23,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  periodText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  save: {
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 14,
  },
  saveText: {
    fontSize: 18,
    fontWeight: 'bold',
  },
});
