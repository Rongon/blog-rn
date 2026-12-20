/**
 * 首页：题目/副标题与题图收进一张主卡片，下面依次是最近写的、做过的项目和风景图片。
 * 只改展示层为卡片式；所有文案、图片来源、入口与功能保持不变，内容全部来自本地打包数据。
 */
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { AiAssistantButton } from '@/components/ai-assistant-button';
import { Cover } from '@/components/cover';
import { PostCard } from '@/components/post-card';
import { Card, Page, SectionHeader } from '@/components/ui';
import { posts } from '@/data/content';
import {
  galleryAlts,
  galleryImages,
  heroCaption,
  heroImage,
  heroSubtitle,
  heroTitle,
  projects,
} from '@/data/site';
import { useBlogTheme } from '@/theme/theme';
import { cardShadow, type } from '@/theme/tokens';

const RECENT_COUNT = 8;

export default function HomeScreen() {
  const router = useRouter();
  const { colors, scheme } = useBlogTheme();
  const { width } = useWindowDimensions();
  const contentWidth = Math.min(width, 860);
  const galleryGap = 8;
  // 外层 16 + 卡片内边距 12 + 卡片左右边框 1：都要从可用宽度里扣掉，否则第三列会被挤到下一行。
  const gallerySize = Math.floor(
    (contentWidth - 32 - 24 - 2 - galleryGap * 2) / 3,
  );
  const recent = posts.slice(0, RECENT_COUNT);

  return (
    <Page>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>
        <Card padded={false} style={styles.heroCard}>
          <View style={styles.heroText}>
            <Text style={[type.display, { color: colors.ink }]}>{heroTitle}</Text>
            <Text style={[type.bodyMedium, styles.heroSubtitle, { color: colors.muted }]}>
              {heroSubtitle}
            </Text>
          </View>
          {/*
            react-native-web 的 Image 会按源图固有比例忽略 style.aspectRatio，
            所以比例放在外层 View 上，图片只负责填满（真机两端同样有效）。
          */}
          <View style={[styles.heroImageFrame, { backgroundColor: colors.paperAlt }]}>
            <View style={styles.heroImage}>
              <Cover
                source={heroImage}
                style={styles.heroImageFill}
                accessibilityLabel="题图：海岸线"
              />
            </View>
          </View>
          <Text style={[type.labelSmall, styles.caption, { color: colors.muted }]}>
            {heroCaption}
          </Text>
        </Card>

        <View style={styles.section}>
          <SectionHeader
            title="最近写的"
            trailing={
              <Pressable
                onPress={() => router.navigate('/articles')}
                hitSlop={10}
                style={({ pressed }) => (pressed ? { opacity: 0.6 } : null)}>
                <Text style={[type.labelSmall, styles.trailingLink, { color: colors.accentWarm }]}>
                  全部文章 →
                </Text>
              </Pressable>
            }
          />
          <View style={styles.listTop}>
            {recent.map((post) => (
              <PostCard key={post.slug} post={post} />
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <SectionHeader
            title="做过的项目"
            trailing={
              <Pressable
                onPress={() => router.navigate('/projects')}
                hitSlop={10}
                style={({ pressed }) => (pressed ? { opacity: 0.6 } : null)}>
                <Text style={[type.labelSmall, styles.trailingLink, { color: colors.accentWarm }]}>
                  全部项目 →
                </Text>
              </Pressable>
            }
          />
          {projects.map((project) => (
            <Pressable
              key={project.slug}
              accessibilityRole="button"
              onPress={() => router.push(`/project/${project.slug}`)}
              style={({ pressed }) => [
                styles.projectCard,
                { backgroundColor: colors.card, borderColor: colors.cardBorder },
                cardShadow(scheme),
                pressed && { opacity: 0.82 },
              ]}>
              <View style={[styles.metaPill, { backgroundColor: colors.tagBg }]}>
                <Text style={[type.labelSmall, styles.metaText, { color: colors.tagInk }]}>
                  {project.meta}
                </Text>
              </View>
              <Text style={[type.titleLarge, styles.projectTitle, { color: colors.ink }]}>
                {project.title}
              </Text>
              <Text style={[type.bodyMedium, styles.projectDesc, { color: colors.muted }]}>
                {project.description}
              </Text>
              <View style={styles.chipsWrap}>
                {project.stack.map((tech) => (
                  <View
                    key={tech}
                    style={[styles.chip, { backgroundColor: colors.tagBg }]}>
                    <Text style={[type.labelSmall, { color: colors.tagInk }]}>{tech}</Text>
                  </View>
                ))}
              </View>
              <Text style={[type.labelSmall, styles.detailLink, { color: colors.accentWarm }]}>
                看细节 →
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.section}>
          <SectionHeader title="风景图片" />
          <Card padded={false} style={styles.galleryCard}>
            <View style={styles.gallery}>
              {galleryImages.map((src, index) => (
                <View
                  key={src}
                  style={[
                    styles.galleryItem,
                    {
                      width: gallerySize,
                      height: gallerySize,
                      backgroundColor: colors.paperAlt,
                    },
                  ]}>
                  <Cover
                    source={src}
                    style={styles.galleryImage}
                    accessibilityLabel={galleryAlts[index] ?? `风景照片 ${index + 1}`}
                  />
                </View>
              ))}
            </View>
          </Card>
        </View>
      </ScrollView>
      <AiAssistantButton />
    </Page>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 40 },
  heroCard: { paddingBottom: 2 },
  heroText: { paddingHorizontal: 20, paddingTop: 22 },
  heroSubtitle: { marginTop: 12 },
  heroImageFrame: { marginHorizontal: 14, marginTop: 16, borderRadius: 16, overflow: 'hidden' },
  heroImage: { width: '100%', aspectRatio: 1.9 },
  heroImageFill: { width: '100%', height: '100%', borderRadius: 0 },
  caption: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 14 },
  section: { marginTop: 22 },
  trailingLink: { fontWeight: '600' },
  listTop: { marginTop: 6, gap: 14 },
  projectCard: { marginTop: 10, borderRadius: 22, borderWidth: 1, padding: 20 },
  metaPill: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  metaText: { letterSpacing: 0.3 },
  projectTitle: { marginTop: 10 },
  projectDesc: { marginTop: 8, lineHeight: 23 },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  chip: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 },
  detailLink: { marginTop: 14, fontWeight: '600' },
  galleryCard: { marginTop: 12, padding: 12 },
  gallery: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  galleryItem: { borderRadius: 14, overflow: 'hidden' },
  galleryImage: { width: '100%', height: '100%' },
});
