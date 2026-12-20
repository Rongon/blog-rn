/** 项目详情：对应 Web 端 /projects/:slug；展示层改成标题卡、内容卡和说明卡，文案不变。 */
import { useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { AiAssistantButton } from '@/components/ai-assistant-button';
import { AppBar, Card, Page } from '@/components/ui';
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
          <Card style={styles.missingCard}>
            <Text style={[type.bodyMedium, { color: colors.muted }]}>
              没有找到这个项目。
            </Text>
          </Card>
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
        <Card style={styles.heroCard}>
          <View style={[styles.metaPill, { backgroundColor: colors.tagBg }]}>
            <Text style={[type.labelSmall, { color: colors.tagInk }]}>{project.meta}</Text>
          </View>
          <Text style={[type.display, styles.title, { color: colors.ink }]}>
            {project.title}
          </Text>
          <Text style={[type.bodyMedium, styles.description, { color: colors.ink }]}>
            {project.description}
          </Text>
        </Card>

        <Card style={styles.detailCard}>
          <Text style={[type.titleMedium, styles.heading, { color: colors.ink }]}>做了什么</Text>
          {project.highlights.map((item) => (
            <View key={item} style={styles.bulletRow}>
              <View style={[styles.bulletDot, { backgroundColor: colors.accentWarm }]} />
              <Text style={[type.bodySmall, styles.bulletText, { color: colors.ink }]}>
                {item}
              </Text>
            </View>
          ))}

          <Text
            style={[type.titleMedium, styles.heading, styles.stackHeading, { color: colors.ink }]}>
            技术栈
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
        </Card>

        <Card style={styles.noteCard}>
          <Text style={[type.bodySmall, styles.note, { color: colors.muted }]}>
            {projectDetailNote}
          </Text>
        </Card>
      </ScrollView>
      <AiAssistantButton />
    </Page>
  );
}

const styles = StyleSheet.create({
  missing: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16 },
  missingCard: { alignSelf: 'stretch', alignItems: 'center', paddingVertical: 28 },
  content: { paddingHorizontal: 16, paddingTop: 4, paddingBottom: 48 },
  heroCard: { marginTop: 4 },
  metaPill: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  title: { marginTop: 10 },
  description: { marginTop: 14, lineHeight: 24 },
  detailCard: { marginTop: 14 },
  heading: { fontSize: 16, lineHeight: 24, fontWeight: '700', marginBottom: 8 },
  stackHeading: { marginTop: 18 },
  bulletRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 8 },
  bulletDot: { width: 5, height: 5, borderRadius: 3, marginTop: 9, marginRight: 10 },
  bulletText: { flex: 1, fontSize: 13, lineHeight: 21 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  chip: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 },
  noteCard: { marginTop: 14, padding: 16 },
  note: { lineHeight: 20.4 },
});
