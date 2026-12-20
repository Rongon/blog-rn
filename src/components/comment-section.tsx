/**
 * 文章评论：与 Flutter/Web 同一套接口、同一套乐观更新规则（见 lib/comments.ts）。
 * - 未登录只显示提示和登录入口；Web 端与 Flutter 一致提示「登录只支持 App。」
 * - 发表先上屏「发送中…」，成功后换成服务端真 id；删评论先在本地拿掉，失败恢复。
 * - 删除确认框自己画（Modal），Web 预览和 Android 都能点，不依赖 Alert.alert 的 Web 实现。
 */
import { useEffect, useState } from 'react';
import {
  Keyboard,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { AppButton } from '@/components/ui';
import { AppException, displayNameOf, type Comment } from '@/lib/api';
import { beginGithubLogin, useAuthStore } from '@/lib/auth';
import {
  addComment,
  deleteComment,
  ensureCommentsLoaded,
  loadComments,
  useCommentsStore,
} from '@/lib/comments';
import { formatRelativeTime } from '@/lib/format';
import { useBlogTheme } from '@/theme/theme';
import { FONT, type } from '@/theme/tokens';

const EMPTY: Comment[] = [];

export function CommentSection({ postSlug }: { postSlug: string }) {
  const { colors } = useBlogTheme();
  const user = useAuthStore((s) => s.user);
  const token = useAuthStore((s) => s.token);
  const loggedIn = user !== null && token !== null;
  const entry = useCommentsStore((s) => s.bySlug[postSlug]);
  const list = entry?.list ?? EMPTY;
  const status = entry?.status ?? 'loading';

  const [draft, setDraft] = useState('');
  const [focused, setFocused] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Comment | null>(null);

  useEffect(() => {
    ensureCommentsLoaded(postSlug);
  }, [postSlug]);

  const signIn = async () => {
    setNotice(null);
    if (Platform.OS === 'web') {
      setNotice('登录只支持 App。');
      return;
    }
    const opened = await beginGithubLogin();
    if (!opened) setNotice('没能打开浏览器，稍后再试。');
  };

  const submit = async () => {
    const body = draft.trim();
    if (!body || sending) return;
    setSending(true);
    setError(null);
    setActionError(null);
    try {
      await addComment(postSlug, body);
      setDraft('');
      Keyboard.dismiss();
    } catch (e) {
      setError(
        e instanceof AppException ? e.userMessage : '评论没发出去，稍后再试。',
      );
    } finally {
      setSending(false);
    }
  };

  const confirmDelete = async () => {
    const target = pendingDelete;
    setPendingDelete(null);
    if (!target) return;
    setActionError(null);
    try {
      await deleteComment(postSlug, target);
    } catch (e) {
      setActionError(
        e instanceof AppException ? e.userMessage : '删除失败了，稍后再试。',
      );
    }
  };

  return (
    <View>
      <View style={styles.headingRow}>
        <Text style={[type.titleMedium, { color: colors.ink }]}>评论</Text>
        {list.length > 0 ? (
          <Text style={[type.labelSmall, styles.count, { color: colors.muted }]}>
            {list.length}
          </Text>
        ) : null}
      </View>

      {loggedIn ? (
        <View style={styles.composer}>
          <Text style={[type.labelSmall, { color: colors.muted }]}>
            以 <Text style={styles.bold}>{displayNameOf(user)}</Text> 的身份发言
          </Text>
          <View
            style={[
              styles.inputBox,
              {
                backgroundColor: colors.cardSoft,
                borderColor: focused ? colors.accentWarm : colors.cardBorder,
                borderWidth: focused ? 1.4 : 1,
              },
            ]}>
            <TextInput
              value={draft}
              onChangeText={(text) => {
                setDraft(text);
                if (error) setError(null);
              }}
              editable={!sending}
              multiline
              maxLength={1000}
              placeholder="说点什么…（最多 1000 字）"
              placeholderTextColor={colors.muted}
              textAlignVertical="top"
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              accessibilityLabel="评论内容"
              style={[styles.input, { color: colors.ink }]}
            />
          </View>
          <View style={styles.counterRow}>
            <Text style={[type.labelSmall, styles.errorText, { color: colors.error }]}>
              {error ?? ''}
            </Text>
            <Text style={[type.labelSmall, { color: colors.muted }]}>
              {draft.length}/1000
            </Text>
          </View>
          <View style={styles.submitRow}>
            <AppButton
              label={sending ? '发送中…' : '发表'}
              disabled={sending || draft.trim().length === 0}
              onPress={() => void submit()}
            />
          </View>
        </View>
      ) : (
        <View
          style={[
            styles.loginBox,
            { backgroundColor: colors.cardSoft, borderColor: colors.cardBorder },
          ]}>
          <Text style={[type.labelSmall, { color: colors.muted }]}>评论需要先登录。</Text>
          <View style={styles.loginButton}>
            <AppButton
              label="用 GitHub 登录"
              variant="outlined"
              onPress={() => void signIn()}
            />
          </View>
          {notice ? (
            <Text style={[type.labelSmall, styles.notice, { color: colors.muted }]}>
              {notice}
            </Text>
          ) : null}
        </View>
      )}

      <View style={styles.list}>
        {actionError ? (
          <Text style={[type.labelSmall, styles.actionError, { color: colors.error }]}>
            {actionError}
          </Text>
        ) : null}

        {status === 'loading' && list.length === 0 ? (
          <Text style={[type.labelSmall, { color: colors.muted }]}>加载中…</Text>
        ) : status === 'error' && list.length === 0 ? (
          <View>
            <Text style={[type.labelSmall, { color: colors.muted }]}>
              {entry?.error ?? '评论加载失败'}
            </Text>
            <View style={styles.retry}>
              <AppButton
                label="重试"
                variant="outlined"
                onPress={() => void loadComments(postSlug)}
              />
            </View>
          </View>
        ) : list.length === 0 ? (
          <Text style={[type.labelSmall, { color: colors.muted }]}>
            还没有评论。第一条留给谁？
          </Text>
        ) : (
          list.map((comment) => {
            const canDelete =
              user !== null && !comment.pending && comment.authorId === user.id;
            return (
              <View
                key={comment.id}
                style={[
                  styles.comment,
                  { backgroundColor: colors.cardSoft, borderColor: colors.cardBorder },
                ]}>
                <View style={styles.commentHead}>
                  <Text
                    numberOfLines={1}
                    style={[type.labelSmall, styles.author, { color: colors.accentWarm }]}>
                    {comment.authorName}
                  </Text>
                  <Text style={[type.labelSmall, styles.time, { color: colors.muted }]}>
                    {`· ${comment.pending ? '发送中…' : formatRelativeTime(comment.createdAt)}`}
                  </Text>
                  {canDelete ? (
                    <Pressable
                      onPress={() => setPendingDelete(comment)}
                      accessibilityRole="button"
                      accessibilityLabel="删除这条评论"
                      hitSlop={8}
                      style={({ pressed }) => [styles.deleteButton, pressed && { opacity: 0.6 }]}>
                      <Text style={[type.labelSmall, styles.deleteText, { color: colors.accentWarm }]}>
                        删除
                      </Text>
                    </Pressable>
                  ) : null}
                </View>
                <Text style={[type.bodySmall, styles.body, { color: colors.ink }]}>
                  {comment.body}
                </Text>
              </View>
            );
          })
        )}
      </View>

      <Modal
        visible={pendingDelete !== null}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setPendingDelete(null)}>
        <View style={styles.dialogBackdrop}>
          <View
            style={[
              styles.dialog,
              { backgroundColor: colors.card, borderColor: colors.cardBorder },
            ]}>
            <Text style={[type.titleLarge, { color: colors.ink }]}>确认删除</Text>
            <Text style={[type.bodyMedium, styles.dialogBody, { color: colors.muted }]}>
              删掉这条评论？删了就找不回来了。
            </Text>
            <View style={styles.dialogActions}>
              <AppButton
                label="算了"
                variant="text"
                onPress={() => setPendingDelete(null)}
              />
              <AppButton label="删掉" variant="filled" onPress={() => void confirmDelete()} />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  headingRow: { flexDirection: 'row', alignItems: 'baseline' },
  count: { marginLeft: 8 },
  composer: { marginTop: 10 },
  bold: { fontWeight: '700' },
  inputBox: { marginTop: 8, borderRadius: 16 },
  input: {
    minHeight: 104,
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 12,
    fontFamily: FONT,
    fontSize: 14,
    lineHeight: 22,
  },
  counterRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 },
  errorText: { flex: 1, marginRight: 8 },
  submitRow: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 4 },
  loginBox: { marginTop: 12, borderRadius: 16, borderWidth: 1, padding: 14 },
  loginButton: { marginTop: 10, flexDirection: 'row' },
  notice: { marginTop: 8 },
  list: { marginTop: 18 },
  actionError: { marginBottom: 10 },
  retry: { marginTop: 6, flexDirection: 'row' },
  comment: { marginBottom: 10, borderRadius: 16, borderWidth: 1, padding: 14 },
  commentHead: { flexDirection: 'row', alignItems: 'center' },
  author: { fontWeight: '600', flexShrink: 1 },
  time: { marginLeft: 6 },
  deleteButton: { marginLeft: 'auto', paddingLeft: 12, paddingVertical: 4 },
  deleteText: { fontWeight: '600' },
  body: { marginTop: 6, lineHeight: 20 },
  dialogBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  dialog: {
    width: '100%',
    maxWidth: 340,
    borderRadius: 24,
    borderWidth: 1,
    padding: 24,
  },
  dialogBody: { marginTop: 12 },
  dialogActions: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 22, gap: 4 },
});
