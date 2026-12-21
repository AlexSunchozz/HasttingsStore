import { Swiper, SwiperModules, SwiperNavigation } from '../../../js/vendors.js';

export default function initFeaturedProducts() {
  document.querySelectorAll('[data-hs-featured-products]').forEach((section) => {
    const rail = section.querySelector('[data-hs-featured-slider]');
    if (rail.swiper) return;

    const readGap = () => parseFloat(getComputedStyle(rail).columnGap);
    const swiper = new Swiper(rail, {
      modules: [SwiperNavigation, SwiperModules.A11y],
      slidesPerView: 'auto',
      spaceBetween: readGap(),
      speed: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 300,
      navigation: {
        prevEl: section.querySelector('[data-hs-featured-prev]'),
        nextEl: section.querySelector('[data-hs-featured-next]'),
      },
      a11y: {
        containerRoleDescriptionMessage: 'Карусель товаров',
        prevSlideMessage: 'Предыдущие товары',
        nextSlideMessage: 'Следующие товары',
        slideLabelMessage: '{{index}} из {{slidesLength}}',
      },
      on: {
        beforeResize(instance) {
          instance.params.spaceBetween = readGap();
        },
      },
    });

    const listeners = new AbortController();
    section.addEventListener('click', (event) => {
      const button = event.target.closest('[data-hs-featured-cart]');
      if (!button || !swiper.allowClick) return;
      button.dispatchEvent(
        new CustomEvent('hs:add-to-cart', {
          bubbles: true,
          detail: { product: button.dataset.hsFeaturedCart },
        }),
      );
    }, { signal: listeners.signal });
    swiper.on('destroy', () => listeners.abort());
  });
}
