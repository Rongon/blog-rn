/**
 * 站点文案与图片资源清单。
 *
 * 以 Flutter 端（已验收版本）的 content/site.dart 为准；
 * 只把提到「Flutter / Express」的技术栈表述换成 RN 端真实使用的 React Native / EdgeOne。
 */

export const siteTitle = '技术博客';
export const siteSubtitle = 'REACT NATIVE · VUE 3 · EDGEONE · POSTGRESQL';

export const heroTitle = '我做大前端，也在做 AI 相关的东西。';
export const heroSubtitle =
  '这个站点本身就是一个可测量的实验品——同一份内容，优化前和优化后各部署一版，数字都摆在明面上。';
export const heroImage = 'images/flutter/img/hero-coast.webp';
export const heroCaption = '题图 · 海岸线，下午四点';

/** 首页「风景图片」九宫格（与 Flutter galleryImages 同序同图）。 */
export const galleryImages: string[] = [
  'images/flutter/img/gallery-coast-02.webp',
  'images/flutter/img/gallery-coast-03.webp',
  'images/flutter/img/gallery-coast-04.webp',
  'images/flutter/img/gallery-coast-05.webp',
  'images/flutter/img/gallery-coast-06.webp',
  'images/flutter/img/gallery-coast-07.webp',
  'images/flutter/img/gallery-coast-08.webp',
  'images/flutter/img/gallery-coast-09.webp',
  'images/flutter/img/gallery-coast-11.webp',
];

export const galleryAlts: string[] = [
  '风景照片 1',
  '风景照片 2',
  '风景照片 3',
  '风景照片 4',
  '风景照片 5',
  '风景照片 6',
  '风景照片 7',
  '风景照片 8',
  '风景照片 9',
];

export interface ProjectEntry {
  slug: string;
  title: string;
  meta: string;
  description: string;
  highlights: string[];
  stack: string[];
}

export const blogProject: ProjectEntry = {
  slug: 'blog',
  title: 'Blog · 技术博客与性能实验',
  meta: '独立开发 · 2026.10 – 至今',
  description: '本站。同一份内容，优化前后各部署一版，数字公开展示对比。',
  highlights: [
    '构建时把 Markdown 编译成 HTML，浏览器不做渲染转换',
    '站内提供优化前 / 优化后两个入口，同一份源码构建两次，数字可对照',
  ],
  stack: ['Vue 3', 'TypeScript', 'Vite', 'Pinia', 'Markdown-it', 'Shiki'],
};

export const projects: ProjectEntry[] = [blogProject];

export function findProject(slug: string | undefined): ProjectEntry | undefined {
  if (!slug) return undefined;
  return projects.find((p) => p.slug === slug);
}

export interface AboutSection {
  title: string;
  paragraphs: string[];
  bullets: string[];
}

export const aboutSections: AboutSection[] = [
  {
    title: '我在做什么',
    paragraphs: [
      '这几年主要做中后台系统：表单、表格、详情、权限这些东西。重复的部分抽成可复用的配置和组件，让新页面尽量靠拼装完成。',
      '业余时间在做这个站点，一半是为了写东西，一半是为了把「怎么验证一件事真的变快了」当成一个正经问题来对待。',
    ],
    bullets: [],
  },
  {
    title: '我平时用什么',
    paragraphs: [],
    bullets: [
      '语言：JavaScript / TypeScript / HTML / CSS / SCSS',
      '框架：Vue 3 / React / uni-app',
      '工程化：Vite / Webpack / pnpm / ESLint / Prettier / Git',
      '常用库：Vue Router / Pinia / Element Plus / Axios',
    ],
  },
  {
    title: '经历',
    paragraphs: [],
    bullets: [
      '2023 – 至今　前端开发 · 中后台系统',
      '2019 – 2023　江苏科技大学 · 物联网工程 · 本科',
    ],
  },
  {
    title: '这个站是怎么做的',
    paragraphs: [],
    bullets: [
      '文章是 Markdown，放在仓库里，构建的时候编译成 HTML，浏览器不做这一步',
      '登录走 GitHub OAuth，评论存在自己的 PostgreSQL 里，React Native 与 Web 共用一套 /api 接口',
      '性能优化是逐项实测的，站内保留了两个版本，随时可以对照',
    ],
  },
];

export const projectDetailNote =
  '同一份内容的两个端：Web（Vue 3）与 React Native。文章随 App 打包，离线也能读；登录与评论走同一套 EdgeOne Functions + PostgreSQL 接口。';

export const contactNote = '联系方式与简历不上线，需要时我可以直接发。';
