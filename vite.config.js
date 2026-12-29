import { defineConfig, loadEnv } from 'vite';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import vue from '@vitejs/plugin-vue';
import Components from 'unplugin-vue-components/vite';
import { VantResolver } from '@vant/auto-import-resolver';
import { VitePWA } from 'vite-plugin-pwa';

// iOS 只在启动时按 URL 取启动图，URL 不变就一直用旧的。
// 用启动图内容哈希做版本号，图片一换 URL 就变，无需重建主屏幕图标。
function splashVersion() {
  try {
    const dir = join(process.cwd(), 'public', 'icons');
    const files = readdirSync(dir).filter((name) => name.startsWith('splash-')).sort();
    if (!files.length) return '0';
    const hash = createHash('sha256');
    for (const name of files) hash.update(readFileSync(join(dir, name)));
    return hash.digest('hex').slice(0, 10);
  } catch (err) {
    return '0';
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const startUrl = env.VITE_APP_START_URL || '/fitlog/';
  const scope = env.VITE_APP_SCOPE || startUrl;
  const publicUrl = (env.VITE_APP_PUBLIC_URL || 'https://joelle-dev.github.io/fitlog/')
    .replace(/\/?$/, '/');
  const iconVersion = splashVersion();

  return {
    base: './',
    define: {
      __APP_BUILD_TIME__: JSON.stringify(new Date().toISOString()),
      __APP_ICON_VERSION__: JSON.stringify(iconVersion)
    },
    plugins: [
      {
        name: 'app-public-url',
        transformIndexHtml(html) {
          return html
            .replaceAll('__APP_PUBLIC_URL__', publicUrl)
            .replaceAll('__APP_ICON_VERSION__', iconVersion);
        }
      },
      vue(),
      Components({
        resolvers: [VantResolver()],
        dts: false
      }),
      VitePWA({
        registerType: 'prompt',
        manifest: {
          name: 'fitlog · 果冻训练日志',
          short_name: 'fitlog',
          description: '记录每一节私教课与自主训练，猫咪果冻陪你把每次训练记成美好日常。',
          lang: 'zh-CN',
          theme_color: '#fff8f2',
          background_color: '#fff8f2',
          display: 'standalone',
          orientation: 'portrait',
          start_url: startUrl,
          scope,
          categories: ['fitness', 'health', 'productivity'],
          shortcuts: [
            {
              name: '记一节课',
              short_name: '记课',
              description: '课后补记这节课的动作与要点',
              url: `${startUrl}#/record`,
              icons: [{ src: './icons/icon-192.png', sizes: '192x192', type: 'image/png' }]
            },
            {
              name: '照计划练',
              short_name: '计划',
              description: '打开训练计划，照模板开练',
              url: `${startUrl}#/plans`,
              icons: [{ src: './icons/icon-192.png', sizes: '192x192', type: 'image/png' }]
            },
            {
              name: '训练分析',
              short_name: '分析',
              description: '看看训练频率与进步曲线',
              url: `${startUrl}#/chart`,
              icons: [{ src: './icons/icon-192.png', sizes: '192x192', type: 'image/png' }]
            }
          ],
          icons: [
            {
              src: './icons/icon-192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any'
            },
            {
              src: './icons/icon-512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any'
            },
            {
              src: './icons/icon-512-maskable.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable'
            }
          ]
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,png,jpg,jpeg,svg,ico,json,webmanifest,fitlogbackup}'],
          globIgnores: ['icons/splash-*', 'icons/og-image.jpg'],
          ignoreURLParametersMatching: [/^v$/],
          cleanupOutdatedCaches: true
        }
      })
    ],
    server: {
      port: 5174,
      open: false
    }
  };
});
