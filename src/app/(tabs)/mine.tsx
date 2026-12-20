/**
 * 我的：GitHub 登录状态 + 深浅色切换 + 当前服务端地址。
 * 登录：用系统浏览器走 GitHub OAuth，回跳 `com.rongon.blog.rn://auth`，
 * 由根布局挂的深链监听把 code 换成会话（与 Flutter 端同一套流程）。
 * 不再有昵称密码登录，也没有「改后端地址」——后端地址是构建期常量。
 * 展示层为账号卡片 + 三张设置卡片；所有文案与交互保持原样。
 */
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AiAssistantButton } from '@/components/ai-assistant-button';
import { AppButton, Avatar, Card, Page, SectionHeader } from '@/components/ui';
import { API_BASE, displayNameOf } from '@/lib/api';
import { beginGithubLogin, useAuthStore } from '@/lib/auth';
import { useBlogTheme } from '@/theme/theme';
import { type } from '@/theme/tokens';

export default function MineScreen() {
  const { colors, scheme, modeLabel, toggleMode } = useBlogTheme();
  const user = useAuthStore((s) => s.user);
  const token = useAuthStore((s) => s.token);
  const authError = useAuthStore((s) => s.error);
  const logout = useAuthStore((s) => s.logout);
  const [notice, setNotice] = useState<string | null>(null);
  const loggedIn = user !== null && token !== null;
  const darkShown = scheme === 'dark';
  const message = authError ?? notice;

  const signIn = async () => {
    setNotice(null);
    if (Platform.OS === 'web') {
      setNotice('登录只支持 App。');
      return;
    }
    const opened = await beginGithubLogin();
    if (!opened) setNotice('没能打开浏览器，稍后再试。');
  };

  const host = API_BASE.replace(/^https?:\/\//, '');

  return (
    <Page>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>
        <Text style={[type.pageTitle, { color: colors.ink }]}>我的</Text>

        <Card style={styles.accountCard}>
          <View style={styles.accountRow}>
            <Avatar user={loggedIn ? user : null} size={48} />
            <View style={styles.accountText}>
              <Text
                numberOfLines={1}
                style={[type.titleMedium, { color: colors.ink }]}>
                {loggedIn ? displayNameOf(user) : '未登录'}
              </Text>
              <Text
                style={[type.labelSmall, styles.accountSub, { color: colors.muted }]}>
                {loggedIn ? '已登录 · 可以评论' : '登录后可评论'}
              </Text>
            </View>
            {loggedIn ? (
              <AppButton
                label="退出"
                variant="outlined"
                onPress={() => {
                  setNotice(null);
                  void logout();
                }}
              />
            ) : (
              <AppButton
                label="用 GitHub 登录"
                variant="filled"
                onPress={() => void signIn()}
              />
            )}
          </View>

          {message ? (
            <Text style={[type.bodySmall, styles.message, { color: colors.error }]}>
              {message}
            </Text>
          ) : null}
        </Card>

        <Card style={styles.groupCard}>
          <SectionHeader title="外观" />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`深浅色，当前${modeLabel}`}
            onPress={toggleMode}
            style={({ pressed }) => [styles.tile, pressed && { opacity: 0.65 }]}>
            <View style={[styles.iconWrap, { backgroundColor: colors.tagBg }]}>
              <Ionicons
                name={darkShown ? 'moon-outline' : 'sunny-outline'}
                size={22}
                color={colors.tagInk}
              />
            </View>
            <View style={styles.tileText}>
              <Text style={[type.bodyLarge, { color: colors.ink }]}>深浅色</Text>
              <Text style={[type.labelSmall, styles.tileSub, { color: colors.muted }]}>
                {modeLabel}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.muted} />
          </Pressable>
        </Card>

        <Card style={styles.groupCard}>
          <SectionHeader title="服务端" />
          <View style={styles.tile}>
            <View style={[styles.iconWrap, { backgroundColor: colors.tagBg }]}>
              <Ionicons name="server-outline" size={22} color={colors.tagInk} />
            </View>
            <View style={styles.tileText}>
              <Text style={[type.bodyLarge, { color: colors.ink }]}>服务端地址</Text>
              <Text style={[type.labelSmall, styles.tileSub, { color: colors.muted }]}>
                {API_BASE}
              </Text>
            </View>
          </View>
        </Card>

        <Card style={styles.groupCard}>
          <SectionHeader title="关于这个站" />
          <Text style={[type.bodySmall, styles.about, { color: colors.muted }]}>
            {`React Native 端与 Web 端同一份内容：文章随 App 打包，离线也能读；登录与评论走同一套 EdgeOne Functions + PostgreSQL 接口（${host}/api）。`}
          </Text>
        </Card>
      </ScrollView>
      <AiAssistantButton />
    </Page>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 16, paddingTop: 20, paddingBottom: 40 },
  accountCard: { marginTop: 14 },
  accountRow: { flexDirection: 'row', alignItems: 'center' },
  accountText: { flex: 1, marginLeft: 12, marginRight: 8 },
  accountSub: { marginTop: 2 },
  message: { marginTop: 10 },
  groupCard: { marginTop: 14, paddingBottom: 12 },
  tile: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    minHeight: 56,
  },
  iconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  tileText: { flex: 1 },
  tileSub: { marginTop: 2 },
  about: { marginTop: 2, lineHeight: 20.4 },
});
