/**
 * prismjs 的语法组件是逐个 require 的 CommonJS 文件，没有自带类型声明。
 * 这里只声明模块存在；运行时结果由 src/lib/syntax.ts 统一收窄。
 */
declare module 'prismjs/components/*';
