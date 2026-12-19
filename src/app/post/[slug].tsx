/**
 * 文章详情：题图 3:2 → 分类/日期/时长 → 标题、摘要、标签 → 细线 → 正文段落 → 评论。
 * 版式照 Flutter 已验收的 detail_page.dart；正文用构建期生成的纯文本段落（和 Flutter 同源）。
 */
import { useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { AiAssistantButton } from '@/components/ai-assistant-button';
import { CommentSection } from '@/components/comment-section';
import { Cover } from '@/components/cover';
import { AppBar, Page, Rule } from '@/components/ui';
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
          <Text style={[type.bodyMedium, { color: colors.muted }]}>
            没有找到这篇文章。
          </Text>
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
        <View style={styles.cover}>
          <Cover
            source={post.cover}
            style={styles.coverImage}
            accessibilityLabel={post.title}
          />
        </View>
        <View style={styles.body}>
          <Text style={[type.labelSmall, { color: colors.accent }]}>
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

          <View style={styles.ruleTop}>
            <Rule thickness={1.5} />
          </View>

          <View style={styles.article}>
            {post.paragraphs.map((paragraph, index) => (
              <Text
                key={index}
                style={[type.bodyMedium, styles.paragraph, { color: colors.ink }]}>
                {paragraph}
              </Text>
            ))}
          </View>

          <Rule />
          <View style={styles.comments}>
            <CommentSection postSlug={post.slug} />
          </View>
        </View>
      </ScrollView>
      <AiAssistantButton />
    </Page>
  );
}

const styles = StyleSheet.create({
  missing: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  scroll: { paddingBottom: 48 },
  cover: { width: '100%', aspectRatio: 3 / 2 },
  coverImage: { width: '100%', height: '100%' },
  body: { paddingHorizontal: 20, paddingTop: 20 },
  title: { marginTop: 10 },
  summary: { marginTop: 12 },
  tags: { marginTop: 10 },
  ruleTop: { marginTop: 18 },
  article: { marginTop: 18 },
  paragraph: { marginBottom: 16 },
  comments: { marginTop: 14 },
});
