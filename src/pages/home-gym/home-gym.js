import bindRailFilter from '../../js/filter-rail.js';
import { bindProductGridCart } from '../../ui/product-card/product-card.js';

const initialized = new WeakSet();

export default function initHomeGym() {
  document.querySelectorAll('[data-hs-home-gym-products]').forEach(bindProductGridCart);

  document.querySelectorAll('[data-hs-home-gym-layouts]').forEach((section) => {
    if (initialized.has(section)) return;
    initialized.add(section);
    bindRailFilter({
      filters: section.querySelector('.hs-home-gym__filters'),
      rail: section.querySelector('[data-hs-journal-slider]'),
      empty: section.querySelector('[data-hs-home-gym-empty]'),
      controlAttribute: 'data-hs-home-gym-filter',
      itemAttribute: 'data-hs-home-gym-area',
    });
  });
}
