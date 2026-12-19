/** 项目详情：对应 Web 端 /projects/:slug，版式照 Flutter 端。 */
import { useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { AiAssistantButton } from '@/components/ai-assistant-button';
import { AppBar, Page, Rule } from '@/components/ui';
import { findProject, projectDetailNote } from '@/data/site';
import { useBlogTheme } from '@/theme/theme';
import { type } from '@/theme/tokens';

export default function ProjectDetailScreen() {
  const params = useLocalSearchParams<{ slug?: string | string[] }>();
  const slug = Array.isArray(params.slug) ? params.slug[0] : params.slug;
  const project = findProject(slug);
  const { colors } = useBlogTheme();

  if (!project) {
    return (
      <Page edges={['top', 'bottom']}>
        <AppBar title="项目" />
        <View style={styles.missing}>
          <Text style={[type.bodyMedium, { color: colors.muted }]}>
            没有找到这个项目。
          </Text>
        </View>
      </Page>
    );
  }

  return (
    <Page edges={['top', 'bottom']}>
      <AppBar title="项目" />
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>
        <Text style={[type.labelSmall, { color: colors.accent }]}>{project.meta}</Text>
        <Text style={[type.display, styles.title, { color: colors.ink }]}>
          {project.title}
        </Text>
        <Text style={[type.bodyMedium, styles.description, { color: colors.ink }]}>
          {project.description}
        </Text>

        <Text style={[type.titleMedium, styles.heading, { color: colors.ink }]}>做了什么</Text>
        {project.highlights.map((item) => (
          <View key={item} style={styles.bulletRow}>
            <View style={[styles.bulletDot, { backgroundColor: colors.ink }]} />
            <Text style={[type.bodySmall, styles.bulletText, { color: colors.ink }]}>
              {item}
            </Text>
          </View>
        ))}

        <Text style={[type.titleMedium, styles.heading, styles.stackHeading, { color: colors.ink }]}>
          技术栈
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

        <View style={styles.footer}>
          <Rule />
          <Text style={[type.bodySmall, styles.note, { color: colors.muted }]}>
            {projectDetailNote}
          </Text>
        </View>
      </ScrollView>
      <AiAssistantButton />
    </Page>
  );
}

const styles = StyleSheet.create({
  missing: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  content: { paddingHorizontal: 20, paddingTop: 24, paddingBottom: 48 },
  title: { marginTop: 8 },
  description: { marginTop: 14 },
  heading: { marginTop: 20, fontSize: 14, lineHeight: 21 },
  stackHeading: { marginTop: 18 },
  bulletRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 8 },
  bulletDot: { width: 4, height: 4, marginTop: 8, marginRight: 8 },
  bulletText: { flex: 1, lineHeight: 19.2 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  chip: { paddingHorizontal: 8, paddingVertical: 3, borderWidth: 1 },
  footer: { marginTop: 24 },
  note: { marginTop: 12, lineHeight: 20.4 },
});
