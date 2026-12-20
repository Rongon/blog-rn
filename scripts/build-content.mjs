/**
 * 构建期内容管线：Markdown + 图片 → App 可直接消费的 JSON。
 *
 * 【为什么放在构建期】运行时解析 Markdown 要带一个解析器、要占内存、要在手机上做文本分词；
 * 构建期做完，App 拿到的就是「块数组」，渲染只是把块映射成组件。
 * Web 端也是这个思路（Vite 插件在打包阶段编译成 HTML），这里只是把产物换成 RN 能画的结构。
 *
 * 用法：pnpm run content
 * 产物：src/data/content.json + assets/content/images/（只复制真正被引用到的图）
 */

import { readFile, writeFile, mkdir, copyFile } from 'node:fs/promises'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { imageSize } from 'image-size'
import { marked } from 'marked'
import { createHighlighter } from 'shiki'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const WEB = path.resolve(ROOT, '../Program2026')
const POSTS_DIR = path.join(WEB, 'content/posts')
const PUBLIC_DIR = path.join(WEB, 'public')
const FLUTTER_ASSETS = path.resolve(ROOT, '../flutter/app/assets')
const OUT_JSON = path.join(ROOT, 'src/data/content.json')
const OUT_ASSETS = path.join(ROOT, 'assets/content')

/**
 * 正文代码块要和 Web 一样用 Shiki（github-light / github-dark）。
 * 高亮放在构建期做：App 只拿每行每 token 的浅/深两色，不用把 Shiki/WASM 打进安装包。
 * 语言列表照搬 Web 端 Shiki 配置；不认识的代码块按纯文本着色。
 */
const SHIKI_LANGS = [
  'text',
  'ts',
  'js',
  'vue',
  'html',
  'css',
  'scss',
  'json',
  'bash',
  'shell',
  'md',
  'yaml',
  'nginx',
  'diff',
]
const highlighter = await createHighlighter({
  themes: ['github-light', 'github-dark'],
  langs: SHIKI_LANGS,
})

/** Shiki 一行行 token → 紧凑的 { v: 文本, l: 浅色, d: 深色 }，省掉 htmlStyle 长键。 */
function highlightTokens(code, lang) {
  const requested = (lang || '').trim().toLowerCase().split(/\s+/)[0] || 'text'
  const loaded = highlighter.getLoadedLanguages()
  const language = loaded.includes(requested) ? requested : 'text'
  const result = highlighter.codeToTokens(code, {
    lang: language,
    themes: { light: 'github-light', dark: 'github-dark' },
    defaultColor: 'light',
  })
  return result.tokens.map((line) =>
    line.map((token) => {
      const style = token.htmlStyle ?? {}
      const light = typeof style.color === 'string' ? style.color : ''
      const dark = typeof style['--shiki-dark'] === 'string' ? style['--shiki-dark'] : light
      return { v: token.content, l: light, d: dark }
    }),
  )
}

/** 图片档位：不同用途取不同宽度，避免把 1600px 的原图塞进手机 */
const SUFFIX = { cover: '-800', body: '-1200', thumb: '-400' }

/** 只解析已知字段，够用且不为一个 frontmatter 引入 YAML 依赖 */
function parseFrontmatter(raw) {
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/)
  if (!m) return { data: {}, body: raw }
  const data = {}
  for (const line of m[1].split(/\r?\n/)) {
    const i = line.indexOf(':')
    if (i < 0) continue
    const key = line.slice(0, i).trim()
    const value = line.slice(i + 1).trim()
    data[key] =
      value.startsWith('[') && value.endsWith(']')
        ? value
            .slice(1, -1)
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        : value
  }
  return { data, body: raw.slice(m[0].length) }
}

/** marked 的 inline token → 渲染层认识的扁平结构 */
function inlines(tokens = []) {
  const out = []
  for (const t of tokens) {
    switch (t.type) {
      case 'text':
        if (t.tokens?.length) out.push(...inlines(t.tokens))
        else if (t.text) out.push({ t: 'text', v: t.text })
        break
      case 'escape':
        out.push({ t: 'text', v: t.text })
        break
      case 'codespan':
        out.push({ t: 'code', v: t.text })
        break
      case 'strong':
        out.push({ t: 'strong', c: inlines(t.tokens) })
        break
      case 'em':
        out.push({ t: 'em', c: inlines(t.tokens) })
        break
      case 'del':
        out.push({ t: 'del', c: inlines(t.tokens) })
        break
      case 'link':
        out.push({ t: 'link', href: t.href, c: inlines(t.tokens) })
        break
      case 'image':
        out.push({ t: 'image', src: t.href, alt: t.text ?? '' })
        break
      case 'br':
        out.push({ t: 'text', v: '\n' })
        break
      default:
        if (t.text) out.push({ t: 'text', v: t.text })
    }
  }
  return out
}

