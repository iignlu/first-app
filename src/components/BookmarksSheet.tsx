import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getAyahDisplayText, getPageAyahs } from '../data/quran';
import { useThemeColors } from '../hooks/useThemeColors';
import { useAppStore } from '../storage/useAppStore';
import { triggerHaptic } from '../utils/haptics';
import { BottomSheet } from './BottomSheet';

interface BookmarksSheetProps {
  visible: boolean;
  onClose: () => void;
}

export const BookmarksSheet: React.FC<BookmarksSheetProps> = ({ visible, onClose }) => {
  const theme = useThemeColors();
  const bookmarks = useAppStore((state) => state.bookmarks);
  const setCurrentPage = useAppStore((state) => state.setCurrentPage);
  const toggleBookmark = useAppStore((state) => state.toggleBookmark);

  const openPage = (page: number) => {
    triggerHaptic('light');
    setCurrentPage(page);
    onClose();
  };

  const removeBookmark = (page: number) => {
    triggerHaptic('medium');
    toggleBookmark(page);
  };

  return (
    <BottomSheet visible={visible} title="العلامات المحفوظة" onClose={onClose}>
      {bookmarks.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="bookmark-outline" size={44} color={theme.secondary} />
          <Text style={[styles.emptyText, { color: theme.subtext }]}>
            لا توجد علامات بعد. اضغط رمز العلامة أعلى الصفحة لحفظها هنا.
          </Text>
        </View>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false}>
          {bookmarks.map((page) => {
            const [firstAyah] = getPageAyahs(page);
            return (
              <View key={page} style={[styles.row, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <TouchableOpacity
                  style={styles.rowMain}
                  onPress={() => openPage(page)}
                  accessibilityRole="button"
                  accessibilityLabel={`الانتقال إلى صفحة ${page}`}
                >
                  <Ionicons name="bookmark" size={22} color={theme.secondary} />
                  <View style={styles.rowText}>
                    <Text style={[styles.rowTitle, { color: theme.text }]}>
                      صفحة {page} · من الآية {firstAyah.numberInSurah}
                    </Text>
                    <Text style={[styles.rowAyah, { color: theme.subtext }]} numberOfLines={1}>
                      {getAyahDisplayText(firstAyah)}
                    </Text>
                  </View>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.delete}
                  onPress={() => removeBookmark(page)}
                  accessibilityRole="button"
                  accessibilityLabel={`حذف علامة صفحة ${page}`}
                >
                  <Ionicons name="trash-outline" size={20} color={theme.error} />
                </TouchableOpacity>
              </View>
            );
          })}
        </ScrollView>
      )}
    </BottomSheet>
  );
};

const styles = StyleSheet.create({
  empty: {
    alignItems: 'center',
    paddingVertical: 36,
    paddingHorizontal: 20,
    gap: 14,
  },
  emptyText: {
    fontSize: 16,
    lineHeight: 28,
    textAlign: 'center',
    fontFamily: 'Amiri-Regular',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 18,
    marginBottom: 10,
  },
  rowMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  rowText: {
    flex: 1,
  },
  rowTitle: {
    fontSize: 16,
    fontFamily: 'Amiri-Bold',
  },
  rowAyah: {
    fontSize: 16,
    lineHeight: 34,
    fontFamily: 'Amiri-Regular',
  },
  delete: {
    width: 52,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
