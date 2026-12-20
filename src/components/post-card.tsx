import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Cover } from '@/components/cover';
import { formatPostDate, type Post } from '@/data/content';
import { useBlogTheme } from '@/theme/theme';
import { cardShadow, type } from '@/theme/tokens';

interface PostCardProps {
  post: Post;
  /** 传一个自定义点击回调；默认直接进详情。 */
  onPress?: () => void;
  compact?: boolean;
}

/**
 * 列表卡片：圆角封面通栏压在暖白卡片顶部，下面是分类胶囊、标题、摘要和标签。
 * 文案与链接规则保持原样，只改变展示层。
 */
export function PostCard({ post, onPress, compact = false }: PostCardProps) {
  const { colors, scheme } = useBlogTheme();
  const router = useRouter();
  const open = onPress ?? (() => router.push(`/post/${post.slug}`));
  return (
    <Pressable
      onPress={open}
      accessibilityRole="button"
      accessibilityLabel={`${post.title}，${post.category}，${post.readingMinutes} 分钟`}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: colors.card, borderColor: colors.cardBorder },
        cardShadow(scheme),
        pressed && { opacity: 0.82 },
      ]}>
      <View style={[styles.coverWrap, { backgroundColor: colors.paperAlt }]}>
        <Cover
          source={post.cover}
          style={styles.cover}
          accessibilityLabel={`${post.title} 封面`}
        />
      </View>
      <View style={styles.body}>
        <View style={styles.metaRow}>
          <View style={[styles.categoryPill, { backgroundColor: colors.tagBg }]}>
            <Text style={[type.labelSmall, styles.categoryText, { color: colors.tagInk }]}>
              {post.category}
            </Text>
          </View>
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
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 22, borderWidth: 1 },
  coverWrap: {
    width: '100%',
    aspectRatio: 1.9,
    overflow: 'hidden',
    borderTopLeftRadius: 21,
    borderTopRightRadius: 21,
  },
  cover: { width: '100%', height: '100%' },
  body: { paddingHorizontal: 18, paddingTop: 16, paddingBottom: 18 },
  metaRow: { flexDirection: 'row', alignItems: 'center' },
  categoryPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  categoryText: { letterSpacing: 0.4 },
  date: { marginLeft: 'auto', paddingLeft: 10, flexShrink: 1, textAlign: 'right' },
  title: { marginTop: 10, fontSize: 21, lineHeight: 28, fontWeight: '700' },
  summary: { marginTop: 8, fontSize: 13.5, lineHeight: 21.6 },
  tags: { marginTop: 12, letterSpacing: 0.2 },
});