/** 块级 token → 块数组 */
function blocks(tokens = []) {
  const out = []
  for (const t of tokens) {
    switch (t.type) {
      case 'heading':
        out.push({ type: 'h', level: t.depth, inlines: inlines(t.tokens) })
        break
      case 'paragraph': {
        const parts = inlines(t.tokens)
        // 整段只有一张图 → 直接当图片块，别再包一层文字容器
        if (parts.length === 1 && parts[0].t === 'image') {
          out.push({ type: 'img', src: parts[0].src, alt: parts[0].alt })
        } else {
          out.push({ type: 'p', inlines: parts })
        }
        break
      }
      case 'code':
        out.push({
          type: 'code',
          lang: t.lang || '',
          text: t.text,
          tokens: highlightTokens(t.text, t.lang),
        })
        break
      case 'table':
        out.push({
          type: 'table',
          align: (t.align ?? []).map((a) => a ?? null),
          header: (t.header ?? []).map((cell) => inlines(cell.tokens)),
          rows: (t.rows ?? []).map((row) => row.map((cell) => inlines(cell.tokens))),
        })
        break
      // 旧版 marked 在列表项里给的是块级 text 令牌，递归下来会漏掉——这里补成普通段落
      case 'text': {
        const parts = t.tokens?.length ? inlines(t.tokens) : t.text ? [{ t: 'text', v: t.text }] : []
        if (parts.length) out.push({ type: 'p', inlines: parts })
        break
      }
      case 'blockquote':
        out.push({ type: 'quote', blocks: blocks(t.tokens) })
        break
      case 'list':
        out.push({
          type: t.ordered ? 'ol' : 'ul',
          items: t.items.map((item) => blocks(item.tokens)),
        })
        break
      case 'hr':
        out.push({ type: 'hr' })
        break
      case 'space':
        break
      default:
        if (t.tokens) out.push(...blocks(t.tokens))
    }
  }
  return out
}

/**
 * 封面以 Flutter 端已验收的版本为准，不再沿用 Web 旧封面。
 * 这份映射和 flutter/tool/build_posts.py 的 COVER_BY_SLUG 一一对应。
 */
const FLUTTER_COVERS = {
  'first-screen-30mb-to-1mb': 'img/cover-first-screen.webp',
  'preload-ab-test': 'img/cover-preload.webp',
  'one-deploy-two-sites': 'img/cover-one-deploy.webp',
  'lighthouse-50-reports': 'img/cover-lighthouse.webp',
  'types-saved-me-four-times': 'img/cover-types.webp',
  'vite-plugin-markdown': 'img/cover-vite-plugin.webp',
  'optimistic-comment-update': 'img/cover-optimistic.webp',
  coastline: 'img/cover-coastline.webp',
  'dark-mode-is-not-inverting': 'covers/dark-mode-is-not-inverting.webp',
}

/** 首页题图和九宫格：Flutter 端 assets/img 里的同一批图。 */
function addFlutterImages() {
  addFlutter('img/hero-coast.webp')
  for (const n of ['02', '03', '04', '05', '06', '07', '08', '09', '11']) {
    addFlutter(`img/gallery-coast-${n}.webp`)
  }
}

/** 纯文本段落：与 Flutter build_posts.py 的 to_paragraphs 保持一致，供详情页直接渲染。 */
function stripInline(s) {
  return s
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replaceAll('**', '')
    .replaceAll('__', '')
    .replaceAll('`', '')
    .trim()
}

