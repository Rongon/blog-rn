// Metro 配置：只做一件事——把 .webp 当成静态资源。
// 原生端有默认支持，但 web 打包时 assetExts 里没有 webp，
// 不加这行会把图片当源码文件去解析，构建直接失败。
const { getDefaultConfig } = require('expo/metro-config')

const config = getDefaultConfig(__dirname)

if (!config.resolver.assetExts.includes('webp')) {
  config.resolver.assetExts.push('webp')
}

module.exports = config
