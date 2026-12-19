/** 关于页：四段文案与 Flutter 端一致。 */
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { AiAssistantButton } from '@/components/ai-assistant-button';
import { Page, Rule, SectionHeader } from '@/components/ui';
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
          <View key={section.title}>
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
                  style={[styles.bulletDot, { backgroundColor: colors.muted }]}
                />
                <Text style={[type.bodyMedium, styles.bulletText, { color: colors.ink }]}>
                  {bullet}
                </Text>
              </View>
            ))}
          </View>
        ))}

        <View style={styles.footer}>
          <Rule />
          <Text style={[type.labelSmall, styles.note, { color: colors.muted }]}>
            {contactNote}
          </Text>
        </View>
      </ScrollView>
      <AiAssistantButton />
    </Page>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingTop: 24, paddingBottom: 40 },
  subtitle: { marginTop: 6 },
  paragraph: { marginBottom: 10 },
  bulletRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 7 },
  bulletDot: { width: 4, height: 4, marginTop: 9, marginRight: 8 },
  bulletText: { flex: 1, lineHeight: 22.4 },
  footer: { marginTop: 12 },
  note: { marginTop: 12 },
});
