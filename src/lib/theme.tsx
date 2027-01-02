import { File, Paths } from 'expo-file-system';
import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import { createContext, use, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Appearance, Platform } from 'react-native';

export type ThemeName = 'light' | 'dark';

const light = {
  bg: '#F4F6FA',
  card: '#FFFFFF',
  text: '#111827',
  muted: '#6B7280',
  border: '#E5E7EB',
  /** Filled surfaces, with primaryText on top. */
  primary: '#2563EB',
  primaryText: '#FFFFFF',
  /** Primary-coloured text and icons on bg, card or secondaryBg. */
  accent: '#2563EB',
  secondaryBg: '#E8EEFD',
  success: '#16A34A',
  danger: '#DC2626',
  warningBg: '#FEF3C7',
  warningText: '#92400E',
};

export type Colors = typeof light;

const dark: Colors = {
  bg: '#0B1120',
  card: '#172033',
  text: '#F1F5F9',
  muted: '#94A3B8',
  border: '#334155',
  primary: '#2563EB',
  primaryText: '#FFFFFF',
  accent: '#93C5FD',
  secondaryBg: '#1E2E4D',
  success: '#16A34A',
  danger: '#F87171',
  warningBg: '#3B2A0A',
  warningText: '#FCD34D',
};

const palettes = { light, dark };

const themeFile = () => new File(Paths.document, 'theme.txt');

function readSavedTheme(): ThemeName {
  try {
    const file = themeFile();
    return file.exists && file.textSync() === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

function saveTheme(theme: ThemeName) {
  try {
    const file = themeFile();
    if (!file.exists) file.create();
    file.writeSync(theme);
  } catch (e) {
    // The theme still applies for this session; it just won't be remembered.
    console.warn('Could not save the theme', e);
  }
}

type AppTheme = { theme: ThemeName; colors: Colors; toggleTheme: () => void };

const AppThemeContext = createContext<AppTheme | null>(null);

/**
 * The app's own light/dark choice. It is kept apart from the blocker config on purpose:
 * that config is locked during focus time, while the theme can be changed at any time.
 */
export function AppThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<ThemeName>(readSavedTheme);

  // Makes system UI such as alerts, the time picker and the keyboard match.
  useEffect(() => {
    // react-native-web has no setColorScheme.
    if (Platform.OS !== 'web') Appearance.setColorScheme(theme);
  }, [theme]);

  const value = useMemo<AppTheme>(
    () => ({
      theme,
      colors: palettes[theme],
      toggleTheme: () => {
        const next = theme === 'dark' ? 'light' : 'dark';
        setTheme(next);
        saveTheme(next);
      },
    }),
    [theme],
  );

  const navigationTheme = useMemo(() => {
    const base = theme === 'dark' ? DarkTheme : DefaultTheme;
    const { bg, text, border, accent } = palettes[theme];
    return {
      ...base,
      colors: { ...base.colors, background: bg, card: bg, text, border, primary: accent },
    };
  }, [theme]);

  return (
    <AppThemeContext value={value}>
      <ThemeProvider value={navigationTheme}>{children}</ThemeProvider>
    </AppThemeContext>
  );
}

export function useAppTheme(): AppTheme {
  const value = use(AppThemeContext);
  if (!value) throw new Error('useAppTheme must be used inside AppThemeProvider');
  return value;
}

/** Builds a themed stylesheet. Define `createStyles` outside the component. */
export function useThemedStyles<T>(createStyles: (colors: Colors) => T): T {
  const { colors } = useAppTheme();
  return useMemo(() => createStyles(colors), [createStyles, colors]);
}
