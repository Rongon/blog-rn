/**
 * 文章列表：搜索（300ms 防抖）+ 分类 + 标签 + 分页（每页 8 篇）。
 * 交互与筛选规则照 Flutter 已验收版；展示层改为圆角卡片风格，文案与行为不变。
 */
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { PostCard } from '@/components/post-card';
import { AiAssistantButton } from '@/components/ai-assistant-button';
import { Card, Page } from '@/components/ui';
import {
  CATEGORY_FILTERS,
  emptyQuery,
  hasFilter,
  queryPosts,
  tags,
  type FeedQuery,
} from '@/data/content';
import { siteSubtitle } from '@/data/site';
import { useBlogTheme } from '@/theme/theme';
import { FONT, type } from '@/theme/tokens';

export default function ArticlesScreen() {
  const { colors } = useBlogTheme();
  const [text, setText] = useState('');
  const [focused, setFocused] = useState(false);
  const [query, setQuery] = useState<FeedQuery>(emptyQuery);
  const [page, setPage] = useState(1);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const data = queryPosts(query, page);
  const currentPage = data.page;

  const applyKeyword = (value: string) => {
    setQuery((q) => ({ ...q, keyword: value.trim() }));
    setPage(1);
  };

  const onChangeText = (value: string) => {
    setText(value);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => applyKeyword(value), 300);
  };

  const clearSearch = () => {
    if (timer.current) clearTimeout(timer.current);
    setText('');
    setQuery((q) => ({ ...q, keyword: '' }));
    setPage(1);
  };

  const clearAll = () => {
    if (timer.current) clearTimeout(timer.current);
    setText('');
    setQuery(emptyQuery);
    setPage(1);
  };

  const selectCategory = (slug: string | null) => {
    setQuery((q) => ({ ...q, category: slug }));
    setPage(1);
  };

  const toggleTag = (name: string) => {
    setQuery((q) => ({ ...q, tag: q.tag === name ? null : name }));
    setPage(1);
  };

  return (
    <Page>
      <View style={styles.header}>
        <Text style={[type.pageTitle, { color: colors.ink }]}>技术博客</Text>
        <Text style={[type.labelSmall, styles.subtitle, { color: colors.muted }]}>
          {siteSubtitle}
        </Text>
      </View>

      <View
        style={[
          styles.search,
          {
            backgroundColor: colors.card,
            borderColor: focused ? colors.accentWarm : colors.cardBorder,
            borderWidth: focused ? 1.4 : 1,
          },
        ]}>
        <Ionicons name="search" size={18} color={colors.muted} style={styles.searchIcon} />
        <TextInput
          value={text}
          onChangeText={onChangeText}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onSubmitEditing={() => {
            if (timer.current) clearTimeout(timer.current);
            applyKeyword(text);
          }}
          placeholder="搜标题、摘要或标签…"
          placeholderTextColor={colors.muted}
          selectionColor={colors.accentWarm}
          returnKeyType="search"
          autoCorrect={false}
          autoCapitalize="none"
          accessibilityLabel="搜索文章"
          style={[styles.searchInput, { color: colors.ink }]}
        />
        {text.length > 0 ? (
          <Pressable
            onPress={clearSearch}
            accessibilityRole="button"
            accessibilityLabel="清空搜索"
            hitSlop={8}
            style={styles.searchClear}>
            <Ionicons name="close" size={16} color={colors.muted} />
          </Pressable>
        ) : null}
      </View>

      <View style={styles.categories}>
        {CATEGORY_FILTERS.map((category) => {
          const selected = query.category === category.slug;
          return (
            <Pressable
              key={category.slug ?? 'all'}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => selectCategory(category.slug)}
              style={[
                styles.chip,
                {
                  backgroundColor: selected ? colors.ink : colors.card,
                  borderColor: selected ? colors.ink : colors.cardBorder,
                },
              ]}>
              <Text
                style={[
                  styles.categoryText,
                  { color: selected ? colors.paper : colors.ink },
                ]}>
                {category.name}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.tagsRow}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.tagsContent}>
          {tags.map((tag) => {
            const selected = query.tag === tag.name;
            return (
              <Pressable
                key={tag.name}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => toggleTag(tag.name)}
                style={[
                  styles.chip,
                  styles.tagChip,
                  {
                    backgroundColor: selected ? colors.ink : colors.tagBg,
                    borderColor: selected ? colors.ink : colors.tagBg,
                  },
                ]}>
                <Text
                  style={[
                    type.labelSmall,
                    { color: selected ? colors.paper : colors.tagInk },
                  ]}>
                  {tag.name} {tag.postCount}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView
        style={styles.list}
        contentContainerStyle={styles.listContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <View style={styles.countRow}>
          <Text style={[type.labelSmall, { color: colors.muted }]}>{`共 ${data.total} 篇`}</Text>
          {hasFilter(query) ? (
            <Pressable onPress={clearAll} hitSlop={8} accessibilityRole="button">
              <Text style={[type.labelMedium, styles.clearAll, { color: colors.accentWarm }]}>
                清除全部筛选
              </Text>
            </Pressable>
          ) : null}
        </View>

        {data.items.length === 0 ? (
          <Card style={styles.empty}>
            <Text style={[type.bodyMedium, styles.emptyText, { color: colors.muted }]}>
              没有匹配的文章。试试 清除全部筛选。
            </Text>
          </Card>
        ) : (
          <View style={styles.cardList}>
            {data.items.map((post) => (
              <PostCard key={post.slug} post={post} />
            ))}
          </View>
        )}

        {data.pageCount > 1 ? (
          <Card padded={false} style={styles.paginationWrap}>
            <View style={styles.pagination}>
              <Pressable
                onPress={() => setPage(currentPage - 1)}
                disabled={currentPage <= 1}
                accessibilityRole="button"
                accessibilityLabel="上一页"
                hitSlop={6}
                style={[styles.pageArrow, { opacity: currentPage > 1 ? 1 : 0.3 }]}>
                <Ionicons name="chevron-back" size={20} color={colors.ink} />
              </Pressable>
              {Array.from({ length: data.pageCount }, (_, i) => i + 1).map((n) => {
                const active = n === currentPage;
                return (
                  <Pressable
                    key={n}
                    onPress={() => n !== currentPage && setPage(n)}
                    accessibilityRole="button"
                    accessibilityLabel={`第 ${n} 页`}
                    accessibilityState={{ selected: active }}
                    style={[
                      styles.pageNumber,
                      { backgroundColor: active ? colors.ink : 'transparent' },
                    ]}>
                    <Text style={[type.labelSmall, { color: active ? colors.paper : colors.ink }]}>
                      {n}
                    </Text>
                  </Pressable>
                );
              })}
              <Pressable
                onPress={() => setPage(currentPage + 1)}
                disabled={currentPage >= data.pageCount}
                accessibilityRole="button"
                accessibilityLabel="下一页"
                hitSlop={6}
                style={[
                  styles.pageArrow,
                  { opacity: currentPage < data.pageCount ? 1 : 0.3 },
                ]}>
                <Ionicons name="chevron-forward" size={20} color={colors.ink} />
              </Pressable>
            </View>
          </Card>
        ) : null}
      </ScrollView>
      <AiAssistantButton />
    </Page>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 18, paddingTop: 18 },
  subtitle: { marginTop: 4 },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginTop: 14,
    borderRadius: 16,
    minHeight: 48,
  },
  searchIcon: { marginLeft: 14 },
  searchInput: {
    flex: 1,
    fontFamily: FONT,
    fontSize: 15,
    lineHeight: 20,
    paddingVertical: 11,
    paddingHorizontal: 8,
  },
  searchClear: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categories: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingHorizontal: 16,
    marginTop: 12,
  },
  chip: {
    minHeight: 34,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryText: {
    fontFamily: FONT,
    fontSize: 12.5,
    lineHeight: 17,
    fontWeight: '500',
  },
  tagsRow: { marginTop: 10 },
  tagsContent: { paddingHorizontal: 16, gap: 8 },
  tagChip: { paddingHorizontal: 12 },
  list: { flex: 1, marginTop: 10 },
  listContent: { paddingHorizontal: 16, paddingBottom: 28 },
  countRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 32,
    paddingHorizontal: 2,
  },
  clearAll: { fontWeight: '600' },
  empty: { paddingVertical: 36, marginTop: 4, alignItems: 'center' },
  emptyText: { textAlign: 'center' },
  cardList: { marginTop: 4, gap: 14 },
  paginationWrap: { marginTop: 16, paddingVertical: 6 },
  pagination: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 0,
  },
  pageArrow: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pageNumber: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 3,
  },
});
