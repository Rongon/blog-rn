/**
 * 文章列表：搜索（300ms 防抖）+ 分类 + 标签 + 分页（每页 8 篇）。
 * 交互与筛选规则照 Flutter 已验收版：分类/标签/搜索任一变化都回到第 1 页。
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
import { Page, Rule } from '@/components/ui';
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
            backgroundColor: colors.paperAlt,
            borderColor: focused ? colors.accent : colors.rule,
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
          selectionColor={colors.accent}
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
                { backgroundColor: selected ? colors.ink : colors.paperAlt, borderColor: colors.rule },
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
                  { backgroundColor: selected ? colors.ink : colors.paperAlt, borderColor: colors.rule },
                ]}>
                <Text
                  style={[
                    type.labelSmall,
                    { color: selected ? colors.paper : colors.muted },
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
              <Text style={[type.labelMedium, styles.clearAll, { color: colors.accent }]}>
                清除全部筛选
              </Text>
            </Pressable>
          ) : null}
        </View>

        {data.items.length === 0 ? (
          <View style={styles.empty}>
            <Text style={[type.bodyMedium, styles.emptyText, { color: colors.muted }]}>
              没有匹配的文章。试试 清除全部筛选。
            </Text>
          </View>
        ) : (
          data.items.map((post, index) => (
            <View key={post.slug}>
              {index > 0 ? <Rule style={{ backgroundColor: colors.rule }} /> : null}
              <PostCard post={post} />
            </View>
          ))
        )}

        {data.pageCount > 1 ? (
          <View style={styles.paginationWrap}>
            <Rule style={{ backgroundColor: colors.rule }} />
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
          </View>
        ) : null}
      </ScrollView>
      <AiAssistantButton />
    </Page>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 20, paddingTop: 18 },
  subtitle: { marginTop: 4 },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 20,
    marginTop: 12,
    borderRadius: 2,
    minHeight: 44,
  },
  searchIcon: { marginLeft: 12 },
  searchInput: {
    flex: 1,
    fontFamily: FONT,
    fontSize: 15,
    lineHeight: 20,
    paddingVertical: 9,
    paddingHorizontal: 8,
  },
  searchClear: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categories: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingHorizontal: 20,
    marginTop: 10,
  },
  chip: {
    minHeight: 32,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryText: {
    fontFamily: FONT,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '400',
  },
  tagsRow: { marginTop: 8 },
  tagsContent: { paddingHorizontal: 20, gap: 8 },
  tagChip: { paddingHorizontal: 10 },
  list: { flex: 1, marginTop: 12 },
  listContent: { paddingHorizontal: 20, paddingBottom: 28 },
  countRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 32,
  },
  clearAll: { fontWeight: '500' },
  empty: { paddingVertical: 48, alignItems: 'center' },
  emptyText: { textAlign: 'center' },
  paginationWrap: { marginTop: 20 },
  pagination: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  pageArrow: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pageNumber: {
    width: 30,
    height: 30,
    borderRadius: 3,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 2,
  },
});
