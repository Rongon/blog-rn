/**
 * 右下角悬浮「AI」入口。五个主 Tab、文章详情、项目详情共用。
 * 外观照 Flutter：纸色圆、墨色 1px 描边、轻投影、中间一个宋体 AI。
 */
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text } from 'react-native';
import { useBlogTheme } from '@/theme/theme';
import { FONT } from '@/theme/tokens';

export function AiAssistantButton() {
  const { colors } = useBlogTheme();
  const router = useRouter();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="AI 助手"
      onPress={() => router.push('/ai')}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: colors.paper,
          borderColor: colors.ink,
          shadowColor: '#000',
          opacity: pressed ? 0.8 : 1,
        },
      ]}>
      <Text style={[styles.label, { color: colors.ink }]}>AI</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    position: 'absolute',
    right: 16,
    bottom: 16,
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
    shadowOpacity: 0.25,
    shadowRadius: 2,
    shadowOffset: { width: 0, height: 1 },
    zIndex: 10,
  },
  label: {
    fontFamily: FONT,
    fontSize: 13.5,
    lineHeight: 18,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
});
