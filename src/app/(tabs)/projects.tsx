/** 项目页：列表 + 详情。目前只有一个项目，列表先立好，后面加了直接往里放。 */
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AiAssistantButton } from '@/components/ai-assistant-button';
import { Page, SectionHeader } from '@/components/ui';
import { projects } from '@/data/site';
import { useBlogTheme } from '@/theme/theme';
import { type } from '@/theme/tokens';

export default function ProjectsScreen() {
  const router = useRouter();
  const { colors } = useBlogTheme();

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
            style={({ pressed }) => ({ opacity: pressed ? 0.72 : 1 })}>
            <SectionHeader title={project.title} />
            <Text style={[type.labelSmall, { color: colors.accent }]}>{project.meta}</Text>
            <Text style={[type.bodyMedium, styles.description, { color: colors.ink }]}>
              {project.description}
            </Text>
            <View style={styles.chips}>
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
      </ScrollView>
      <AiAssistantButton />
    </Page>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingTop: 24, paddingBottom: 40 },
  subtitle: { marginTop: 6 },
  description: { marginTop: 10 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  chip: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderWidth: StyleSheet.hairlineWidth,
  },
  detailLink: { marginTop: 12 },
});
