/**
 * 文章详情：卡片式展示——封面与标题信息一张卡、正文一张卡、评论一张卡。
 * 文案、段落、评论逻辑与已验收版完全一致，只调整容器、圆角、配色和间距。
 */
import { useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { AiAssistantButton } from '@/components/ai-assistant-button';
import { CommentSection } from '@/components/comment-section';
import { Cover } from '@/components/cover';
import { AppBar, Card, Page } from '@/components/ui';
import { findPost, formatPostDate } from '@/data/content';
import { useBlogTheme } from '@/theme/theme';
import { type } from '@/theme/tokens';

export default function PostDetailScreen() {
  const params = useLocalSearchParams<{ slug?: string | string[] }>();
  const slug = Array.isArray(params.slug) ? params.slug[0] : params.slug;
  const post = findPost(slug);
  const { colors } = useBlogTheme();

  if (!post) {
    return (
      <Page edges={['top', 'bottom']}>
        <AppBar title="文章" />
        <View style={styles.missing}>
          <Card style={styles.missingCard}>
            <Text style={[type.bodyMedium, { color: colors.muted }]}>
              没有找到这篇文章。
            </Text>
          </Card>
        </View>
      </Page>
    );
  }

  return (
    <Page edges={['top', 'bottom']}>
      <AppBar title="文章" />
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled">
        <Card padded={false} style={styles.headCard}>
          <View style={[styles.cover, { backgroundColor: colors.paperAlt }]}>
            <Cover
              source={post.cover}
              style={styles.coverImage}
              accessibilityLabel={post.title}
            />
          </View>
          <View style={styles.body}>
            <Text style={[type.labelSmall, styles.meta, { color: colors.accentWarm }]}>
              {`${post.category} · ${formatPostDate(post.date)} · ${post.readingMinutes} 分钟`}
            </Text>
            <Text style={[type.display, styles.title, { color: colors.ink }]}>
              {post.title}
            </Text>
            <Text style={[type.bodyMedium, styles.summary, { color: colors.muted }]}>
              {post.summary}
            </Text>
            {post.tags.length > 0 ? (
              <Text style={[type.labelSmall, styles.tags, { color: colors.muted }]}>
                {post.tags.join('  ·  ')}
              </Text>
            ) : null}
          </View>
        </Card>

        <Card style={styles.articleCard}>
          {post.paragraphs.map((paragraph, index) => (
            <Text
              key={index}
              style={[type.bodyMedium, styles.paragraph, { color: colors.ink }]}>
              {paragraph}
            </Text>
          ))}
        </Card>

        <Card style={styles.commentsCard}>
          <CommentSection postSlug={post.slug} />
        </Card>
      </ScrollView>
      <AiAssistantButton />
    </Page>
  );
}

const styles = StyleSheet.create({
  missing: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16 },
  missingCard: { alignSelf: 'stretch', alignItems: 'center', paddingVertical: 28 },
  scroll: { paddingHorizontal: 16, paddingBottom: 48 },
  headCard: { marginTop: 4 },
  cover: {
    width: '100%',
    aspectRatio: 3 / 2,
    overflow: 'hidden',
    borderTopLeftRadius: 21,
    borderTopRightRadius: 21,
  },
  coverImage: { width: '100%', height: '100%' },
  body: { paddingHorizontal: 20, paddingTop: 18, paddingBottom: 20 },
  meta: { letterSpacing: 0.3 },
  title: { marginTop: 10 },
  summary: { marginTop: 12 },
  tags: { marginTop: 10 },
  articleCard: { marginTop: 14 },
  paragraph: { marginBottom: 16 },
  commentsCard: { marginTop: 14 },
});
