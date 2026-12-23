import React, { useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  Dimensions,
  ScrollView
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore } from '../storage/useAppStore';
import { colors } from '../theme/colors';
import { TOTAL_PAGES } from '../data/quran';
import { useIsDarkMode, useThemeColors } from '../hooks/useThemeColors';
import { useToday } from '../hooks/useToday';
import { activeStreak } from '../utils/streak';
import { virtues } from '../data/virtues';
import { triggerHaptic } from '../utils/haptics';

const { width } = Dimensions.get('window');

export const HomeScreen = ({ navigation }: any) => {
  const { 
    userName = 'صديقي',
    currentPage = 2, 
    completedPages = [], 
    dailyPagesRead = {}, 
    streakDays = 0, 
    lastReadDate = null,
    completionDates = [],
    setCelebrationDismissed
  } = useAppStore();

  const theme = useThemeColors();
  const isDarkMode = useIsDarkMode();
  const today = useToday();
  
  // Total pages in Surah Al-Baqarah are 48 (Page 2 to Page 49)
  const totalPages = TOTAL_PAGES;
  const progressPercent = Math.min(100, Math.round((completedPages.length / totalPages) * 100));
  const isFinished = completedPages.length === totalPages;

  // Initialize active virtue index based on current day of the year for automatic daily rotation
  const getInitialVirtueIndex = () => {
    const now = new Date();
    const start = new Date(now.getFullYear(), 0, 0);
    const diff = now.getTime() - start.getTime();
    const oneDay = 1000 * 60 * 60 * 24;
    const day = Math.floor(diff / oneDay);
    return day % virtues.length;
  };

  const [activeVirtueIndex, setActiveVirtueIndex] = useState(getInitialVirtueIndex());

  // Get pages read today
  const pagesReadToday = dailyPagesRead[today] || [];
  const readTodayCount = pagesReadToday.length;
  const lastCompletion = completionDates[completionDates.length - 1];

  const handleStartReading = () => {
    triggerHaptic('medium');
    navigation.navigate('Quran');
  };

  // The celebration holds the "new journey" action and explains what it clears
  const handleShowCelebration = () => {
    triggerHaptic('medium');
    setCelebrationDismissed(false);
  };

  const handleNextVirtue = () => {
    triggerHaptic('light');
    setActiveVirtueIndex((prev) => (prev + 1) % virtues.length);
  };

  const handlePrevVirtue = () => {
    triggerHaptic('light');
    setActiveVirtueIndex((prev) => (prev - 1 + virtues.length) % virtues.length);
  };

  const activeVirtue = virtues[activeVirtueIndex];

  return (
    <SafeAreaView edges={['top']} style={[styles.container, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        
        {/* Header Section */}
        <View style={[styles.header, { backgroundColor: colors.light.primary }]}>
          <Text style={styles.greeting}>أهلاً بك يا {userName} 🌿</Text>
          <Text style={styles.appName}>رفيق البقرة</Text>
          <Text style={styles.tagline}>وردك اليومي المحفوظ والمسموع</Text>
        </View>

        {/* Stats Cards (Streaks & Total Progress) */}
        <View style={styles.statsContainer}>
          {/* Streak Card */}
          <View style={[styles.statCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Ionicons name="flame" size={36} color="#FF7043" />
            <Text style={[styles.statValue, { color: theme.text }]}>{activeStreak({ streakDays, lastReadDate }, today)}</Text>
            <Text style={[styles.statLabel, { color: theme.subtext }]}>أيام متتالية</Text>
          </View>

          {/* Progress Card */}
          <View style={[styles.statCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Ionicons name="trophy" size={36} color={theme.secondary} />
            <Text style={[styles.statValue, { color: theme.text }]}>{progressPercent}%</Text>
            <Text style={[styles.statLabel, { color: theme.subtext }]}>نسبة الختم</Text>
          </View>
        </View>

        {/* Main CTA & Current Page Progress Card */}
        <View style={[styles.mainProgressCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={styles.pageIndicatorContainer}>
            <View style={[styles.pageIndicatorBadge, { backgroundColor: theme.primary + '15' }]}>
              <Text style={[styles.pageIndicatorText, { color: theme.primary }]}>الصفحة الحالية</Text>
            </View>
            <Text style={[styles.pageNumberTitle, { color: theme.text }]}>صفحة {currentPage}</Text>
          </View>
          
          <Text style={[styles.progressDetailedText, { color: theme.subtext }]}>
            أنجزت {completedPages.length} صفحة من أصل {totalPages} صفحة (من صفحة 2 إلى 49)
          </Text>

          {/* Progress Bar */}
          <View style={[styles.progressBarBg, { backgroundColor: isDarkMode ? '#333333' : '#EAE6D9' }]}>
            <View style={[styles.progressBarFill, { width: `${progressPercent}%`, backgroundColor: theme.secondary }]} />
          </View>

          {/* Contextual CTA Button */}
          <TouchableOpacity 
            style={[styles.ctaButton, { backgroundColor: theme.primary }]}
            onPress={isFinished ? handleShowCelebration : handleStartReading}
            activeOpacity={0.8}
          >
            <Text style={[styles.ctaButtonText, { color: theme.onPrimary }]}>
              {isFinished
                ? 'ابدأ رحلة جديدة'
                : readTodayCount > 0 
                ? `قراءة صفحة أخرى (صفحة ${currentPage})`
                : `ابدأ قراءة صفحة اليوم (صفحة ${currentPage})`
              }
            </Text>
            <Ionicons name={isFinished ? 'refresh' : 'book'} size={22} color={theme.onPrimary} />
          </TouchableOpacity>
          {lastCompletion && (
            <Text style={[styles.completionText, { color: theme.subtext }]}>
              عدد الختمات: {completionDates.length} · آخر ختمة: {lastCompletion.split('-').reverse().join('/')}
            </Text>
          )}
        </View>

        {/* Today's Achievements Section */}
        <View style={[styles.todayCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={styles.todayHeader}>
            <Ionicons name="calendar-outline" size={24} color={theme.primary} />
            <Text style={[styles.todayTitle, { color: theme.text }]}>إنجاز اليوم</Text>
          </View>

          {readTodayCount > 0 ? (
            <View>
              <Text style={[styles.todaySuccessText, { color: theme.text }]}>
                لقد قرأت <Text style={{ color: theme.primary, fontWeight: 'bold' }}>{readTodayCount}</Text> صفحة اليوم! 🎉
              </Text>
              <View style={styles.pagesListContainer}>
                {pagesReadToday.map((p) => (
                  <View key={p} style={[styles.pageBadge, { backgroundColor: theme.primary, borderColor: theme.secondary }]}>
                    <Text style={[styles.pageBadgeText, { color: theme.onPrimary }]}>صفحة {p}</Text>
                    <Ionicons name="checkmark-circle" size={14} color={theme.onPrimary} />
                  </View>
                ))}
              </View>
            </View>
          ) : (
            <View style={styles.todayEmptyContainer}>
              <Text style={[styles.todayEmptyText, { color: theme.subtext }]}>
                لم تقرأ أي صفحة اليوم بعد. تذكّر أن قراءة صفحة واحدة يومياً لا تستغرق أكثر من دقيقتين ولكن بركتها عظيمة!
              </Text>
            </View>
          )}
        </View>

        {/* Interactive Islamic Virtues Widget */}
        <View style={styles.inspirationContainer}>
          <View style={styles.inspirationHeader}>
            <Text style={[styles.sectionTitle, { color: theme.text, marginBottom: 0 }]}>بركة سورة البقرة</Text>
            <View style={styles.inspirationControls}>
              <TouchableOpacity onPress={handlePrevVirtue} style={styles.sliderArrow}>
                <Ionicons name="chevron-forward" size={20} color={theme.primary} />
              </TouchableOpacity>
              <Text style={[styles.sliderIndex, { color: theme.subtext }]}>
                {activeVirtueIndex + 1} / {virtues.length}
              </Text>
              <TouchableOpacity onPress={handleNextVirtue} style={styles.sliderArrow}>
                <Ionicons name="chevron-back" size={20} color={theme.primary} />
              </TouchableOpacity>
            </View>
          </View>
          
          <View style={[styles.wisdomCard, { backgroundColor: theme.primary + '10', borderLeftColor: theme.primary }]}>
            <Text style={[styles.wisdomText, { color: theme.text }]}>
              "{activeVirtue.text}"
            </Text>
            <Text style={[styles.wisdomSource, { color: theme.subtext }]}>- {activeVirtue.source}</Text>
          </View>
        </View>

      </ScrollView>

    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 30,
  },
  header: {
    height: 220,
    padding: 20,
    justifyContent: 'center',
    alignItems: 'center',
    borderBottomLeftRadius: 35,
    borderBottomRightRadius: 35,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
  },
  greeting: {
    color: '#E8F5E9',
    fontSize: 18,
    fontFamily: 'Amiri-Regular',
    marginBottom: 5,
  },
  appName: {
    color: '#FFFFFF',
    fontSize: 34,
    fontFamily: 'Amiri-Bold',
  },
  tagline: {
    color: '#C8E6C9',
    fontSize: 14,
    fontFamily: 'Amiri-Regular',
    marginTop: 5,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginTop: -35,
  },
  statCard: {
    width: (width - 60) / 2,
    paddingVertical: 20,
    paddingHorizontal: 15,
    borderRadius: 22,
    alignItems: 'center',
    borderWidth: 1,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 5,
  },
  statValue: {
    fontSize: 26,
    fontWeight: 'bold',
    marginTop: 8,
  },
  statLabel: {
    fontSize: 13,
    fontFamily: 'Amiri-Regular',
    marginTop: 2,
  },
  mainProgressCard: {
    margin: 20,
    padding: 24,
    borderRadius: 25,
    borderWidth: 1,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  pageIndicatorContainer: {
    alignItems: 'center',
    marginBottom: 10,
  },
  pageIndicatorBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 6,
  },
  pageIndicatorText: {
    fontSize: 12,
    fontWeight: '600',
  },
  pageNumberTitle: {
    fontSize: 30,
    fontFamily: 'Amiri-Bold',
  },
  progressDetailedText: {
    fontSize: 14,
    textAlign: 'center',
    fontFamily: 'Amiri-Regular',
    marginVertical: 12,
    lineHeight: 22,
  },
  progressBarBg: {
    height: 10,
    borderRadius: 5,
    marginBottom: 24,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 5,
  },
  ctaButton: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 12,
    height: 58,
    borderRadius: 29,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 3,
  },
  ctaButtonText: {
    flexShrink: 1,
    fontSize: 16,
    fontWeight: 'bold',
  },
  completionText: {
    fontSize: 14,
    fontFamily: 'Amiri-Regular',
    textAlign: 'center',
    marginTop: 14,
  },
  todayCard: {
    marginHorizontal: 20,
    marginBottom: 20,
    padding: 20,
    borderRadius: 22,
    borderWidth: 1,
    elevation: 2,
  },
  todayHeader: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    marginBottom: 15,
  },
  todayTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  todaySuccessText: {
    fontSize: 16,
    fontFamily: 'Amiri-Regular',
    marginBottom: 12,
  },
  pagesListContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  pageBadge: {
    flexDirection: 'row',
    gap: 4,
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
    borderWidth: 1,
  },
  pageBadgeText: {
    fontSize: 13,
    fontWeight: '600',
  },
  todayEmptyContainer: {
    paddingVertical: 10,
  },
  todayEmptyText: {
    fontSize: 15,
    fontFamily: 'Amiri-Regular',
    lineHeight: 24,
  },
  inspirationContainer: {
    paddingHorizontal: 20,
    marginBottom: 10,
  },
  inspirationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  inspirationControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  sliderArrow: {
    padding: 5,
  },
  sliderIndex: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  sectionTitle: {
    fontSize: 20,
    fontFamily: 'Amiri-Bold',
  },
  wisdomCard: {
    padding: 20,
    borderRadius: 18,
    borderLeftWidth: 5,
    elevation: 1,
  },
  wisdomText: {
    fontSize: 18,
    fontStyle: 'italic',
    lineHeight: 28,
    fontFamily: 'Amiri-Regular',
  },
  wisdomSource: {
    fontSize: 13,
    marginTop: 8,
    textAlign: 'left',
    fontFamily: 'Amiri-Regular',
  },
});
