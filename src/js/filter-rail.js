export default function bindRailFilter({ filters, rail, empty, controlAttribute, itemAttribute, signal }) {
  if (!filters || !rail || !empty) return;

  if (!rail.querySelector(`[${itemAttribute}]`)) {
    empty.hidden = false;
    rail.hidden = true;
  }

  filters.addEventListener('click', (event) => {
    const active = event.target.closest(`[${controlAttribute}]`);
    if (!active || active.getAttribute('aria-pressed') === 'true') return;

    const filter = active.getAttribute(controlAttribute);
    filters.querySelectorAll(`[${controlAttribute}]`).forEach((button) => {
      button.setAttribute('aria-pressed', String(button === active));
    });

    let hasResults = false;
    rail.querySelectorAll(`[${itemAttribute}]`).forEach((card) => {
      card.hidden = filter !== 'all' && card.getAttribute(itemAttribute) !== filter;
      hasResults ||= !card.hidden;
    });

    empty.hidden = hasResults;
    rail.hidden = !hasResults;
    if (hasResults && rail.swiper) {
      rail.swiper.update();
      rail.swiper.slideTo(0, 0);
    }
  }, { signal });
}
