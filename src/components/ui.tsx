import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState, type ReactNode } from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { displayNameOf, type AuthUser } from '@/lib/api';
import { useBlogTheme } from '@/theme/theme';
import { FONT, cardShadow, type } from '@/theme/tokens';

/** 页面外壳：安全区 + 纸色底 + 宽屏时限制阅读宽度 860 并居中。 */
export function Page({
  children,
  edges = ['top'],
  style,
}: {
  children: ReactNode;
  edges?: Edge[];
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useBlogTheme();
  return (
    <SafeAreaView edges={edges} style={[styles.page, { backgroundColor: colors.paper }]}>
      <View style={[styles.pageInner, style]}>{children}</View>
    </SafeAreaView>
  );
}

/** 卡片式展示的通用容器：暖白底、大圆角、细边和轻投影；padding 可关掉以放通栏封面。 */
export function Card({
  children,
  style,
  padded = true,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  padded?: boolean;
}) {
  const { colors, scheme } = useBlogTheme();
  return (
    <View
      style={[
        styles.card,
        padded && styles.cardPadded,
        {
          backgroundColor: colors.card,
          borderColor: colors.cardBorder,
        },
        cardShadow(scheme),
        style,
      ]}>
      {children}
    </View>
  );
}

/** 一条 1px 分隔线——报纸的分栏靠线，不靠阴影。 */
export function Rule({
  thickness = 1,
  style,
}: {
  thickness?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useBlogTheme();
  return <View style={[{ height: thickness, backgroundColor: colors.rule }, style]} />;
}

/** 小节标题：左边一根暖色圆角短条 + 标题；有跳转时贴在右侧。 */
export function SectionHeader({ title, trailing }: { title: string; trailing?: ReactNode }) {
  const { colors } = useBlogTheme();
  return (
    <View style={styles.sectionHeader}>
      <View style={[styles.sectionBar, { backgroundColor: colors.accentWarm }]} />
      <Text style={[type.titleMedium, styles.sectionTitle, { color: colors.ink }]}>{title}</Text>
      {trailing ? <View style={styles.sectionTrailing}>{trailing}</View> : null}
    </View>
  );
}

/** 自定义页面顶栏：圆形返回按钮 + 小标题，和卡片页同一套圆角语言。 */
export function AppBar({ title, right }: { title: string; right?: ReactNode }) {
  const { colors } = useBlogTheme();
  const router = useRouter();
  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };
  return (
    <View style={styles.appBar}>
      <Pressable
        onPress={goBack}
        accessibilityRole="button"
        accessibilityLabel="返回"
        hitSlop={6}
        style={({ pressed }) => [
          styles.backButton,
          { backgroundColor: colors.card, borderColor: colors.cardBorder },
          pressed && { opacity: 0.6 },
        ]}>
        <Ionicons name="arrow-back" size={20} color={colors.ink} />
      </Pressable>
      <Text style={[type.labelSmall, styles.appBarTitle, { color: colors.muted }]}>{title}</Text>
      <View style={styles.appBarRight}>{right}</View>
    </View>
  );
}

export type ButtonVariant = 'filled' | 'outlined' | 'text';

interface AppButtonProps {
  label: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  accessibilityLabel?: string;
}

/** Filled / Outlined / Text 三种按钮，形状走 M3 的胶囊，颜色全部取自主题。 */
export function AppButton({
  label,
  onPress,
  variant = 'filled',
  disabled = false,
  style,
  textStyle,
  accessibilityLabel,
}: AppButtonProps) {
  const { colors } = useBlogTheme();
  const filled = variant === 'filled';
  const outlined = variant === 'outlined';
  const foreground = filled ? colors.paper : colors.accentWarm;
  return (
    <Pressable
      onPress={disabled ? undefined : onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        styles.buttonBase,
        filled && { backgroundColor: colors.ink, borderColor: colors.ink, borderWidth: 1 },
        outlined && {
          backgroundColor: colors.card,
          borderColor: colors.cardBorder,
          borderWidth: 1,
        },
        variant === 'text' && { backgroundColor: 'transparent', paddingHorizontal: 8 },
        disabled && { opacity: 0.38 },
        pressed && !disabled && { opacity: 0.72 },
        style,
      ]}>
      <Text style={[type.labelLarge, { color: foreground }, textStyle]}>{label}</Text>
    </Pressable>
  );
}

/** 圆形头像：有 GitHub 头像就显示，没有就显示昵称首字（未登录显示 ?）。 */
export function Avatar({ user, size = 56 }: { user: AuthUser | null; size?: number }) {
  const { colors } = useBlogTheme();
  const [failed, setFailed] = useState(false);
  const name = displayNameOf(user);
  const initial = name ? Array.from(name)[0].toUpperCase() : '?';
  return (
    <View
      style={[
        styles.avatar,
        {
          width: size,
          height: size,
          borderRadius: Math.round(size * 0.3),
          backgroundColor: colors.paperAlt,
          borderColor: colors.cardBorder,
        },
      ]}>
      {user?.avatarUrl && !failed ? (
        <Image
          source={{ uri: user.avatarUrl }}
          style={{ width: size, height: size, borderRadius: Math.round(size * 0.3) }}
          onError={() => setFailed(true)}
          accessibilityLabel={`${name} 的头像`}
        />
      ) : (
        <Text style={{ fontFamily: FONT, fontSize: size * 0.42, fontWeight: '700', color: colors.ink }}>
          {initial}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  pageInner: { flex: 1, width: '100%', maxWidth: 860, alignSelf: 'center' },
  card: { borderRadius: 22, borderWidth: 1 },
  cardPadded: { padding: 18 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8 },
  sectionBar: { width: 4, height: 18, borderRadius: 2, marginRight: 10 },
  sectionTitle: { color: '#000', fontWeight: '700', letterSpacing: 0.2, fontSize: 18, lineHeight: 24 },
  sectionTrailing: { marginLeft: 'auto', paddingLeft: 10 },
  appBar: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  appBarTitle: { marginLeft: 10 },
  appBarRight: { marginLeft: 'auto', flexDirection: 'row', alignItems: 'center' },
  buttonBase: {
    minHeight: 44,
    paddingHorizontal: 22,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  avatar: { alignItems: 'center', justifyContent: 'center', borderWidth: 1, overflow: 'hidden' },
});
