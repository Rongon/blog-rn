/** 关于页：四段文案与已验收版一致；每段装进独立卡片，文案本身未改。 */
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { AiAssistantButton } from '@/components/ai-assistant-button';
import { Card, Page, SectionHeader } from '@/components/ui';
import { aboutSections, contactNote } from '@/data/site';
import { useBlogTheme } from '@/theme/theme';
import { type } from '@/theme/tokens';

export default function AboutScreen() {
  const { colors } = useBlogTheme();

  return (
    <Page>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>
        <Text style={[type.pageTitle, { color: colors.ink }]}>关于</Text>
        <Text style={[type.labelSmall, styles.subtitle, { color: colors.muted }]}>
          大前端 · 中后台系统 · 性能实验
        </Text>

        {aboutSections.map((section) => (
          <Card key={section.title} style={styles.sectionCard}>
            <SectionHeader title={section.title} />
            {section.paragraphs.map((paragraph) => (
              <Text
                key={paragraph}
                style={[type.bodyMedium, styles.paragraph, { color: colors.ink }]}>
                {paragraph}
              </Text>
            ))}
            {section.bullets.map((bullet) => (
              <View key={bullet} style={styles.bulletRow}>
                <View
                  style={[styles.bulletDot, { backgroundColor: colors.accentWarm }]}
                />
                <Text style={[type.bodyMedium, styles.bulletText, { color: colors.ink }]}>
                  {bullet}
                </Text>
              </View>
            ))}
          </Card>
        ))}

        <Card style={styles.footer}>
          <Text style={[type.labelSmall, styles.note, { color: colors.muted }]}>
            {contactNote}
          </Text>
        </Card>
      </ScrollView>
      <AiAssistantButton />
    </Page>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 16, paddingTop: 20, paddingBottom: 40 },
  subtitle: { marginTop: 6 },
  sectionCard: { marginTop: 14 },
  paragraph: { marginBottom: 10 },
  bulletRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 8 },
  bulletDot: { width: 5, height: 5, borderRadius: 3, marginTop: 9, marginRight: 10 },
  bulletText: { flex: 1, lineHeight: 23 },
  footer: { marginTop: 14, padding: 16 },
  note: { lineHeight: 19 },
});
