import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  Switch, 
  TouchableOpacity, 
  ScrollView,
  Alert,
  AppState,
  Linking,
  TextInput,
  Platform
} from 'react-native';
import Constants from 'expo-constants';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { ThemeMode, useAppStore } from '../storage/useAppStore';
import { formatTime, TimePickerSheet } from '../components/TimePickerSheet';
import { useIsDarkMode, useThemeColors } from '../hooks/useThemeColors';
import { triggerHaptic } from '../utils/haptics';
import {
  disableDailyReminder,
  enableDailyReminder,
  hasNotificationPermission,
  remindersSupported,
  ReminderResult
} from '../utils/notifications';

const THEME_MODES: { key: ThemeMode; label: string }[] = [
  { key: 'system', label: 'تلقائي' },
  { key: 'light', label: 'نهاري' },
  { key: 'dark', label: 'ليلي' },
];

const SettingItem = ({ icon, title, children }: any) => {
  const theme = useThemeColors();
  return (
    <View style={[styles.settingItem, { borderBottomColor: theme.border }]}>
      <View style={styles.settingLabel}>
        <Ionicons name={icon} size={24} color={theme.primary} />
        <Text style={[styles.settingTitle, { color: theme.text }]}>{title}</Text>
      </View>
      {children}
    </View>
  );
};

