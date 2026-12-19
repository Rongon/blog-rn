/**
 * 首页：版式照 Flutter 端（已验收）：大标语 → 海岸题图 → 最近写的 → 做过的项目 → 风景九宫格。
 * 内容全部来自本地打包的文章数据，断网也能看。
 */
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { AiAssistantButton } from '@/components/ai-assistant-button';
import { Cover } from '@/components/cover';
import { PostCard } from '@/components/post-card';
import { Page, Rule, SectionHeader } from '@/components/ui';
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
import { type } from '@/theme/tokens';

const RECENT_COUNT = 8;

export default function HomeScreen() {
  const router = useRouter();
  const { colors } = useBlogTheme();
  const { width } = useWindowDimensions();
  const contentWidth = Math.min(width, 860);
  const galleryGap = 6;
  const gallerySize = Math.floor((contentWidth - 40 - galleryGap * 2) / 3);
  const recent = posts.slice(0, RECENT_COUNT);

  return (
    <Page>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>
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
        <View style={styles.heroImage}>
          <Cover
            source={heroImage}
            style={styles.heroImageFill}
            accessibilityLabel="题图：海岸线"
          />
        </View>
        <Text style={[type.labelSmall, styles.caption, { color: colors.muted }]}>{heroCaption}</Text>

        <View style={styles.section}>
          <SectionHeader
            title="最近写的"
            trailing={
              <Pressable onPress={() => router.navigate('/articles')} hitSlop={10}>
                <Text style={[type.labelSmall, { color: colors.muted }]}>全部文章 →</Text>
              </Pressable>
            }
          />
          <View style={styles.listTop}>
            {recent.map((post, index) => (
              <View key={post.slug}>
                {index > 0 ? <Rule style={{ backgroundColor: colors.rule }} /> : null}
                <PostCard post={post} />
              </View>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <SectionHeader
            title="做过的项目"
            trailing={
              <Pressable onPress={() => router.navigate('/projects')} hitSlop={10}>
                <Text style={[type.labelSmall, { color: colors.muted }]}>全部项目 →</Text>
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
                { borderTopColor: colors.rule, opacity: pressed ? 0.72 : 1 },
              ]}>
              <Text style={[type.labelSmall, { color: colors.accent }]}>{project.meta}</Text>
              <Text style={[type.titleLarge, styles.projectTitle, { color: colors.ink }]}>
                {project.title}
              </Text>
              <Text style={[type.bodySmall, styles.projectDesc, { color: colors.muted }]}>
                {project.description}
              </Text>
              <View style={styles.chipsWrap}>
                {project.stack.map((tech) => (
                  <View
                    key={tech}
                    style={[
                      styles.chip,
                      { backgroundColor: colors.paperAlt, borderColor: colors.rule },
                    ]}>
                    <Text style={[type.labelSmall, { color: colors.muted }]}>{tech}</Text>
                  </View>
                ))}
              </View>
              <Text style={[type.labelSmall, styles.detailLink, { color: colors.accent }]}>
                看细节 →
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.section}>
          <SectionHeader title="风景图片" />
          <View style={[styles.gallery, styles.galleryWrap, { gap: galleryGap, rowGap: galleryGap }]}>
            {galleryImages.map((src, index) => (
              <Cover
                key={src}
                source={src}
                style={{ width: gallerySize, height: gallerySize }}
                accessibilityLabel={galleryAlts[index] ?? `风景照片 ${index + 1}`}
              />
            ))}
          </View>
        </View>
      </ScrollView>
      <AiAssistantButton />
    </Page>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { paddingBottom: 36 },
  heroText: { paddingHorizontal: 20, paddingTop: 28 },
  heroSubtitle: { marginTop: 12 },
  heroImage: { width: '100%', aspectRatio: 2, marginTop: 20, overflow: 'hidden' },
  heroImageFill: { width: '100%', height: '100%', borderRadius: 0 },
  caption: { paddingHorizontal: 20, paddingTop: 8 },
  section: { paddingHorizontal: 20, marginTop: 18 },
  listTop: { marginTop: 4 },
  projectCard: { borderTopWidth: StyleSheet.hairlineWidth, paddingVertical: 18 },
  projectTitle: { marginTop: 6 },
  projectDesc: { marginTop: 8, lineHeight: 19.2 },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  chip: { paddingHorizontal: 8, paddingVertical: 3, borderWidth: StyleSheet.hairlineWidth },
  detailLink: { marginTop: 10 },
  gallery: { marginTop: 14 },
  galleryWrap: { flexDirection: 'row', flexWrap: 'wrap' },
});
