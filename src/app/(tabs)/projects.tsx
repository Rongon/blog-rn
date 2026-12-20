/** 项目页：列表 + 详情。卡片式展示；文案、数据与入口保持不变。 */
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AiAssistantButton } from '@/components/ai-assistant-button';
import { Page } from '@/components/ui';
import { projects } from '@/data/site';
import { useBlogTheme } from '@/theme/theme';
import { cardShadow, type } from '@/theme/tokens';

export default function ProjectsScreen() {
  const router = useRouter();
  const { colors, scheme } = useBlogTheme();

  return (
    <Page>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>
        <Text style={[type.pageTitle, { color: colors.ink }]}>项目</Text>
        <Text style={[type.labelSmall, styles.subtitle, { color: colors.muted }]}>
          做过的、以及正在做的
        </Text>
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
              <Text style={[type.labelSmall, { color: colors.tagInk }]}>{project.meta}</Text>
            </View>
            <Text style={[type.titleLarge, styles.title, { color: colors.ink }]}>
              {project.title}
            </Text>
            <Text style={[type.bodyMedium, styles.description, { color: colors.ink }]}>
              {project.description}
            </Text>
            <View style={styles.chips}>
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
      </ScrollView>
      <AiAssistantButton />
    </Page>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 16, paddingTop: 20, paddingBottom: 40 },
  subtitle: { marginTop: 6 },
  projectCard: { marginTop: 18, borderRadius: 22, borderWidth: 1, padding: 20 },
  metaPill: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  title: { marginTop: 10 },
  description: { marginTop: 10, lineHeight: 24 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  chip: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 },
  detailLink: { marginTop: 14, fontWeight: '600' },
});
