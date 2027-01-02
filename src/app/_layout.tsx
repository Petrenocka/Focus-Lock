import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { ThemeToggle } from '@/components/ThemeToggle';
import { AppThemeProvider, useAppTheme } from '@/lib/theme';

export default function RootLayout() {
  return (
    <AppThemeProvider>
      <RootStack />
    </AppThemeProvider>
  );
}

function RootStack() {
  const { theme, colors } = useAppTheme();
  return (
    <>
      <StatusBar style={theme === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          contentStyle: { backgroundColor: colors.bg },
          headerShadowVisible: false,
          headerStyle: { backgroundColor: colors.bg },
          headerTintColor: colors.text,
        }}>
        <Stack.Screen name="index" options={{ title: 'FocusLock', headerLeft: () => <ThemeToggle /> }} />
        <Stack.Screen name="schedule" options={{ title: 'Focus hours' }} />
        <Stack.Screen name="reminder" options={{ title: 'Refocus timer' }} />
        <Stack.Screen name="apps" options={{ title: 'Apps to block' }} />
        <Stack.Screen name="qr-setup" options={{ title: 'Unlock QR code' }} />
        <Stack.Screen name="blocked" options={{ headerShown: false, gestureEnabled: false }} />
      </Stack>
    </>
  );
}
