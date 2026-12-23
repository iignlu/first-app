import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { ADHKAR_DATA, Zikr } from '../data/adhkar';
import { useThemeColors } from '../hooks/useThemeColors';
import { useToday } from '../hooks/useToday';
import { countsForDay, useAdhkarStore } from '../storage/useAdhkarStore';
import { triggerHaptic } from '../utils/haptics';

type Category = Zikr['category'];

const TABS: { key: Category; label: string; icon: 'sunny' | 'moon' }[] = [
  { key: 'morning', label: 'الصباح', icon: 'sunny' },
  { key: 'evening', label: 'المساء', icon: 'moon' },
];

const isMorningNow = () => {
  const hour = new Date().getHours();
  return hour >= 3 && hour < 15;
};

export const AdhkarScreen = () => {
  const theme = useThemeColors();
  const today = useToday();
  const [category, setCategory] = useState<Category>(() => (isMorningNow() ? 'morning' : 'evening'));

  const counts = useAdhkarStore((state) => countsForDay(state, today));
  const increment = useAdhkarStore((state) => state.increment);
  const reset = useAdhkarStore((state) => state.reset);

  const adhkar = ADHKAR_DATA.filter((zikr) => zikr.category === category);
  const doneCount = adhkar.filter((zikr) => (counts[zikr.id] ?? 0) >= zikr.count).length;
  const allDone = doneCount === adhkar.length;

  const handleCount = (zikr: Zikr) => {
    const current = counts[zikr.id] ?? 0;
    if (current >= zikr.count) return;
    triggerHaptic(current + 1 === zikr.count ? 'success' : 'light');
    increment(zikr);
  };

  const handleReset = (ids: string[]) => {
    triggerHaptic('medium');
    reset(ids);
  };

  return (
    <SafeAreaView edges={['top']} style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.text }]}>الأذكار اليومية</Text>

        <View style={[styles.tabs, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          {TABS.map(({ key, label, icon }) => {
            const selected = key === category;
            const color = selected ? theme.onPrimary : theme.subtext;
            return (
              <TouchableOpacity
                key={key}
                style={[styles.tab, selected && { backgroundColor: theme.primary }]}
                onPress={() => {
                  triggerHaptic('light');
                  setCategory(key);
                }}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
              >
                <Ionicons name={icon} size={18} color={color} />
                <Text style={[styles.tabText, { color }]}>{label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.summary}>
          <Text style={[styles.summaryText, { color: allDone ? theme.primary : theme.subtext }]}>
            {allDone ? 'أتممت أذكار هذا الوقت، تقبّل الله 🌿' : `أتممت ${doneCount} من ${adhkar.length}`}
          </Text>
          <TouchableOpacity
            style={styles.resetAll}
            onPress={() => handleReset(adhkar.map((zikr) => zikr.id))}
            accessibilityRole="button"
          >
            <Text style={[styles.resetAllText, { color: theme.primary }]}>إعادة الكل</Text>
          </TouchableOpacity>
        </View>
        <View style={[styles.track, { backgroundColor: theme.border }]}>
          <View
            style={[styles.fill, { width: `${(doneCount / adhkar.length) * 100}%`, backgroundColor: theme.secondary }]}
          />
        </View>
      </View>

      <ScrollView key={category} contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
        {adhkar.map((zikr) => {
          const current = Math.min(counts[zikr.id] ?? 0, zikr.count);
          const done = current === zikr.count;
          return (
            <View
              key={zikr.id}
              style={[styles.card, { backgroundColor: theme.surface, borderColor: done ? theme.primary : theme.border }]}
            >
              <Text style={[styles.text, { color: theme.text }]}>{zikr.text}</Text>
              <View style={styles.cardFooter}>
                <TouchableOpacity
                  style={[
                    styles.counter,
                    { borderColor: theme.primary, backgroundColor: done ? theme.primary + '20' : theme.primary },
                  ]}
                  onPress={() => handleCount(zikr)}
                  disabled={done}
                  activeOpacity={0.75}
                  accessibilityRole="button"
                  accessibilityLabel={`عداد الذكر، ${current} من ${zikr.count}`}
                >
                  <Ionicons
                    name={done ? 'checkmark-circle' : 'finger-print'}
                    size={22}
                    color={done ? theme.primary : theme.onPrimary}
                  />
                  <Text style={[styles.counterText, { color: done ? theme.primary : theme.onPrimary }]}>
                    {done ? 'اكتمل' : `${current} من ${zikr.count}`}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.reset, { borderColor: theme.border, opacity: current > 0 ? 1 : 0.35 }]}
                  onPress={() => handleReset([zikr.id])}
                  disabled={current === 0}
                  accessibilityRole="button"
                  accessibilityLabel="إعادة العداد"
                >
                  <Ionicons name="refresh" size={22} color={theme.subtext} />
                </TouchableOpacity>
              </View>
            </View>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 14,
  },
  title: {
    fontSize: 28,
    fontFamily: 'Amiri-Bold',
    textAlign: 'center',
  },
  tabs: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: 26,
    padding: 4,
    marginTop: 12,
  },
  tab: {
    flex: 1,
    height: 44,
    borderRadius: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  tabText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  summaryText: {
    fontSize: 15,
    fontFamily: 'Amiri-Regular',
  },
  resetAll: {
    height: 44,
    justifyContent: 'center',
  },
  resetAllText: {
    fontSize: 14,
    fontWeight: '600',
  },
  track: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 3,
  },
  list: {
    paddingHorizontal: 20,
    paddingBottom: 30,
  },
  card: {
    padding: 20,
    borderRadius: 22,
    borderWidth: 1,
    marginBottom: 14,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  text: {
    fontSize: 20,
    lineHeight: 40,
    fontFamily: 'Amiri-Regular',
    writingDirection: 'rtl',
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 14,
  },
  counter: {
    flex: 1,
    height: 52,
    borderRadius: 26,
    borderWidth: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  counterText: {
    fontSize: 17,
    fontWeight: 'bold',
  },
  reset: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
