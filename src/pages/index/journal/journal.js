import { Swiper, SwiperModules } from '../../../js/vendors.js';

export default function initJournal() {
  document.querySelectorAll('[data-hs-journal-slider]').forEach((rail) => {
    if (rail.swiper) return;

    const readGap = () => parseFloat(getComputedStyle(rail).columnGap);
    const updateTabStop = ({ isLocked }) => {
      rail.toggleAttribute('tabindex', !isLocked);
      if (!isLocked) rail.tabIndex = 0;
    };
    const swiper = new Swiper(rail, {
      modules: [SwiperModules.A11y, SwiperModules.Keyboard],
      slidesPerView: 'auto',
      spaceBetween: readGap(),
      speed: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 300,
      keyboard: { enabled: false, pageUpDown: false },
      a11y: {
        containerRoleDescriptionMessage: 'Карусель',
        slideLabelMessage: '{{index}} из {{slidesLength}}',
      },
      on: {
        init: updateTabStop,
        lock: updateTabStop,
        unlock: updateTabStop,
        beforeResize(instance) {
          instance.params.spaceBetween = readGap();
        },
      },
    });

    const listeners = new AbortController();
    rail.addEventListener('focus', () => swiper.keyboard.enable(), { signal: listeners.signal });
    rail.addEventListener('blur', () => swiper.keyboard.disable(), { signal: listeners.signal });
    swiper.on('destroy', () => listeners.abort());
  });
}
