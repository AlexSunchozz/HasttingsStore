import bindRailFilter from '../../../js/filter-rail.js';
import { Swiper, SwiperModules, SwiperNavigation } from '../../../js/vendors.js';
import { bindProductGridCart } from '../../../ui/product-card/product-card.js';

const initialized = new WeakSet();

export default function initFeaturedProducts() {
  document.querySelectorAll('[data-hs-featured-products]').forEach((section) => {
    const rail = section.querySelector('[data-hs-featured-slider]');
    if (!rail || initialized.has(rail)) return;
    initialized.add(rail);
    bindProductGridCart(rail);

    if (!rail.hasAttribute('data-hs-featured-grid')) {
      initCarousel(section, rail);
      return;
    }

    bindRailFilter({
      filters: section.querySelector('[data-hs-featured-filters]'),
      rail,
      empty: section.querySelector('[data-hs-featured-empty]'),
      controlAttribute: 'data-hs-featured-filter',
      itemAttribute: 'data-hs-featured-brand',
    });

    // Keep keyboard focus visible even when a drag ends outside the carousel.
    rail.addEventListener('focusin', ({ target }) => {
      const swiper = rail.swiper;
      if (!swiper || !target.matches(':focus-visible')) return;

      const slideIndex = swiper.slides.indexOf(target.closest('[data-hs-featured-brand]'));
      if (slideIndex < 0) return;

      rail.scrollLeft = 0;
      const control = target.getBoundingClientRect();
      const viewport = rail.getBoundingClientRect();
      if (control.left < viewport.left || control.right > viewport.right) swiper.slideTo(slideIndex, 0);
    });

    const tablet = matchMedia('(min-width: 768px)');
    const syncCarousel = () => {
      if (tablet.matches) {
        initCarousel(section, rail);
      } else {
        rail.swiper?.destroy(true, true);
      }
    };

    syncCarousel();
    tablet.addEventListener('change', syncCarousel);
  });
}

function initCarousel(section, rail) {
  if (rail.swiper) return;

  const readGap = () => parseFloat(getComputedStyle(rail).columnGap);
  const previous = section.querySelector('[data-hs-featured-prev]');
  const next = section.querySelector('[data-hs-featured-next]');
  new Swiper(rail, {
    modules: [SwiperNavigation, SwiperModules.A11y],
    slidesPerView: 'auto',
    spaceBetween: readGap(),
    speed: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 300,
    navigation: previous && next ? { prevEl: previous, nextEl: next } : false,
    a11y: {
      slideRole: rail.hasAttribute('data-hs-featured-grid') ? 'article' : 'group',
      containerRoleDescriptionMessage: rail.dataset.hsFeaturedDescription || 'Карусель товаров',
      prevSlideMessage: previous?.getAttribute('aria-label'),
      nextSlideMessage: next?.getAttribute('aria-label'),
      slideLabelMessage: '{{index}} из {{slidesLength}}',
    },
    on: {
      beforeResize(instance) {
        instance.params.spaceBetween = readGap();
      },
    },
  });
}
