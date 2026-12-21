import { Swiper, SwiperModules } from '../../../js/vendors.js';
export default function initHero() {
  document.querySelectorAll('[data-hs-slider]').forEach((root) => {
    if (root.swiper) return;
    const update = (swiper) => {
      for (const slide of swiper.slides) slide.inert = slide !== swiper.slides[swiper.activeIndex];
    };
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const slider = new Swiper(root, {
      modules: Object.values(SwiperModules),
      initialSlide: 0,
      autoplay: !reducedMotion && root.querySelectorAll('.swiper-slide').length > 1
        ? { delay: 5000, disableOnInteraction: false }
        : false,
        // autoplay: false,
      autoHeight: true,
      rewind: true,
      keyboard: { enabled: true },
      speed: reducedMotion ? 0 : 300,
      pagination: { el: root.querySelector('[data-hs-dots]'), clickable: true },
      a11y: { paginationBulletMessage: 'Слайд {{index}}', slideLabelMessage: '{{index}} из {{slidesLength}}' },
      on: { init: update, slideChange: update },
    });
    const observer = new ResizeObserver(() => {
      if (!slider.destroyed) slider.updateAutoHeight();
    });
    slider.slides.forEach((slide) => observer.observe(slide));
    slider.on('destroy', () => observer.disconnect());
    document.fonts.ready.then(() => {
      if (!slider.destroyed) slider.updateAutoHeight();
    });
  });
}
