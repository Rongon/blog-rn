/**
 * AI 助手全屏对话页（对应 Flutter 的 ai_chat_page.dart）。
 * 会话状态放在 useAiChatStore（内存、不落盘）：退出再进来还在，App 重启清空。
 * 流式回答用 Markdown 渲染，代码块可复制；失败在消息末尾显示一行错误。
 */
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { MarkdownContent } from '@/components/markdown';
import { Page, Rule } from '@/components/ui';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AI_MAX_MESSAGE_LENGTH,
  useAiChatStore,
  type AiChatMessage,
} from '@/lib/ai';
import { useBlogTheme } from '@/theme/theme';
import { FONT, type, withAlpha } from '@/theme/tokens';

function EmptyState() {
  const { colors } = useBlogTheme();
  return (
    <View style={styles.emptyWrap}>
      <Text style={[styles.emptyLead, { color: colors.muted }]}>
        随便问点什么，都会由这个网站背后的模型直接回答。
      </Text>
      <Text style={[styles.emptyNote, { color: withAlpha(colors.muted, 0.65) }]}>
        内容由 AI 生成，仅供参考。
      </Text>
    </View>
  );
}

function ErrorLine({ message }: { message: string }) {
  const { colors } = useBlogTheme();
  return (
    <Text style={[styles.errorLine, { color: colors.error }]}>{message}</Text>
  );
}

function UserBubble({ content }: { content: string }) {
  const { colors } = useBlogTheme();
  return (
    <View style={[styles.userBubble, { backgroundColor: colors.ink }]}>
      <Text
        selectable
        style={[styles.userText, { color: colors.paper }]}>
        {content}
      </Text>
    </View>
  );
}

function AssistantBubble({
  content,
  streaming = false,
}: {
  content: string;
  streaming?: boolean;
}) {
  const { colors } = useBlogTheme();
  return (
    <View
      style={[
        styles.assistantBubble,
        {
          backgroundColor: withAlpha(colors.paperAlt, 0.55),
          borderColor: withAlpha(colors.rule, 0.7),
        },
      ]}>
      {content.length === 0 ? (
        <Text
          style={[
            styles.assistantText,
            styles.typing,
            { color: colors.muted },
          ]}>
          ···
        </Text>
      ) : (
        <MarkdownContent content={content} streaming={streaming} />
      )}
    </View>
  );
}

function MessageRow({
  message,
  streaming = false,
}: {
  message: AiChatMessage;
  streaming?: boolean;
}) {
  const { colors } = useBlogTheme();
  const isUser = message.role === 'user';
  return (
    <View
      style={[
        styles.messageRow,
        isUser ? styles.messageRowUser : styles.messageRowAssistant,
      ]}>
      <Text
        style={[
          type.labelSmall,
          styles.roleLabel,
          {
            color: withAlpha(colors.muted, 0.75),
            marginLeft: isUser ? 0 : 2,
            marginRight: isUser ? 2 : 0,
          },
        ]}>
        {isUser ? '你' : 'AI'}
      </Text>
      {isUser ? (
        <UserBubble content={message.content} />
      ) : (
        <AssistantBubble content={message.content} streaming={streaming} />
      )}
    </View>
  );
}

function ActionButton({
  label,
  filled,
  onPress,
}: {
  label: string;
  filled: boolean;
  onPress?: () => void;
}) {
  const { colors } = useBlogTheme();
  const enabled = typeof onPress === 'function';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !enabled }}
      onPress={enabled ? onPress : undefined}
      style={({ pressed }) => [
        styles.actionOuter,
        { opacity: enabled ? (pressed ? 0.72 : 1) : 0.35 },
      ]}>
      <View
        style={[
          styles.actionInner,
          {
            backgroundColor: filled ? colors.ink : colors.paper,
            borderColor: filled ? colors.ink : withAlpha(colors.ink, 0.75),
          },
        ]}>
        <Text
          style={[
            styles.actionText,
            { color: filled ? colors.paper : colors.ink },
          ]}>
          {label}
        </Text>
      </View>
    </Pressable>
  );
}

