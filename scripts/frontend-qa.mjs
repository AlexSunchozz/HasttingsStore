import { createRequire } from 'node:module';
import { mkdir, stat, readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { resolve, relative, extname, isAbsolute, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import runQA from './frontend-qa.browser.cjs';

const require = createRequire(import.meta.url);
const modes = ['fast', 'standard', 'full'];
const standardWidths = [320, 360, 375, 576, 768, 992, 1200, 1400, 1440, 1920, 2560];
const splits = value => value ? value.split(',').map(s => s.trim()).filter(Boolean) : [];
const ints = (value, name) => splits(value).map(s => {
  const n = Number(s);
  if (!Number.isInteger(n) || n < 240 || n > 4096) throw new Error('Invalid ' + name + ': ' + s);
  return n;
});
const sorted = values => [...new Set(values)].sort((a, b) => a - b);
export function parseArgs(args) {
  const known = new Set(['url','selector','mode','widths','refs','mobile','breakpoints','height','screenshots','measure','card-selector','browser-executable','dist']);
  const flags = new Set(['emit-mcp','no-screenshots','stress','help']);
  const o = {}, measure = [];
  for (let i = 0; i < args.length; i++) {
    const raw = args[i];
    if (!raw.startsWith('--')) throw new Error('Unexpected argument: ' + raw);
    const [key, ...rest] = raw.slice(2).split('=');
    if (flags.has(key) && !rest.length) { o[key] = true; continue; }
    if (!known.has(key)) throw new Error('Unknown option: ' + key);
    const value = rest.length ? rest.join('=') : args[++i];
    if (!value || value.startsWith('--')) throw new Error('Missing value for --' + key);
    if (key === 'measure') measure.push(value); else o[key] = value;
  }
  if (o.help) return { help: true };
  if (!o.selector) throw new Error('Specify --selector for exactly one section.');
  const mode = o.mode || 'standard';
  if (!modes.includes(mode)) throw new Error('Unknown QA mode: ' + mode);
  const references = ints(o.refs, 'reference width');
  const breakpoints = ints(o.breakpoints, 'breakpoint');
  const mobile = ints(o.mobile, 'mobile width');
  if (mobile.length > 1) throw new Error('--mobile accepts only one value');
  const explicit = ints(o.widths, 'width');
  if (mode === 'fast' && !explicit.length && !references.length) throw new Error('Fast mode needs --widths or --refs for the affected widths.');
  if (mode !== 'fast' && !explicit.length && !references.length) throw new Error('Specify --refs with the actual Figma reference widths, or --widths for geometry-only QA.');
  const base = explicit.length ? explicit : mode === 'fast' ? references : standardWidths;
  const neighbors = breakpoints.flatMap(b => [b-1,b,b+1]);
  const widths = sorted([...base, ...references, ...mobile, ...neighbors]);
  const refs = sorted(references);
  // Content-growth checks are mandatory for Standard/new blocks; no extra model turns.
  const mid = (refs.length > 1 ? refs : widths)[Math.floor(((refs.length > 1 ? refs : widths).length - 1) / 2)];
  const desktop = refs.at(-1) ?? widths.at(-1);
  const stressWidths = mode === 'full' || (mode === 'fast' && o.stress) ? widths :
    mode === 'standard' ? sorted([widths[0], mid, desktop]) : [];
  const screenshots = o['no-screenshots'] || !refs.length ? null : o.screenshots || '.qa/section';
  if (screenshots) {
    const root = resolve('.qa'), dir = resolve(screenshots), rel = relative(root, dir);
    if (rel === '..' || rel.startsWith('..'+sep) || isAbsolute(rel)) throw new Error('Screenshots must be inside .qa/');
  }
  const height = Number(o.height || 1000);
  if (!Number.isInteger(height) || height < 400 || height > 3000) throw new Error('Invalid viewport height.');
  let url = o.url || null;
  if (url) {
    const u = new URL(url);
    if (!['http:','https:'].includes(u.protocol) || !['localhost','127.0.0.1','[::1]'].includes(u.hostname) || u.username || u.password)
      throw new Error('Use a local dev/preview URL.');
  }
  if (o['emit-mcp'] && !url) throw new Error('--emit-mcp needs --url of an already running local server.');
  return { url, selector: o.selector, mode, widths, refs, stressWidths, height, screenshots, measure,
    cardSelector: o['card-selector'] || null,
    emitMcp: !!o['emit-mcp'], browserExecutable: o['browser-executable'] || null, dist: o.dist || 'dist' };
}

const mime = { '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8', '.js':'text/javascript; charset=utf-8',
  '.json':'application/json', '.svg':'image/svg+xml', '.png':'image/png', '.jpg':'image/jpeg', '.jpeg':'image/jpeg',
  '.webp':'image/webp', '.avif':'image/avif', '.gif':'image/gif', '.woff2':'font/woff2', '.woff':'font/woff', '.ttf':'font/ttf', '.ico':'image/x-icon' };

// Serve existing production bytes only; no watch, build, publishing or dependency installation.
async function serveDist(dir) {
  const base = resolve(dir);
  if (!(await stat(resolve(base, 'index.html')).catch(() => null))?.isFile())
    throw new Error('dist/index.html not found. Run npm run build once, or pass --url to an existing preview.');
  const server = createServer(async (req, res) => {
    try {
      if (!['GET','HEAD'].includes(req.method)) { res.writeHead(405).end(); return; }
      const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      const clean = pathname.replace(/^\/+|\/+$/g, '');
      const candidates = !clean ? ['index.html'] : extname(clean) ? [clean] : [clean, 'pages/'+clean+'.html', clean+'.html', clean+'/index.html'];
      for (const name of candidates) {
        const file = resolve(base, name), rel = relative(base, file);
        if (rel === '..' || rel.startsWith('..'+sep) || isAbsolute(rel)) continue;
        if (!(await stat(file).catch(() => null))?.isFile()) continue;
        const bytes = await readFile(file);
        res.writeHead(200, {'Content-Type':mime[extname(file)] || 'application/octet-stream', 'Cache-Control':'no-store'});
        res.end(req.method === 'HEAD' ? undefined : bytes); return;
      }
      res.writeHead(404).end('Not found');
    } catch { res.writeHead(400).end('Invalid request'); }
  });
  await new Promise((ok, fail) => { server.once('error', fail); server.listen(0, '127.0.0.1', ok); });
  return { server, url:'http://127.0.0.1:'+server.address().port+'/' };
}

export const help = `Usage:
  npm run qa -- --selector ".prefix-section" --refs 375,576,768,992,1200,1440 --mobile 375 --breakpoints 768,1200
  npm run qa -- --mode fast --selector ".prefix-section" --refs 375,576 --url http://127.0.0.1:3000/
  npm run qa -- --emit-mcp --url http://127.0.0.1:3000/ --selector ".prefix-section" --refs 375,1440
  Optional: --widths 320,375,1440 (explicit geometry checks); --measure ".title" (repeat);
  --card-selector ".card"; --stress (Fast text-growth test); --screenshots .qa/name; --no-screenshots; --height 1000;
  --browser-executable /path/to/chrome; --dist dist.
  Local CLI uses an already installed playwright or playwright-core; MCP mode needs neither.`;

async function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) { console.log(help); return; }
  if (options.screenshots) await mkdir(options.screenshots, { recursive: true });
  const { emitMcp, browserExecutable, dist, ...config } = options;
  if (emitMcp) {
    // Emit one standalone function for browser_run_code (or equivalent tool).
    console.log('async (page) => { return ('+runQA.toString()+')(page, '+JSON.stringify(config)+'); }');
    return;
  }
  let playwright;
  for (const name of ['playwright', 'playwright-core']) {
    try { playwright = require(name); break; } catch (error) { if (error.code !== 'MODULE_NOT_FOUND') throw error; }
  }
  if (!playwright) throw new Error('Local Playwright unavailable. Use --emit-mcp with the existing browser tool, or install Playwright separately with approval.');
  let server, browser;
  try {
    if (!config.url) { const local = await serveDist(dist); server=local.server; config.url=local.url; }
    browser = await playwright.chromium.launch({ headless:true, ...(browserExecutable ? {executablePath:browserExecutable} : {}) });
    const page=await browser.newPage();
    const result=await runQA(page, config);
    console.log(JSON.stringify(result, null, 2));
    if(result.status==='review-findings') process.exitCode=1;
  } finally {
    await browser?.close();
    if(server) await new Promise(ok=>server.close(ok));
  }
}
if(process.argv[1] && import.meta.url===pathToFileURL(resolve(process.argv[1])).href) {
  main().catch(error=>{ console.error(error.message); process.exitCode=2; });
}
