/**
 * Node 测试预加载：Metro 的 `require('*.webp')` 在真机/Web 打包里返回资源 ID，
 * 在 node --test 里没有这个转换器。这里把图片扩展名映射成一个稳定的字符串，
 * 只用于让内容查询逻辑能跑单测；不参与 App 运行。
 */
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
for (const ext of ['.webp', '.png', '.jpg', '.jpeg', '.gif', '.ttf']) {
  require.extensions[ext] = (module, filename) => {
    module.exports = `asset://${filename.replace(/\\/g, '/')}`;
  };
}
