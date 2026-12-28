import { Offcanvas } from '../../../js/vendors.js';

const pageSize = 12;
const initialized = new WeakSet();

function matchesFilters(product, filters) {
  return Array.from(filters).every(([name, values]) => {
    const bound = name.match(/-(min|max)$/);
    if (bound) {
      const value = product.facets[name.slice(0, bound.index)];
      const limit = Number(values[0]);
      return typeof value === 'number' && (bound[1] === 'min' ? value >= limit : value <= limit);
    }

    const facet = product.facets[name];
    if (typeof facet === 'number') return facet === Number(values[0]);
    return values.some((value) => [].concat(facet).includes(value.replaceAll('\u00a0', ' ')));
  });
}

export default function initCatalogDemo() {
  document.querySelectorAll('[data-hs-catalog-demo]').forEach((section) => {
    if (initialized.has(section)) return;

    const main = section.closest('main');
    const grid = section.querySelector('[data-hs-catalog-grid]');
    const form = section.querySelector('#hs-catalog-filter-form');
    const pagination = section.querySelector('[data-hs-catalog-pages]');
    const status = section.querySelector('[data-hs-catalog-status]');
    const heading = section.querySelector('#hs-catalog-products-title');
    const pageLinks = Array.from(pagination.querySelectorAll('[data-hs-catalog-page]'));
    const nextLink = pagination.querySelector('[data-hs-catalog-next]');
    const promos = Array.from(grid.querySelectorAll('[data-hs-catalog-promo-after]'));
    const products = Array.from(grid.querySelectorAll('[data-hs-catalog-item]'), (card) => ({
      card,
      type: card.dataset.hsCatalogItem,
      facets: { ...JSON.parse(card.dataset.hsCatalogFacets), price: Number(card.dataset.hsCatalogPrice) },
    }));
    const filters = new Map();
    const query = new URLSearchParams(location.search);
    const requestedPage = Number(query.get('page'));
    const requestedType = Array.from(main.querySelectorAll('[name="hs-catalog-product-type"]'))
      .find((input) => input.value === query.get('type'));
    if (requestedType) requestedType.checked = true;
    let page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
    let visibleCards = [];
    let columns;

    const placePromos = (nextColumns) => {
      columns = nextColumns;
      let previousSlot = 0;
      promos.forEach((promo, index) => {
        promo.hidden = visibleCards.length === 0;
        if (promo.hidden) return;

        // Round the slot up to the end of a row, or stop at the last available card.
        const preferredSlot = Number(promo.dataset.hsCatalogPromoAfter);
        const slot = Math.min(Math.ceil(preferredSlot / columns) * columns, visibleCards.length);
        const anchor = slot === previousSlot ? promos[index - 1] : visibleCards[slot - 1];
        if (anchor.nextElementSibling !== promo) {
          const focused = document.activeElement;
          anchor.after(promo);
          if (promo.contains(focused)) focused.focus({ preventScroll: true });
        }
        previousSlot = slot;
      });
    };
    const readColumns = () => Number(getComputedStyle(grid).getPropertyValue('--hs-catalog-columns'));

    const render = () => {
      const type = main.querySelector('[name="hs-catalog-product-type"]:checked')?.value ?? 'all';
      const sort = section.querySelector('[name="hs-catalog-sort"]:checked')?.value;
      const matches = products.filter((product) =>
        (type === 'all' || product.type === type) && matchesFilters(product, filters),
      );
      if (sort === 'price-asc') matches.sort((left, right) => left.facets.price - right.facets.price);
      if (sort === 'price-desc') matches.sort((left, right) => right.facets.price - left.facets.price);

      const pageCount = Math.ceil(matches.length / pageSize);
      page = Math.min(page, pageCount || 1);
      const start = (page - 1) * pageSize;
      visibleCards = matches.slice(start, start + pageSize).map(({ card }) => card);
      const visible = new Set(visibleCards);
      products.forEach(({ card }) => { card.hidden = !visible.has(card); });

      grid.hidden = matches.length === 0;
      grid.prepend(...visibleCards);
      placePromos(readColumns());
      status.classList.toggle('visually-hidden', matches.length > 0);
      status.textContent = matches.length
        ? `Найдено товаров: ${matches.length}. Страница ${page} из ${pageCount}.`
        : 'По выбранным параметрам ничего не найдено.';

      pagination.hidden = pageCount <= 1;
      pageLinks.forEach((link) => {
        const number = Number(link.dataset.hsCatalogPage);
        link.hidden = number > pageCount;
        if (number === page) link.setAttribute('aria-current', 'page');
        else link.removeAttribute('aria-current');
      });
      nextLink.hidden = page >= pageCount;
      if (!nextLink.hidden) nextLink.href = pageLinks[page].getAttribute('href');
    };

    const applyFilters = (entries) => {
      filters.clear();
      entries.forEach(([name, value]) => {
        if (!filters.has(name)) filters.set(name, []);
        filters.get(name).push(value);
      });
      page = 1;
      render();
      form.dispatchEvent(new CustomEvent('hs:catalog-filters', { bubbles: true, detail: { entries } }));
    };

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      applyFilters(Array.from(new FormData(form)).filter(([, value]) => value !== ''));
      Offcanvas.getInstance(form.closest('.offcanvas-xl'))?.hide();
    });
    form.addEventListener('reset', () => queueMicrotask(() => applyFilters([])));
    main.addEventListener('change', ({ target }) => {
      if (target.name === 'hs-catalog-product-type') form.reset();
      if (target.name === 'hs-catalog-sort') {
        page = 1;
        render();
      }
    });
    pagination.addEventListener('click', (event) => {
      const link = event.target.closest('a');
      if (!link || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;

      event.preventDefault();
      const selected = link === nextLink ? page + 1 : Number(link.dataset.hsCatalogPage);
      if (page === selected) return;

      page = selected;
      render();
      heading.focus();
      heading.scrollIntoView({ block: 'center' });
    });

    initialized.add(section);
    render();
    window.addEventListener('resize', () => {
      const nextColumns = readColumns();
      if (nextColumns !== columns) placePromos(nextColumns);
    });
  });
}
