import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { colors } from '@/components/ui';

export default function RootLayout() {
  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          contentStyle: { backgroundColor: colors.bg },
          headerShadowVisible: false,
          headerStyle: { backgroundColor: colors.bg },
        }}>
        <Stack.Screen name="index" options={{ title: 'FocusLock' }} />
        <Stack.Screen name="schedule" options={{ title: 'Focus hours' }} />
        <Stack.Screen name="apps" options={{ title: 'Apps to block' }} />
        <Stack.Screen name="qr-setup" options={{ title: 'Unlock QR code' }} />
        <Stack.Screen name="blocked" options={{ headerShown: false, gestureEnabled: false }} />
      </Stack>
    </>
  );
}
