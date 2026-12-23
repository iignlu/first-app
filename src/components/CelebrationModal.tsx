import React from 'react';
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { TOTAL_PAGES } from '../data/quran';
import { useAppStore } from '../storage/useAppStore';
import { triggerHaptic } from '../utils/haptics';

export const CelebrationModal = () => {
  const userName = useAppStore((state) => state.userName);
  const visible = useAppStore(
    (state) => state.completedPages.length === TOTAL_PAGES && !state.celebrationDismissed
  );
  const startNewJourney = useAppStore((state) => state.startNewJourney);
  const setCelebrationDismissed = useAppStore((state) => state.setCelebrationDismissed);

  const handleRestart = () => {
    triggerHaptic('success');
    startNewJourney();
  };

  const handleClose = () => {
    triggerHaptic('light');
    setCelebrationDismissed(true);
  };

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent={true}
      onRequestClose={handleClose}
    >
      <View style={styles.celebrationOverlay}>
        <View style={[styles.celebrationCard, { backgroundColor: '#1B5E20', borderColor: '#D4AF37' }]}>
          
          {/* Calligraphy stars and icons */}
          <View style={styles.celebrationTrophyContainer}>
            <Ionicons name="star" size={32} color="#D4AF37" style={styles.celebrationStar} />
            <View style={[styles.celebrationBadge, { backgroundColor: '#D4AF37' }]}>
              <Ionicons name="trophy" size={54} color="#1B5E20" />
            </View>
            <Ionicons name="star" size={32} color="#D4AF37" style={styles.celebrationStar} />
          </View>

          <Text style={styles.celebrationTitle}>مبارك الختم يا {userName}! 🎉</Text>
          
          <View style={styles.celebrationDivider} />
          
          <Text style={styles.celebrationText}>
            الحمد لله الذي بنعمته تتم الصالحات. لقد أتممت قراءة سورة البقرة كاملة!
          </Text>

          <Text style={styles.celebrationBlessing}>
            نسأل الله أن ينفعك ببركتها، وأن يحفظك ويحفظ بيتك ويملأ حياتك بالخير والسلام والبركات. 🌿
          </Text>

          <TouchableOpacity 
            style={styles.restartButton}
            onPress={handleRestart}
            activeOpacity={0.8}
          >
            <Text style={styles.restartButtonText}>ابدأ رحلة جديدة 🔄</Text>
          </TouchableOpacity>
          <Text style={styles.restartHint}>
            تبدأ من صفحة 2 وتُمسح العلامات، وتبقى سلسلتك وتاريخ ختماتك.
          </Text>

          <TouchableOpacity style={styles.closeButton} onPress={handleClose} accessibilityRole="button">
            <Text style={styles.closeButtonText}>إغلاق</Text>
          </TouchableOpacity>

        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  celebrationOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  celebrationCard: {
    width: '100%',
    padding: 30,
    borderRadius: 28,
    borderWidth: 2.5,
    alignItems: 'center',
    elevation: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
  },
  celebrationTrophyContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 15,
    marginBottom: 20,
  },
  celebrationStar: {
    transform: [{ translateY: 10 }],
  },
  celebrationBadge: {
    width: 90,
    height: 90,
    borderRadius: 45,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 4,
  },
  celebrationTitle: {
    fontSize: 24,
    fontFamily: 'Amiri-Bold',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  celebrationDivider: {
    width: '60%',
    height: 1.5,
    backgroundColor: '#D4AF37',
    marginVertical: 18,
    borderRadius: 1,
  },
  celebrationText: {
    fontSize: 18,
    fontFamily: 'Amiri-Regular',
    color: '#E8F5E9',
    textAlign: 'center',
    lineHeight: 28,
    marginBottom: 15,
  },
  celebrationBlessing: {
    fontSize: 16,
    fontFamily: 'Amiri-Regular',
    color: '#D4AF37',
    textAlign: 'center',
    lineHeight: 26,
    marginBottom: 30,
    paddingHorizontal: 10,
  },
  restartButton: {
    backgroundColor: '#D4AF37',
    width: '100%',
    height: 54,
    borderRadius: 27,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 3,
  },
  restartButtonText: {
    color: '#1B5E20',
    fontSize: 18,
    fontWeight: 'bold',
  },
  restartHint: {
    fontSize: 14,
    lineHeight: 22,
    fontFamily: 'Amiri-Regular',
    color: '#E8F5E9',
    textAlign: 'center',
    marginTop: 8,
  },
  closeButton: {
    width: '100%',
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
  },
  closeButtonText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: 'bold',
  },
});
