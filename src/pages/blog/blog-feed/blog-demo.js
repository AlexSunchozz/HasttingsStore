const initializedFeeds = new WeakSet();
const batchSize = 4;

export default function initBlogDemo() {
  document.querySelectorAll('[data-hs-blog-demo]').forEach((feed) => {
    if (initializedFeeds.has(feed)) return;

    const form = feed.querySelector('[data-hs-blog-filters]');
    const grid = feed.querySelector('[data-hs-blog-grid]');
    const more = feed.querySelector('[data-hs-blog-more]');
    const empty = feed.querySelector('[data-hs-blog-empty]');
    const status = feed.querySelector('[data-hs-blog-status]');
    const category = form?.elements.namedItem('hs-blog-category');
    if (!category || !grid || !more || !empty || !status) return;

    const entries = Array.from(grid.querySelectorAll('[data-hs-blog-categories]'), (element) => ({
      element,
      categories: element.dataset.hsBlogCategories.split(/\s+/),
    }));
    const tablet = matchMedia('(min-width: 768px)');
    let extra = 0;

    function render(announce = false) {
      const selected = category.value;
      const limit = (tablet.matches ? 12 : 8) + extra;
      const visible = [];
      let total = 0;

      for (const entry of entries) {
        const matches = selected === 'all' || entry.categories.includes(selected);
        if (matches) total += 1;
        entry.element.hidden = !matches || total > limit;
        if (!entry.element.hidden) visible.push(entry.element);
      }

      grid.hidden = total === 0;
      empty.hidden = total > 0;
      more.hidden = visible.length >= total;
      if (announce) status.textContent = total ? `Показано статей: ${visible.length} из ${total}` : empty.textContent;
      return visible;
    }

    const reset = () => {
      extra = 0;
      render(true);
    };

    form.addEventListener('submit', (event) => event.preventDefault());
    form.addEventListener('change', reset);
    form.addEventListener('focusin', (event) => {
      if (!tablet.matches) event.target.closest('.hs-choice-tag')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    });
    more.addEventListener('click', () => {
      const previous = (tablet.matches ? 12 : 8) + extra;
      extra += batchSize;
      const heading = render(true)[previous]?.querySelector('h3');
      if (heading) {
        heading.tabIndex = -1;
        heading.focus();
      }
    });
    tablet.addEventListener('change', () => {
      const checked = form.querySelector('input:checked');
      if (checked?.closest('.hs-choice-tag')?.getClientRects().length === 0) {
        category.value = 'all';
        extra = 0;
      }
      render();
    });

    feed.setAttribute('data-hs-blog-ready', '');
    render();
    initializedFeeds.add(feed);
  });
}
