import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Cover } from '@/components/cover';
import { formatPostDate, type Post } from '@/data/content';
import { useBlogTheme } from '@/theme/theme';
import { type } from '@/theme/tokens';

interface PostCardProps {
  post: Post;
  /** 首页传一个切 Tab 的回调也行；默认直接进详情。 */
  onPress?: () => void;
  compact?: boolean;
}

/**
 * 列表卡片：左文右图，封面 3:2（120×80）。
 * 字号、间距照 Flutter `post_card.dart`。
 */
export function PostCard({ post, onPress, compact = false }: PostCardProps) {
  const { colors } = useBlogTheme();
  const router = useRouter();
  const open = onPress ?? (() => router.push(`/post/${post.slug}`));
  return (
    <Pressable
      onPress={open}
      accessibilityRole="button"
      accessibilityLabel={`${post.title}，${post.category}，${post.readingMinutes} 分钟`}
      style={({ pressed }) => [styles.row, pressed && { opacity: 0.68 }]}>
      <View style={styles.left}>
        <View style={styles.metaRow}>
          <Text style={[type.labelSmall, { color: colors.accent }]}>{post.category}</Text>
          <Text
            style={[type.labelSmall, styles.date, { color: colors.muted }]}
            numberOfLines={1}>
            {`${formatPostDate(post.date)} · ${post.readingMinutes} 分钟`}
          </Text>
        </View>
        <Text
          style={[type.titleLarge, styles.title, { color: colors.ink }]}
          numberOfLines={compact ? 2 : 3}>
          {post.title}
        </Text>
        <Text
          style={[type.bodySmall, styles.summary, { color: colors.muted }]}
          numberOfLines={3}>
          {post.summary}
        </Text>
        {post.tags.length > 0 ? (
          <Text
            style={[type.labelSmall, styles.tags, { color: colors.muted }]}
            numberOfLines={1}>
            {post.tags.join('  ·  ')}
          </Text>
        ) : null}
      </View>
      <Cover
        source={post.cover}
        style={styles.cover}
        accessibilityLabel={`${post.title} 封面`}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', paddingVertical: 16 },
  left: { flex: 1, minWidth: 0 },
  metaRow: { flexDirection: 'row', alignItems: 'center' },
  date: { marginLeft: 8, flexShrink: 1 },
  title: { marginTop: 6, fontWeight: '700' },
  summary: { marginTop: 6, lineHeight: 19.2 },
  tags: { marginTop: 8 },
  cover: { width: 120, height: 80, marginLeft: 12, backgroundColor: '#00000000' },
});
