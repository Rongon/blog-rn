/**
 * 根布局：字体、主题、登录态初始化，以及统一的不带头部 Stack。
 * 五个 Tab 在 (tabs) 里；详情 / 项目 / AI 页面压在同一 Stack 上，
 * 返回时列表滚动位置和筛选状态都还在。
 */
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { initAuthListeners } from '@/lib/auth';
import { useBlogTheme, useThemeStore } from '@/theme/theme';

void SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const { colors, scheme } = useBlogTheme();
  const hydrateTheme = useThemeStore((s) => s.hydrate);
  const [fontsLoaded, fontError] = useFonts({
    STSong: require('../../assets/fonts/STSong.ttf'),
    JetBrainsMono: require('../../assets/fonts/JetBrainsMono-Regular.ttf'),
  });

  useEffect(() => {
    void hydrateTheme();
  }, [hydrateTheme]);

  useEffect(() => initAuthListeners(), []);

  useEffect(() => {
    if (fontsLoaded || fontError) {
      void SplashScreen.hideAsync().catch(() => {});
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) return null;

  return (
    <SafeAreaProvider>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          animation: 'default',
          contentStyle: { backgroundColor: colors.paper },
        }}
      />
    </SafeAreaProvider>
  );
}
