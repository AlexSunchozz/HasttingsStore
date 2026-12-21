import { Swiper, SwiperModules, SwiperNavigation } from '../../../js/vendors.js';

const initialized = new WeakSet();

export default function initSpecialOffers() {
  const tablet = matchMedia('(min-width: 768px)');

  document.querySelectorAll('[data-hs-special-offers]').forEach((section) => {
    const rail = section.querySelector('[data-hs-offers-slider]');
    if (!rail || initialized.has(rail)) return;
    initialized.add(rail);

    const readGap = () => parseFloat(getComputedStyle(rail).columnGap);
    const syncCarousel = () => {
      if (!tablet.matches) {
        rail.swiper?.destroy(true, true);
        return;
      }
      if (rail.swiper) return;

      new Swiper(rail, {
        modules: [SwiperNavigation, SwiperModules.A11y],
        slidesPerView: 'auto',
        spaceBetween: readGap(),
        speed: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 300,
        navigation: {
          prevEl: section.querySelector('[data-hs-offers-prev]'),
          nextEl: section.querySelector('[data-hs-offers-next]'),
        },
        a11y: {
          slideRole: 'article',
          containerRoleDescriptionMessage: 'Карусель спецпредложений',
          prevSlideMessage: 'Предыдущее спецпредложение',
          nextSlideMessage: 'Следующее спецпредложение',
          slideLabelMessage: '{{index}} из {{slidesLength}}',
        },
        on: {
          beforeResize(instance) {
            instance.params.spaceBetween = readGap();
          },
        },
      });
    };

    syncCarousel();
    tablet.addEventListener('change', syncCarousel);
  });
}
