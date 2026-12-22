// Настройки сборки конкретного сайта. Префикс в исходниках и PROJECT_RULES.md должен совпадать.
export default {
  name: 'HasttingsStore',
  prefix: 'hs',
  server: { host: '127.0.0.1', port: 3000, open: true },
  fontSources: [
    'src/fonts/*.{woff2,ttf}',
    'node_modules/@fontsource-variable/rubik/files/rubik-{cyrillic,latin}-wght-normal.woff2',
  ],
  licenses: [
    { source: 'node_modules/bootstrap/LICENSE', filename: 'bootstrap-LICENSE.txt' },
    { source: 'node_modules/@popperjs/core/LICENSE.md', filename: 'popper-LICENSE.txt' },
    { source: 'node_modules/swiper/LICENSE', filename: 'swiper-LICENSE.txt' },
    { source: 'node_modules/@fontsource-variable/rubik/LICENSE', filename: 'rubik-LICENSE.txt' },
  ],
};
