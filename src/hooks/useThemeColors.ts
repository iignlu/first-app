import { Appearance, useColorScheme } from 'react-native';
import { useAppStore } from '../storage/useAppStore';
import { colors } from '../theme/colors';

/** Follows the device unless the user picked a mode in settings. */
export const useIsDarkMode = (): boolean => {
    useColorScheme(); // Re-renders on change. Its value can lag on web, so read the current one.
    const deviceScheme = Appearance.getColorScheme();
    const themeMode = useAppStore((state) => state.themeMode);
    return themeMode === 'system' ? deviceScheme === 'dark' : themeMode === 'dark';
};

export const useThemeColors = () => (useIsDarkMode() ? colors.dark : colors.light);
