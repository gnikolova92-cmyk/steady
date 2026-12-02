import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';

import { HealthAutoSync } from '@/state/HealthAutoSync';
import { PurchasesSync } from '@/state/PurchasesSync';
import { ReminderSync } from '@/state/ReminderSync';
import { StoreProvider, useStore } from '@/state/store';
import { useColors } from '@/ui/theme';

SplashScreen.preventAutoHideAsync();

function RootStack() {
  const C = useColors();
  const { ready, profile } = useStore();

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  const onboarded = profile != null;
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg } }}>
      <Stack.Protected guard={onboarded}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="paywall" options={{ presentation: 'modal' }} />
        <Stack.Screen name="protein" options={{ presentation: 'modal' }} />
        <Stack.Screen name="report" options={{ presentation: 'modal' }} />
        <Stack.Screen name="recap" options={{ presentation: 'modal' }} />
        <Stack.Screen name="day" options={{ presentation: 'modal' }} />
        <Stack.Screen name="settings" options={{ presentation: 'modal' }} />
        <Stack.Screen name="workout" options={{ presentation: 'fullScreenModal', gestureEnabled: false }} />
      </Stack.Protected>
      <Stack.Protected guard={!onboarded}>
        <Stack.Screen name="onboarding" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <StoreProvider>
      <StatusBar style="auto" />
      <ReminderSync />
      <HealthAutoSync />
      <PurchasesSync />
      <RootStack />
    </StoreProvider>
  );
}

/**
 * Shown instead of a blank screen if a screen crashes. Data is safe: it lives
 * in storage, not in the screen that failed.
 */
export function ErrorBoundary({ retry }: { error: Error; retry: () => Promise<void> }) {
  const C = useColors();
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 16, backgroundColor: C.bg }}>
      <Text style={{ fontSize: 22, fontWeight: '700', color: C.ink, textAlign: 'center' }}>Something went wrong</Text>
      <Text style={{ fontSize: 16, color: C.muted, textAlign: 'center', lineHeight: 22 }}>
        Your data is safe. Try again, and if it keeps happening, restart Steady.
      </Text>
      <Pressable accessibilityRole="button" onPress={() => retry()} style={{ backgroundColor: C.brand, borderRadius: 999, paddingVertical: 14, paddingHorizontal: 28 }}>
        <Text style={{ color: C.onBrand, fontSize: 17, fontWeight: '700' }}>Try again</Text>
      </Pressable>
    </View>
  );
}