export const SettingsScreen = () => {
  const { 
    userName = 'صديقي', setUserName,
    themeMode = 'system', setThemeMode,
    notificationsEnabled = false, setNotificationsEnabled,
    reminderTime = '08:00', setReminderTime,
    fontSize = 24, setFontSize,
    resetProgress 
  } = useAppStore();
  
  const theme = useThemeColors();
  const isDarkMode = useIsDarkMode();

  // States for name customization
  const [isEditingName, setIsEditingName] = useState(false);
  const [tempName, setTempName] = useState(userName);

  // Sync tempName when userName changes
  useEffect(() => {
    setTempName(userName);
  }, [userName]);

  // Reminder states
  const [timePickerOpen, setTimePickerOpen] = useState(false);
  const [reminderBusy, setReminderBusy] = useState(false);
  const [permissionMissing, setPermissionMissing] = useState(false);

  // Permission can be withdrawn from the device settings while the reminder is on
  useEffect(() => {
    if (!notificationsEnabled || !remindersSupported) {
      setPermissionMissing(false);
      return;
    }
    let active = true;
    const check = async () => {
      const granted = await hasNotificationPermission();
      if (active) setPermissionMissing(!granted);
    };
    check();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') check();
    });
    return () => {
      active = false;
      subscription.remove();
    };
  }, [notificationsEnabled]);

  const explainReminderFailure = (result: ReminderResult) => {
    if (result === 'denied') {
      Alert.alert(
        'الإشعارات غير مسموحة',
        'لتفعيل التذكير اليومي، اسمح للتطبيق بإرسال الإشعارات من إعدادات الجهاز ثم فعّله من جديد.',
        [
          { text: 'ليس الآن', style: 'cancel' },
          { text: 'فتح الإعدادات', onPress: () => Linking.openSettings() },
        ]
      );
    } else {
      Alert.alert('تعذّر ضبط التذكير', 'حدث خطأ أثناء ضبط التذكير. حاول مرة أخرى.');
    }
  };

  const handleReminderToggle = async (enabled: boolean) => {
    triggerHaptic('light');
    setReminderBusy(true);
    if (enabled) {
      const result = await enableDailyReminder(reminderTime);
      if (result === 'scheduled') {
        setNotificationsEnabled(true);
      } else {
        explainReminderFailure(result);
      }
    } else if (await disableDailyReminder()) {
      setNotificationsEnabled(false);
    } else {
      explainReminderFailure('error');
    }
    setReminderBusy(false);
  };

  const handleTimeSave = async (time: string) => {
    triggerHaptic('success');
    setTimePickerOpen(false);
    if (!notificationsEnabled) {
      setReminderTime(time);
      return;
    }
    setReminderBusy(true);
    const result = await enableDailyReminder(time);
    if (result === 'scheduled') {
      setReminderTime(time);
    } else {
      explainReminderFailure(result);
    }
    setReminderBusy(false);
  };

  const handleReset = () => {
    triggerHaptic('medium');
    if (Platform.OS === 'web') {
      const confirmReset = window.confirm(
        'إعادة تعيين التقدم ⚠️\n\nهل أنت متأكد من رغبتك في مسح كافة الصفحات المقروءة والعلامات وسلسلة الأيام وتاريخ الختمات، والعودة إلى صفحة البدء (صفحة 2)؟ لا يمكن التراجع عن هذا الإجراء.'
      );
      if (confirmReset) {
        triggerHaptic('success');
        resetProgress();
      }
    } else {
      Alert.alert(
        'إعادة تعيين التقدم ⚠️',
        'هل أنت متأكد من رغبتك في مسح كافة الصفحات المقروءة والعلامات وسلسلة الأيام وتاريخ الختمات، والعودة إلى صفحة البدء (صفحة 2)؟ لا يمكن التراجع عن هذا الإجراء.',
        [
          { text: 'إلغاء', style: 'cancel' },
          { 
            text: 'نعم، امسح التقدم', 
            style: 'destructive', 
            onPress: () => {
              triggerHaptic('success');
              resetProgress();
            } 
          }
        ]
      );
    }
  };

  const handleSaveName = () => {
    triggerHaptic('success');
    setUserName(tempName);
    setIsEditingName(false);
  };

  const handleThemeModeChange = (mode: ThemeMode) => {
    triggerHaptic('light');
    setThemeMode(mode);
  };

  const handleFontSizeChange = (size: number) => {
    triggerHaptic('light');
    setFontSize(size);
  };

  return (
    <SafeAreaView edges={['top']} style={[styles.container, { backgroundColor: theme.background }]}>
      <ScrollView showsVerticalScrollIndicator={false}>
        
        {/* Header Title */}
        <View style={styles.header}>
          <Text style={[styles.title, { color: theme.text }]}>الإعدادات</Text>
          <Text style={[styles.subtitle, { color: theme.subtext }]}>تخصيص رفيق البقرة بما يناسبك</Text>
        </View>

        {/* Configuration Section */}
        <View style={styles.section}>
          
          {/* User Name Item */}
          <View style={[styles.settingContainer, { borderBottomColor: theme.border }]}>
            <TouchableOpacity 
              style={styles.settingItemRow}
              onPress={() => {
                triggerHaptic('light');
                setIsEditingName(!isEditingName);
              }}
              activeOpacity={0.7}
            >
              <View style={styles.settingLabel}>
                <Ionicons name="person-outline" size={24} color={theme.primary} />
                <Text style={[styles.settingTitle, { color: theme.text }]}>اسمك الشخصي</Text>
              </View>
              {!isEditingName && (
                <View style={styles.userNameDisplay}>
                  <Text style={[styles.userNameText, { color: theme.primary }]}>{userName}</Text>
                  <Ionicons name="pencil-outline" size={16} color={theme.subtext} />
                </View>
              )}
            </TouchableOpacity>

            {isEditingName && (
              <View style={[styles.nameEditBox, { backgroundColor: isDarkMode ? '#222' : '#F5F5F5' }]}>
                <TextInput
                  style={[styles.nameInput, { color: theme.text, borderBottomColor: theme.primary }]}
                  value={tempName}
                  onChangeText={setTempName}
                  placeholder="اكتب اسمك هنا..."
                  placeholderTextColor={theme.subtext}
                  maxLength={15}
                />
                <TouchableOpacity 
                  style={[styles.saveNameButton, { backgroundColor: theme.primary }]}
                  onPress={handleSaveName}
                >
                  <Text style={[styles.saveNameText, { color: theme.onPrimary }]}>حفظ</Text>
                  <Ionicons name="checkmark-circle-outline" size={18} color={theme.onPrimary} />
                </TouchableOpacity>
              </View>
            )}
          </View>

          {/* Appearance */}
          <SettingItem icon={isDarkMode ? 'moon' : 'sunny'} title="المظهر">
            <View style={[styles.segments, { borderColor: theme.border, backgroundColor: theme.surface }]}>
              {THEME_MODES.map(({ key, label }) => {
                const selected = key === themeMode;
                return (
                  <TouchableOpacity
                    key={key}
                    style={[styles.segment, selected && { backgroundColor: theme.primary }]}
                    onPress={() => handleThemeModeChange(key)}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                  >
                    <Text
                      style={[
                        styles.segmentText,
                        { color: selected ? theme.onPrimary : theme.subtext },
                      ]}
                    >
                      {label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </SettingItem>

          {/* Font Size Selector */}
          <SettingItem icon="text" title="حجم خط القراءة">
            <View style={styles.fontSizeControls}>
              <TouchableOpacity onPress={() => handleFontSizeChange(Math.max(16, fontSize - 2))}>
                <Ionicons name="remove-circle-outline" size={32} color={theme.primary} />
              </TouchableOpacity>
              <Text style={[styles.fontSizeValue, { color: theme.text }]}>{fontSize}</Text>
              <TouchableOpacity onPress={() => handleFontSizeChange(Math.min(48, fontSize + 2))}>
                <Ionicons name="add-circle-outline" size={32} color={theme.primary} />
              </TouchableOpacity>
            </View>
          </SettingItem>

          {/* Daily Reminder */}
          <SettingItem icon="notifications" title="التذكير اليومي">
            <Switch 
              value={notificationsEnabled}
              onValueChange={handleReminderToggle}
              disabled={reminderBusy || !remindersSupported}
              trackColor={{ false: '#767577', true: theme.primary }}
              thumbColor={notificationsEnabled ? theme.secondary : '#f4f3f4'}
              accessibilityLabel="التذكير اليومي"
            />
          </SettingItem>

          {!remindersSupported && (
            <Text style={[styles.note, { color: theme.subtext }]}>التذكير متاح في تطبيق الجوال فقط.</Text>
          )}

          {permissionMissing && (
            <TouchableOpacity
              style={[styles.warning, { borderColor: theme.error }]}
              onPress={() => Linking.openSettings()}
              accessibilityRole="button"
            >
              <Ionicons name="alert-circle-outline" size={22} color={theme.error} />
              <Text style={[styles.warningText, { color: theme.text }]}>
                الإشعارات موقوفة من إعدادات الجهاز، ولن يصلك التذكير. اضغط لفتح الإعدادات.
              </Text>
            </TouchableOpacity>
          )}

          {remindersSupported && (
            <SettingItem icon="time" title="وقت التذكير">
              <TouchableOpacity
                style={[styles.timeButton, { backgroundColor: theme.primary + '15' }]}
                onPress={() => {
                  triggerHaptic('light');
                  setTimePickerOpen(true);
                }}
                disabled={reminderBusy}
                accessibilityRole="button"
                accessibilityLabel={`وقت التذكير ${formatTime(reminderTime)}`}
              >
                <Text style={[styles.timeButtonText, { color: theme.primary }]}>{formatTime(reminderTime)}</Text>
              </TouchableOpacity>
            </SettingItem>
          )}

        </View>

        {/* Danger/Reset Zone */}
        <View style={styles.section}>
          <TouchableOpacity style={styles.dangerButton} onPress={handleReset}>
            <Ionicons name="trash-outline" size={24} color="#B00020" />
            <Text style={styles.dangerButtonText}>إعادة تعيين التقدم</Text>
          </TouchableOpacity>
        </View>

        {/* About App Info */}
        <View style={styles.aboutSection}>
          <Text style={[styles.aboutText, { color: theme.subtext }]}>إصدار التطبيق {Constants.expoConfig?.version}</Text>
          <Text style={[styles.aboutText, { color: theme.subtext, marginTop: 5 }]}>
            نص المصحف وتفصيل الصفحات معتمد من Tanzil.net
          </Text>
          <Text style={[styles.aboutText, { color: theme.subtext, marginTop: 5 }]}>
            التلاوة بصوت القارئ الشيخ محمد أيوب رحمه الله
          </Text>
        </View>
      </ScrollView>
      <TimePickerSheet
        visible={timePickerOpen}
        value={reminderTime}
        onSave={handleTimeSave}
        onClose={() => setTimePickerOpen(false)}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingTop: 30,
    paddingBottom: 20,
    alignItems: 'center',
  },
  title: {
    fontSize: 28,
    fontFamily: 'Amiri-Bold',
  },
  subtitle: {
    fontSize: 14,
    fontFamily: 'Amiri-Regular',
    marginTop: 4,
  },
  section: {
    backgroundColor: 'transparent',
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  settingContainer: {
    borderBottomWidth: 1,
    paddingVertical: 4,
  },
  settingItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
  },
  settingItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 18,
    borderBottomWidth: 1,
  },
  settingLabel: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  settingTitle: {
    fontSize: 18,
    fontFamily: 'Amiri-Regular',
  },
  userNameDisplay: {
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
  },
  userNameText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  nameEditBox: {
    flexDirection: 'row',
    gap: 15,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 12,
    marginTop: 5,
    marginBottom: 10,
  },
  nameInput: {
    flex: 1,
    height: 40,
    borderBottomWidth: 1.5,
    paddingHorizontal: 10,
    fontSize: 15,
  },
  saveNameButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    height: 36,
    borderRadius: 18,
    gap: 5,
  },
  saveNameText: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  fontSizeControls: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  fontSizeValue: {
    fontSize: 20,
    marginHorizontal: 15,
    fontWeight: 'bold',
  },
  segments: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: 22,
    padding: 3,
  },
  segment: {
    height: 38,
    paddingHorizontal: 13,
    borderRadius: 19,
    justifyContent: 'center',
  },
  segmentText: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  note: {
    fontSize: 14,
    fontFamily: 'Amiri-Regular',
    marginTop: 10,
  },
  warning: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    marginTop: 12,
  },
  warningText: {
    flex: 1,
    fontSize: 15,
    lineHeight: 26,
    fontFamily: 'Amiri-Regular',
  },
  timeButton: {
    height: 44,
    paddingHorizontal: 18,
    borderRadius: 22,
    justifyContent: 'center',
  },
  timeButtonText: {
    fontSize: 17,
    fontWeight: 'bold',
  },
  dangerButton: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 18,
    borderRadius: 20,
    backgroundColor: '#FFEBEE',
  },
  dangerButtonText: {
    color: '#B00020',
    fontSize: 18,
    fontFamily: 'Amiri-Bold',
  },
  aboutSection: {
    alignItems: 'center',
    padding: 40,
  },
  aboutText: {
    fontSize: 13,
    fontFamily: 'Amiri-Regular',
    textAlign: 'center',
  }
});
