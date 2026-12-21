// Reusable Playwright scenario. No project-specific selectors or external imports.
// Also usable as a browser MCP function via frontend-qa.mjs --emit-mcp.
module.exports = async function frontendQA(page, config) {
  const { url, selector, widths, refs, height, screenshots, measure, cardSelector, stressWidths } = config;
  const errors = new Set();
  const httpErrors = new Set();
  const consoleErrors = new Set();
  const assets = new Set();
  const onError = error => errors.add(String(error.message || error));
  const onResponse = response => {
    if (response.status() >= 400) httpErrors.add(response.status() + ' ' + response.url());
  };
  const onRequestFailed = request => {
    const reason = request.failure()?.errorText || '';
    // Viewport changes can legitimately cancel responsive image requests.
    if (!/ERR_ABORTED|NS_BINDING_ABORTED/i.test(reason)) errors.add(reason + ' ' + request.url());
  };
  const onConsole = message => { if (message.type() === 'error') consoleErrors.add(message.text()); };
  page.on('pageerror', onError);
  page.on('response', onResponse);
  page.on('requestfailed', onRequestFailed);
  page.on('console', onConsole);
  const rows = [], images = [], measurements = [], stressTests = [];
  try {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: widths[0], height });
    await page.goto(url, { waitUntil: 'load', timeout: 30000 });
    const root = page.locator(selector);
    if (await root.count() !== 1) throw new Error('Expected exactly one section for selector: ' + selector);
    for (const width of widths) {
      await page.setViewportSize({ width, height });
      // Let layout settle; load only the visible section images and fonts.
      const data = await root.evaluate(async (el, args) => {
        const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
        const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
        await frame(); await frame();
        const visible = e => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
        const nodes = Array.from(el.querySelectorAll('img')).filter(visible);
        const originalLoading = nodes.map(img => [img, img.getAttribute('loading')]);
        try {
          for (const img of nodes) if (!img.complete) img.loading = 'eager';
          await Promise.race([
            Promise.allSettled([document.fonts.ready, ...nodes.map(img => img.decode())]),
            wait(4500)
          ]);
          await frame(); await frame();
          const rect = e => e.getBoundingClientRect();
          const round = value => Math.round(value * 100) / 100;
          const idCounts = new Map();
          document.querySelectorAll('[id]').forEach(e => idCounts.set(e.id, (idCounts.get(e.id) || 0) + 1));
          const duplicateIds = [el, ...el.querySelectorAll('[id]')].filter(e => e.id && idCounts.get(e.id) > 1).map(e => e.id);
          const broken = nodes.filter(e => !e.complete || !e.naturalWidth).map(e => e.currentSrc || e.src || '(no src)');
          const sources = [...new Set(nodes.map(e => e.currentSrc || e.src).filter(Boolean))];
          const backgroundSources = new Set();
          for (const e of [el, ...el.querySelectorAll('*')]) {
            if (!visible(e)) continue;
            for (const pseudo of [null, '::before', '::after']) {
              for (const m of getComputedStyle(e, pseudo).backgroundImage.matchAll(/url\(["']?(.*?)["']?\)/g)) {
                try { backgroundSources.add(new URL(m[1], document.baseURI).href); } catch {}
              }
            }
          }
          const cards = args.cardSelector ? [...el.querySelectorAll(args.cardSelector)] : [el];
          const potentialClipping = [];
          for (const card of cards.filter(visible)) {
            const box = rect(card);
            for (const item of card.querySelectorAll('h1,h2,h3,h4,h5,h6,p,a,button,label')) {
              if (!visible(item) || item.closest('[aria-hidden="true"]')) continue;
              if (item.closest('.swiper-slide:not(.swiper-slide-visible):not(.swiper-slide-active)')) continue;
              const style = getComputedStyle(item);
              if (style.textOverflow === 'ellipsis' || (style.webkitLineClamp && style.webkitLineClamp !== 'none')) continue;
              const range = document.createRange();
              range.selectNodeContents(item);
              const outside = [...range.getClientRects()].some(r => r.width > 0 && r.height > 0 &&
                (r.right > box.right + 2 || r.left < box.left - 2 || r.bottom > box.bottom + 2 || r.top < box.top - 2));
              if (outside) potentialClipping.push({ text: item.textContent.trim().slice(0, 60), tag: item.tagName.toLowerCase() });
            }
          }
          const geometry = e => {
            const b = rect(e), s = getComputedStyle(e);
            return { x: round(b.x - rect(el).x), y: round(b.y - rect(el).y), w: round(b.width), h: round(b.height),
              font: s.fontSize, lineHeight: s.lineHeight, weight: s.fontWeight, gap: s.gap,
              padding: s.padding, columns: s.gridTemplateColumns, display: s.display };
          };
          const stress = args.stress ? await (async () => {
            // Keep DOM nodes/listeners intact. Grow one visible representative per type,
            // with a realistic long word, then restore the exact original text.
            const selected = [];
            for (const group of ['h1,h2','h3,h4,h5,h6','p','a,button','label','li']) {
              const els = [...el.querySelectorAll(group)].filter(e => visible(e) &&
                !e.closest('[aria-hidden="true"],[contenteditable],.swiper-slide:not(.swiper-slide-active):not(.swiper-slide-visible)') &&
                !selected.some(x => x.contains(e) || e.contains(x)) && e.textContent.trim().length > 0);
              els.sort((a,b) => b.textContent.trim().length - a.textContent.trim().length);
              if (els[0]) selected.push(els[0]);
            }
            // Generic text wrappers, if the block has no semantic text elements.
            if (!selected.length) {
              const fallback = [...el.querySelectorAll('div,span')].find(e => visible(e) &&
                [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim()) && !e.closest('[aria-hidden="true"]'));
              if (fallback) selected.push(fallback);
            }
            const originals = [];
            for (const e of selected) {
              const walker = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
              let n, best = null;
              while ((n = walker.nextNode())) {
                if (n.data.trim() && !n.parentElement.closest('script,style,svg,[aria-hidden="true"]') &&
                    (!best || n.data.trim().length > best.data.trim().length)) best = n;
              }
              if (best) originals.push([e,best,best.data]);
            }
            const overflow = () => ({
              document: Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth),
              section: Math.max(0, el.scrollWidth - el.clientWidth)
            });
            const problems = () => originals.flatMap(([e,node,original]) => {
              const range = document.createRange(); range.selectNodeContents(e);
              const boxes = [...range.getClientRects()].filter(r=>r.width>0 && r.height>0);
              const boundary = args.cardSelector ? e.closest(args.cardSelector) || el : el;
              // Consider card/root and ancestors that intentionally clip; report as review,
              // not failure for ellipsis/line-clamp (those can be design requirements).
              const limits = [boundary];
              for(let a=e; a && a!==boundary && el.contains(a); a=a.parentElement) {
                const css=getComputedStyle(a);
                if(css.textOverflow==='ellipsis' || (css.webkitLineClamp && css.webkitLineClamp!=='none')) return [];
                if(/hidden|clip/.test(css.overflowX+' '+css.overflowY)) limits.push(a);
              }
              const outside = limits.some(a=>{
                const r=rect(a);
                return boxes.some(b=>b.left<r.left-2||b.right>r.right+2||b.top<r.top-2||b.bottom>r.bottom+2);
              });
              const own=getComputedStyle(e);
              const clipped=own.textOverflow!=='ellipsis' && own.display!=='inline' &&
                (e.scrollWidth>e.clientWidth+2 || e.scrollHeight>e.clientHeight+2);
              const nearby=[...boundary.querySelectorAll('h1,h2,h3,h4,h5,h6,p,a,button,label,li')].filter(peer=>
                peer!==e && !peer.contains(e) && !e.contains(peer) && visible(peer) && !peer.closest('[aria-hidden="true"]'));
              const overlaps=nearby.some(peer=>{
                const other=document.createRange(); other.selectNodeContents(peer);
                return [...other.getClientRects()].some(b=>boxes.some(a=>
                  Math.min(a.right,b.right)-Math.max(a.left,b.left)>2 &&
                  Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>2));
              });
              return outside||clipped||overlaps ? [{tag:e.tagName.toLowerCase(),text:original.trim().slice(0,60)}] : [];
            });
            const before = overflow(), beforeProblems=problems();
            let after, afterProblems;
            try {
              for (const [e,node,original] of originals) {
                const text = original.trim();
                node.data = original + ' ' + text + (e===originals[0][0] ? ' дополнительныехарактеристики' : '');
              }
              await frame(); await frame();
              after=overflow(); afterProblems=problems();
            } finally {
              for(const [e,node,original] of originals) node.data=original;
              await frame(); await frame();
            }
            return {
              testedTextElements: originals.length,
              addedDocumentOverflow: Math.max(0,after.document-before.document),
              addedSectionOverflow: Math.max(0,after.section-before.section),
              possibleClipping: afterProblems.filter(x=>!beforeProblems.some(y=>x.tag===y.tag&&x.text===y.text))
            };
          })() : null;
          const metrics = args.isRef ? {
            root: geometry(el),
            elements: args.measure.map(sel => {
              const list = [...el.querySelectorAll(sel)];
              return { selector: sel, count: list.length, first: list[0] ? geometry(list[0]) : null };
            }),
            sources, backgrounds: [...backgroundSources]
          } : null;
          return {
            documentOverflow: Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth),
            sectionOverflow: Math.max(0, el.scrollWidth - el.clientWidth),
            duplicateIds: [...new Set(duplicateIds)], broken, potentialClipping: potentialClipping.slice(0, 10),
            hiddenSection: !visible(el) || rect(el).width === 0 || rect(el).height === 0, metrics, stress,
            sources: [...sources, ...backgroundSources]
          };
        } finally {
          for (const [img, loading] of originalLoading) {
            if (loading === null) img.removeAttribute('loading'); else img.setAttribute('loading', loading);
          }
        }
      }, { isRef: refs.includes(width), stress: (stressWidths || []).includes(width), measure, cardSelector });
      for (const source of data.sources) assets.add(source);
      const row = { width, documentOverflow: data.documentOverflow, sectionOverflow: data.sectionOverflow,
        duplicateIds: data.duplicateIds, brokenImages: data.broken, hiddenSection: data.hiddenSection,
        potentialClipping: data.potentialClipping };
      rows.push(row);
      if (data.stress) stressTests.push({width,...data.stress});
      if (data.metrics) measurements.push({ width, ...data.metrics });
      if (screenshots && refs.includes(width)) {
        const name = screenshots.replace(/[/\\]$/, '') + '/section-' + width + '.png';
        await root.screenshot({ path: name, animations: 'disabled', caret: 'hide', timeout: 15000 });
        images.push({ width, path: name });
      }
    }
  } finally {
    page.off('pageerror', onError); page.off('response', onResponse);
    page.off('requestfailed', onRequestFailed); page.off('console', onConsole);
  }
  const findings = rows.filter(r => r.documentOverflow > 1 || r.sectionOverflow > 1 || r.duplicateIds.length ||
    r.brokenImages.length || r.hiddenSection || r.potentialClipping.length);
  const stressFindings = stressTests.filter(r=>r.addedDocumentOverflow>1 || r.addedSectionOverflow>1 || r.possibleClipping.length);
  const resourceFailures = [...httpErrors].filter(x => assets.has(x.replace(/^\d+ /, '')));
  // Potential clipping/section overflow can be deliberate for decorations/carousels;
  // document-wide errors may come from unrelated blocks. Keep them as findings, not proof of a regression.
  return {
    mode: config.mode, selector, tested: rows.map(row => row.width), referenceWidths: refs,
    findings, stressTests, stressFindings, resourceFailures, pageHttpErrors: [...httpErrors], pageErrors: [...errors], consoleErrors: [...consoleErrors],
    screenshots: images, measurements,
    status: findings.length || stressFindings.length || resourceFailures.length || httpErrors.size || errors.size || consoleErrors.size ? 'review-findings' : 'no-automatic-findings',
    limitations: 'Automated geometry/resource check only. Compare reference screenshots with Figma and verify changed interactive states manually.'
  };
};