function toParagraphs(body) {
  const out = []
  let buf = []
  let inFence = false
  for (const line of body.split(/\r?\n/)) {
    let stripped = line.trim()
    if (stripped.startsWith('```')) {
      inFence = !inFence
      continue
    }
    if (inFence) continue
    if (stripped.startsWith('|')) continue
    if (!stripped) {
      if (buf.length) {
        out.push(buf.join(' '))
        buf = []
      }
      continue
    }
    if (stripped.startsWith('#')) stripped = stripped.replace(/^#+/, '').trim()
    buf.push(stripped)
  }
  if (buf.length) out.push(buf.join(' '))
  return out.map(stripInline).filter((p) => p.length > 8)
}

/** 收集引用到的图：运行时路径（images/…）→ 源文件绝对路径 */
const usedImages = new Map()

function addFlutter(rel) {
  const key = `images/flutter/${rel}`
  usedImages.set(key, path.join(FLUTTER_ASSETS, rel))
  return key
}

function materialize(src, kind) {
  if (!src || !src.startsWith('/images/')) return src
  const rel = src.replace(/^\/images\//, '')
  const ext = path.extname(rel)
  const withSuffix = rel.slice(0, -ext.length) + SUFFIX[kind] + ext
  const chosen = existsSync(path.join(PUBLIC_DIR, 'images', withSuffix)) ? withSuffix : rel
  if (!existsSync(path.join(PUBLIC_DIR, 'images', chosen))) return src
  const key = `images/${chosen}`
  usedImages.set(key, path.join(PUBLIC_DIR, 'images', chosen))
  return key
}

/** 正文图片的原始宽高：给 RN 的 aspectRatio 用，Web 的 `height:auto` 就是靠这两个数。 */
function imageDimensions(key) {
  const file = usedImages.get(key)
  if (!file) return null
  try {
    const buf = readFileSync(file)
    const bytes = new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength)
    const { width, height } = imageSize(bytes)
    return width && height ? { width, height } : null
  } catch {
    return null
  }
}

async function main() {
  const files = readdirSync(POSTS_DIR).filter((f) => f.endsWith('.md'))
  const posts = []

  for (const file of files) {
    const raw = await readFile(path.join(POSTS_DIR, file), 'utf8')
    const { data, body } = parseFrontmatter(raw)
    const content = blocks(marked.lexer(body))

    // 正文图片也要进包
    const walk = (bs) => {
      for (const b of bs) {
        if (b.type === 'img') {
          b.src = materialize(b.src, 'body')
          const dims = imageDimensions(b.src)
          if (dims) {
            b.width = dims.width
            b.height = dims.height
          }
        }
        if (b.type === 'p') b.inlines = b.inlines.filter((i) => {
          if (i.t !== 'image') return true
          i.src = materialize(i.src, 'body')
          return true
        })
        if (b.type === 'quote') walk(b.blocks)
        if (b.type === 'ul' || b.type === 'ol') b.items.forEach(walk)
      }
    }
    walk(content)

    posts.push({
      slug: file.replace(/\.md$/, ''),
      title: data.title ?? file,
      summary: data.summary ?? '',
      category: data.category ?? '未分类',
      tags: Array.isArray(data.tags) ? data.tags : [],
      date: data.date ?? '',
      readingMinutes: Number(data.readingMinutes ?? 5),
      cover: FLUTTER_COVERS[file.replace(/\.md$/, '')]
        ? addFlutter(FLUTTER_COVERS[file.replace(/\.md$/, '')])
        : materialize(data.cover ?? '', 'cover'),
      paragraphs: toParagraphs(body),
      blocks: content,
    })
  }

  posts.sort((a, b) => b.date.localeCompare(a.date))

  const tagCount = new Map()
  const catCount = new Map()
  for (const p of posts) {
    for (const t of p.tags) tagCount.set(t, (tagCount.get(t) ?? 0) + 1)
    catCount.set(p.category, (catCount.get(p.category) ?? 0) + 1)
  }

  const toList = (m) =>
    [...m.entries()]
      .map(([name, postCount]) => ({ name, postCount }))
      .sort((a, b) => b.postCount - a.postCount || a.name.localeCompare(b.name))

  const payload = {
    generatedAt: new Date().toISOString(),
    posts,
    tags: toList(tagCount),
    categories: toList(catCount),
  }

  await mkdir(path.dirname(OUT_JSON), { recursive: true })
  await writeFile(OUT_JSON, JSON.stringify(payload, null, 2), 'utf8')

  // 首页题图与九宫格（Flutter 同款资源）
  addFlutterImages()

  let bytes = 0
  for (const [key, from] of usedImages) {
    const rel = key.replace(/^images\//, '')
    const to = path.join(OUT_ASSETS, 'images', rel)
    await mkdir(path.dirname(to), { recursive: true })
    await copyFile(from, to)
    bytes += statSync(from).size
  }

  console.log(
    `content.json: ${posts.length} posts, ${payload.tags.length} tags, ${usedImages.size} images (${(bytes / 1024 / 1024).toFixed(1)} MB)`,
  )

  // Metro 只认静态 require：动态拼路径的 require 打不进包，所以这里生成一张映射表
  const entries = [...usedImages.keys()]
    .sort()
    .map((key) => {
      const rel = key.replace(/^images\//, '')
      return `  '${rel}': require('../../assets/content/images/${rel}'),`
    })
    .join('\n')
  const ts = `// 由 scripts/build-content.mjs 生成，勿手改。
// 图片的路径在 JSON 里是字符串，但 Metro 只会打包静态 require 的图，
// 所以这里生成一张「路径 → 资源」的映射表，运行时按 key 取。
export const images: Record<string, number> = {
${entries}
}
`
  await writeFile(path.join(ROOT, 'src/data/images.ts'), ts, 'utf8')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
