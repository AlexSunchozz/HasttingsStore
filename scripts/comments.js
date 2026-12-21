import { parse as parseHtml } from 'parse5';
import { parse as parseJs } from 'acorn';
import sax from 'sax';
import postcss from 'postcss';
import tokenize from 'postcss/lib/tokenize';
import fs from 'node:fs';
import path from 'node:path';

// PostCSS tokenization is deliberately conservative: reject ambiguous deletion rather than
// silently merge tokens or insert selector whitespace (which could change matching).
function cssTokens(source) {
  const scanner = tokenize(new postcss.Input(source));
  const tokens = [];
  while (!scanner.endOfFile()) tokens.push(scanner.nextToken());
  return tokens;
}
function cssSignature(tokens) {
  const result = [];
  for (const [kind, value] of tokens) {
    if (kind === 'comment') continue;
    if (kind === 'space') {
      if (result.at(-1)?.[0] !== 'space') result.push(['space', ' ']);
    } else result.push([kind, value]);
  }
  return JSON.stringify(result);
}

export function strip(ext, source) {
  const edits = [];
  function scan(type, code, offset = 0) {
    const replace = (start, end, value = '') => edits.push([offset + start, offset + end, value]);
    if (type === '.js') {
      parseJs(code, {
        ecmaVersion: 'latest',
        sourceType: 'module',
        onComment(_, body, start, end) {
          // Оставляем позиции и переводы строк для внешней карты и автоматической расстановки точек с запятой.
          replace(start, end, code.slice(start, end).replace(/[^\r\n\u2028\u2029]/g, ' '));
        },
      });
    } else if (type === '.css') {
      const tokens = cssTokens(code);
      const comments = tokens.filter(([kind]) => kind === 'comment');
      if (!comments.length) return;
      let candidate = code;
      for (const [, value, start] of [...comments].reverse()) {
        candidate = candidate.slice(0, start) + candidate.slice(start + value.length);
      }
      if (cssSignature(tokens) !== cssSignature(cssTokens(candidate))) {
        throw new Error('Удаление CSS-комментария изменяет токены. Исправьте разделители в исходном SCSS/CSS.');
      }
      for (const [, value, start] of comments) replace(start, start + value.length);
    } else if (type === '.svg') {
      const parser = sax.parser(true);
      parser.oncomment = () => {
        const start = parser.startTagPosition - 1;
        replace(start, code.indexOf('-->', start) + 3);
      };
      parser.write(code).close();
    } else if (type === '.html') {
      function visit(node) {
        const loc = node.sourceCodeLocation;
        if (node.nodeName === '#comment') replace(loc.startOffset, loc.endOffset);
        if (loc?.endTag && ['style', 'script'].includes(node.tagName)) {
          const scriptType = node.attrs.find((a) => a.name === 'type')?.value;
          if (node.tagName === 'style' || !scriptType || /javascript|module/.test(scriptType))
            scan(
              node.tagName === 'style' ? '.css' : '.js',
              code.slice(loc.startTag.endOffset, loc.endTag.startOffset),
              loc.startTag.endOffset,
            );
        }
        node.childNodes?.forEach(visit);
        if (node.content) visit(node.content);
      }
      visit(parseHtml(code, { sourceCodeLocationInfo: true }));
    }
  }
  scan(ext.toLowerCase(), source);
  let result = '',
    cursor = 0;
  for (const [start, end, replacement] of edits.sort((a, b) => a[0] - b[0])) {
    result += source.slice(cursor, start) + replacement;
    cursor = end;
  }
  return result + source.slice(cursor);
}

export function inspectDist(dir) {
  for (const file of fs.readdirSync(dir, { recursive: true })) {
    if (/\.php$/i.test(file)) throw Error(file);
    if (!/\.(html|css|js|svg)$/i.test(file)) continue;
    const code = fs.readFileSync(path.join(dir, file), 'utf8');
    if (strip(path.extname(file), code) !== code) throw Error('Комментарий в ' + file);
  }
}
