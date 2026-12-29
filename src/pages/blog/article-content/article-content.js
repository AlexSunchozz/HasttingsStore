import { emitProductCart } from '../../../ui/product-card/product-card.js';

const initialized = new WeakSet();

export default function initArticleContent() {
  document.querySelectorAll('.hs-article').forEach((article) => {
    if (initialized.has(article)) return;
    initialized.add(article);

    article.addEventListener('click', (event) => {
      const button = event.target.closest('.hs-product-card--editorial [data-hs-product-cart]');
      if (button) emitProductCart(button);
    });

    initContents(article);
    initShareLinks(article);
  });
}

function initContents(article) {
  const prose = article.querySelector('.hs-article__prose');
  if (!prose) return;

  const links = Array.from(article.querySelectorAll('.hs-article__contents a[href^="#"]'))
    .map((link) => ({ link, heading: document.getElementById(link.hash.slice(1)) }))
    .filter(({ heading }) => prose.contains(heading))
    .reverse();
  if (!links.length) return;

  let active;
  let frame;
  const update = () => {
    frame = undefined;
    const offset = (parseFloat(getComputedStyle(document.documentElement).scrollPaddingBlockStart) || 0) + 1;
    const next = prose.getBoundingClientRect().bottom > offset
      ? links.find(({ heading }) => heading.getBoundingClientRect().top <= offset)
      : undefined;
    if (active === next) return;

    active?.link.removeAttribute('aria-current');
    next?.link.setAttribute('aria-current', 'location');
    active = next;
  };
  const scheduleUpdate = () => {
    if (frame === undefined) frame = requestAnimationFrame(update);
  };

  window.addEventListener('scroll', scheduleUpdate, { passive: true });
  window.addEventListener('resize', scheduleUpdate);
  window.addEventListener('pageshow', scheduleUpdate);
  update();
}

function initShareLinks(article) {
  const share = article.querySelector('[data-hs-article-share]');
  if (!share) return;

  const pageUrl = new URL(document.querySelector('link[rel="canonical"]')?.href || location.href);
  pageUrl.hash = '';
  const serviceUrls = {
    telegram: new URL('https://t.me/share/url'),
    max: new URL('https://max.ru/:share'),
    vk: new URL('https://vk.com/share.php'),
  };

  share.querySelectorAll('[data-hs-share-service]').forEach((link) => {
    const service = link.dataset.hsShareService;
    const url = serviceUrls[service];
    if (!url || link.hasAttribute('href')) return;

    url.searchParams.set(service === 'max' ? 'text' : 'url', pageUrl.href);
    link.href = url.href;
  });
  share.hidden = false;
}
