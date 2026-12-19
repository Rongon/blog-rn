/**
 * 登录回跳页：`com.rongon.blog.rn://auth?code=...` 在 Android 上会落到这里。
 * 与 auth.ts 的 url 监听共用同一个一次性 code 去重（handleAuthUrl），
 * 所以就算系统事件和路由同时到达，也只会兑换一次会话。
 */
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { AppButton, Page } from '@/components/ui';
import { handleAuthUrl } from '@/lib/auth';
import { useBlogTheme } from '@/theme/theme';
import { type } from '@/theme/tokens';

export default function AuthCallbackScreen() {
  const params = useLocalSearchParams<{ code?: string | string[] }>();
  const raw = Array.isArray(params.code) ? params.code[0] : params.code;
  const code = typeof raw === 'string' && raw ? raw : null;
  const { colors } = useBlogTheme();
  const started = useRef(false);
  const missing = code === null;

  useEffect(() => {
    if (!code) return;
    if (started.current) return;
    started.current = true;
    let alive = true;
    void handleAuthUrl(
      `com.rongon.blog.rn://auth?code=${encodeURIComponent(code)}`,
    ).finally(() => {
      if (alive) router.replace('/mine');
    });
    return () => {
      alive = false;
    };
  }, [code]);

  return (
    <Page edges={['top', 'bottom']}>
      <View style={styles.center}>
        {missing ? (
          <>
            <Text style={[type.bodyMedium, styles.text, { color: colors.ink }]}>
              登录回跳缺少 code，请回「我的」重试。
            </Text>
            <AppButton
              label="返回我的"
              variant="filled"
              onPress={() => router.replace('/mine')}
            />
          </>
        ) : (
          <>
            <ActivityIndicator size="small" color={colors.muted} />
            <Text style={[type.labelSmall, styles.text, { color: colors.muted }]}>
              正在完成登录…
            </Text>
          </>
        )}
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  text: { marginBottom: 14, textAlign: 'center' },
});