export default function AiChatScreen() {
  const router = useRouter();
  const { colors } = useBlogTheme();
  const insets = useSafeAreaInsets();
  const messages = useAiChatStore((s) => s.messages);
  const streaming = useAiChatStore((s) => s.streaming);
  const error = useAiChatStore((s) => s.error);
  const sendMessage = useAiChatStore((s) => s.send);
  const stop = useAiChatStore((s) => s.stop);
  const clear = useAiChatStore((s) => s.clear);

  const [input, setInput] = useState('');
  const [focused, setFocused] = useState(false);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);

  const showEmpty = messages.length === 0 && error === null;
  const canSend = input.trim().length > 0;

  const scrollToEnd = () => {
    requestAnimationFrame(() => {
      scrollRef.current?.scrollToEnd({ animated: false });
    });
  };

  useEffect(() => {
    if (!showEmpty) scrollToEnd();
    // messages 每来一个增量都会换新数组；流式期间始终贴着底部（和 Flutter 端一致）
  }, [messages, error, showEmpty]);

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  const doSend = () => {
    const accepted = sendMessage(input);
    if (accepted) setInput('');
  };

  const doClear = () => {
    clear();
    setInput('');
    inputRef.current?.focus();
  };

  return (
    <Page edges={['top', 'bottom']}>
      <View>
        <View style={[styles.header, { backgroundColor: colors.paper }]}>
          <Pressable
            onPress={goBack}
            accessibilityRole="button"
            accessibilityLabel="返回"
            hitSlop={10}
            style={({ pressed }) => [styles.backButton, pressed && { opacity: 0.55 }]}>
            <Ionicons name="arrow-back" size={20} color={colors.ink} />
          </Pressable>
          <View style={styles.headerTitle}>
            <Text
              style={[
                type.labelSmall,
                { color: withAlpha(colors.muted, 0.72), fontSize: 10, letterSpacing: 1.4 },
              ]}>
              ASK AI
            </Text>
            <Text
              style={[
                type.titleMedium,
                styles.headerName,
                { color: colors.ink },
              ]}>
              AI 助手
            </Text>
          </View>
          {messages.length > 0 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="清空对话"
              onPress={doClear}
              hitSlop={8}
              style={({ pressed }) => [styles.clearButton, pressed && { opacity: 0.55 }]}>
              <Text style={[styles.clearText, { color: colors.muted }]}>清空</Text>
            </Pressable>
          ) : null}
        </View>
        <Rule />
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'web' ? undefined : 'padding'}
        // 安卓 edge-to-edge 下 RN 的 KAV 少算了一个底部安全区（实测输入栏还被压约 24dp），
        // 用底部 inset 补上；iOS 由系统键盘通知自带正确坐标，不加偏移。
        keyboardVerticalOffset={Platform.OS === 'android' ? insets.bottom : 0}>
        <View style={styles.flex}>
          {showEmpty ? (
            <ScrollView
              style={styles.flex}
              contentContainerStyle={styles.emptyContent}
              keyboardDismissMode="on-drag">
              <EmptyState />
            </ScrollView>
          ) : (
            <ScrollView
              ref={scrollRef}
              style={styles.flex}
              contentContainerStyle={styles.listContent}
              keyboardDismissMode="on-drag"
              onContentSizeChange={scrollToEnd}
              showsVerticalScrollIndicator={false}>
              {messages.map((message, index) => (
                <View
                  key={index}
                  style={
                    index < messages.length - 1 || error !== null
                      ? styles.itemSeparated
                      : undefined
                  }>
                  <MessageRow
                    message={message}
                    streaming={
                      streaming &&
                      message.role === 'assistant' &&
                      index === messages.length - 1
                    }
                  />
                </View>
              ))}
              {error !== null ? (
                <ErrorLine message={error || '出了点问题，稍后再试。'} />
              ) : null}
            </ScrollView>
          )}
        </View>

        <Rule />
        <View style={styles.composer}>
          <TextInput
            ref={inputRef}
            testID="ai-chat-input"
            accessibilityLabel="给 AI 助手发消息"
            value={input}
            onChangeText={setInput}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            multiline
            maxLength={AI_MAX_MESSAGE_LENGTH}
            placeholder="说点什么…"
            placeholderTextColor={withAlpha(colors.muted, 0.65)}
            underlineColorAndroid="transparent"
            returnKeyType="send"
            submitBehavior="submit"
            onSubmitEditing={doSend}
            style={[
              styles.input,
              {
                color: colors.ink,
                backgroundColor: colors.paper,
                borderColor: focused ? colors.accent : colors.rule,
                borderWidth: focused ? 1.5 : 1,
              },
            ]}
          />
          <View style={styles.composerGap} />
          {streaming ? (
            <ActionButton label="停止" filled={false} onPress={stop} />
          ) : (
            <ActionButton label="发送" filled onPress={canSend ? doSend : undefined} />
          )}
        </View>
        <Text style={[styles.disclaimer, { color: withAlpha(colors.muted, 0.7) }]}>
          内容由 AI 生成，仅供参考
        </Text>
      </KeyboardAvoidingView>
    </Page>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    paddingRight: 4,
  },
  backButton: {
    width: 46,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { flexDirection: 'row', alignItems: 'baseline' },
  headerName: { fontFamily: FONT, fontSize: 16, fontWeight: '700', marginLeft: 8 },
  clearButton: { marginLeft: 'auto', paddingHorizontal: 12, paddingVertical: 9, marginRight: 4 },
  clearText: { fontFamily: FONT, fontSize: 12.5 },
  emptyContent: { flexGrow: 1, padding: 14 },
  emptyWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  emptyLead: {
    fontFamily: FONT,
    fontSize: 14,
    lineHeight: 23.8,
    textAlign: 'center',
  },
  emptyNote: {
    fontFamily: FONT,
    fontSize: 12,
    lineHeight: 19.2,
    marginTop: 8,
    textAlign: 'center',
  },
  listContent: { padding: 14 },
  itemSeparated: { marginBottom: 12 },
  messageRow: { width: '100%' },
  messageRowUser: { alignItems: 'flex-end' },
  messageRowAssistant: { alignItems: 'flex-start' },
  roleLabel: { fontSize: 10, lineHeight: 16, letterSpacing: 1.4, marginBottom: 4 },
  userBubble: {
    maxWidth: '86%',
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 2,
  },
  userText: {
    fontFamily: FONT,
    fontSize: 14.5,
    lineHeight: 24.65,
  },
  assistantBubble: {
    width: '100%',
    paddingHorizontal: 11,
    paddingVertical: 9,
    borderWidth: 1,
    borderRadius: 2,
  },
  assistantText: {
    fontFamily: FONT,
    fontSize: 14.5,
    lineHeight: 25.375,
  },
  typing: { letterSpacing: 2, color: '#888888' },
  errorLine: {
    fontFamily: FONT,
    fontSize: 12.5,
    lineHeight: 20,
    textAlign: 'center',
    paddingVertical: 4,
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingLeft: 12,
    paddingRight: 12,
    paddingTop: 10,
  },
  input: {
    flex: 1,
    fontFamily: FONT,
    fontSize: 14.5,
    lineHeight: 21.025,
    borderRadius: 2,
    paddingHorizontal: 12,
    paddingVertical: 12,
    minHeight: 45.025,
    maxHeight: 108.1,
    textAlignVertical: 'top',
  },
  composerGap: { width: 8 },
  actionOuter: { borderRadius: 2 },
  actionInner: {
    minHeight: 46,
    minWidth: 56,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: 2,
  },
  actionText: { fontFamily: FONT, fontSize: 13.5, fontWeight: '600' },
  disclaimer: {
    fontFamily: FONT,
    fontSize: 10.5,
    textAlign: 'center',
    paddingLeft: 12,
    paddingRight: 12,
    paddingTop: 6,
    paddingBottom: 8,
  },
});
