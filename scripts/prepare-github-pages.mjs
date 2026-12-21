import fs from 'node:fs';
import path from 'node:path';

const dist = path.resolve('dist');
const output = path.resolve('gh-pages');
const repo = process.env.GITHUB_REPOSITORY?.split('/')[1] || 'HasttingsStore';
const base = repo.toLowerCase().endsWith('.github.io') ? '' : `/${repo}`;
if (!fs.existsSync(path.join(dist, 'index.html'))) throw new Error('Сначала выполните npm run build');
const files = fs.readdirSync(dist, { recursive: true }).map(f => f.split(path.sep).join('/')).filter(f => fs.statSync(path.join(dist, f)).isFile());
const routes = new Map(files.filter(f => f.endsWith('.html')).map(f => [f, f === 'pages/404.html' ? '404.html' : f.startsWith('pages/') ? f.slice(6, -5) + '/index.html' : f]));
const pretty = f => f === 'index.html' ? '' : f.endsWith('/index.html') ? f.slice(0, -10) : f;
const aliases = new Map();
for (const [source, target] of routes) {
  aliases.set(source, pretty(target));
  aliases.set(pretty(target).replace(/\/$/, ''), pretty(target));
}
function rewrite(value, source) {
  if (!value || /^(?:[#?]|\/\/|[a-z][a-z\d+.-]*:)/i.test(value)) return value;
  const [, pathname, suffix = ''] = value.match(/^([^?#]*)([?#].*)?$/);
  const key = pathname.startsWith('/') ? pathname.slice(1) : path.posix.normalize(path.posix.join(path.posix.dirname(source), pathname));
  const normalized = key === '.' ? '' : key.replace(/\/$/, '');
  const target = aliases.get(normalized) ?? (pathname.startsWith('/') && !path.posix.extname(normalized) ? `${normalized}/` : key);
  return `${base}/${target}${suffix}`;
}
fs.rmSync(output, { recursive: true, force: true });
for (const file of files) {
  const dest = path.join(output, routes.get(file) ?? file);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  if (!routes.has(file)) { fs.copyFileSync(path.join(dist, file), dest); continue; }
  const html = fs.readFileSync(path.join(dist, file), 'utf8').replace(/(\s)(href|src|poster|srcset|data-gallery-thumb|action)\s*=\s*(["'])([\s\S]*?)\3/gi, (all, space, name, quote, value) => {
    const result = name.toLowerCase() === 'srcset' ? (/^\s*data:/i.test(value) ? value : value.split(',').map(item => item.trim().replace(/^\S+/, url => rewrite(url, file))).join(', ')) : rewrite(value, file);
    return `${space}${name}=${quote}${result}${quote}`;
  });
  fs.writeFileSync(dest, html);
  console.log(`${file} → ${routes.get(file)}`);
}
fs.writeFileSync(path.join(output, '.nojekyll'), '');
console.log('GitHub Pages подготовлен: gh-pages/');
