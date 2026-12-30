import { Swiper, SwiperModules } from '../../../js/vendors.js';
import { bindProductGridCart } from '../../../ui/product-card/product-card.js';
import { changeQuantity } from '../../../ui/quantity/quantity.js';

function initGallery(gallery) {
  const rail = gallery.querySelector('[data-hs-product-slider]');
  const thumbs = gallery.querySelector('[data-hs-product-thumbs]');
  const template = gallery.querySelector('[data-hs-product-thumb]');
  const photos = [...rail.querySelectorAll('[data-hs-product-photo] img')];
  if (photos.length < 2) return;
  const thumbnails = photos.map((photo, index) => {
    const button = template.content.firstElementChild.cloneNode(true);
    button.setAttribute('aria-label', photo.alt || 'Фото ' + (index + 1));
    button.querySelector('img').src = photo.currentSrc || photo.src;
    return button;
  });
  thumbs.replaceChildren(...thumbnails);
  gallery.classList.add('hs-product-gallery--multiple');

  const fontSize = parseFloat(getComputedStyle(document.documentElement).fontSize);
  const slider = new Swiper(rail, {
    modules: [SwiperModules.A11y],
    slidesPerView: 'auto',
    spaceBetween: fontSize / 2,
    watchOverflow: true,
    breakpoints: { 768: { slidesPerView: 1, spaceBetween: 0 } },
  });
  const sync = () => {
    thumbnails.forEach((thumb, index) => {
      if (index === slider.activeIndex) thumb.setAttribute('aria-current', 'true');
      else thumb.removeAttribute('aria-current');
    });
  };
  thumbnails.forEach((button, index) => button.addEventListener('click', () => slider.slideTo(index)));
  slider.on('slideChange', sync);
  sync();
}

function initSticky(product) {
  const sticky = product.querySelector('[data-hs-product-sticky]');
  const hero = product.querySelector('[data-hs-product-hero]');
  const header = document.querySelector('.hs-header__bar');
  const dock = document.querySelector('.hs-dock');
  const mobile = matchMedia('(max-width: 767.98px)');
  const desktop = matchMedia('(min-width: 1200px)');
  const links = [...product.querySelectorAll('.hs-product-detail__navigation a')];
  const destinations = [...new Set(links.map((link) => link.hash))].map((hash) => product.querySelector(hash)).filter(Boolean);
  destinations.sort((first, second) => first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1);

  function sync() {
    const barOffset = desktop.matches && header ? Math.max(0, header.getBoundingClientRect().bottom) : 0;
    const dockHeight = mobile.matches && dock && getComputedStyle(dock).visibility === 'visible'
      ? dock.getBoundingClientRect().height
      : 0;
    sticky.style.setProperty('--hs-product-top', barOffset + 'px');
    sticky.style.setProperty('--hs-product-bottom', dockHeight + 'px');
    const show = mobile.matches || hero.getBoundingClientRect().bottom <= barOffset;
    sticky.classList.toggle('hs-product-sticky--active', show);
    sticky.inert = !show;
    const height = sticky.getBoundingClientRect().height;
    // Корневая прокрутка уже учитывает закреплённую шапку через scroll-padding.
    const rootPadding = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    const pinnedHeader = desktop.matches && header ? header.getBoundingClientRect().height : 0;
    const offset = mobile.matches ? 0 : height + Math.max(0, pinnedHeader - rootPadding);
    product.style.setProperty('--hs-product-anchor-offset', offset + 'px');
    document.body.style.setProperty('--hs-product-mobile-space', (mobile.matches ? height : 0) + 'px');

    const active = destinations.findLast((section) => section.getBoundingClientRect().top <= (mobile.matches ? 0 : barOffset + height) + 12);
    const activeLink = active ? '#' + active.id : links[0]?.hash;
    links.forEach((link) => {
      if (link.hash === activeLink) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }

  let frame;
  const schedule = () => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = null;
      sync();
    });
  };
  const observer = new ResizeObserver(schedule);
  [hero, sticky, header, dock].filter(Boolean).forEach((element) => observer.observe(element));
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule, { passive: true });
  sticky.hidden = false;
  sync();
  const initialSection = destinations.find((section) => '#' + section.id === location.hash);
  if (initialSection && !mobile.matches) {
    requestAnimationFrame(() => initialSection.scrollIntoView({ block: 'start', behavior: 'instant' }));
  }
}

function initForms(product) {
  const { hsProductId, hsCartName, hsCartSku, hsProductImage, hsProductPackage } = product.dataset;
  product.querySelectorAll('[data-hs-product-form]').forEach((form) => {
    form.elements.product.value = hsProductId;
    form.elements.sku.value = hsCartSku;
    if (form.elements.productName) form.elements.productName.value = hsCartName;
  });
  product.querySelectorAll('[data-hs-product-form-name]').forEach((field) => { field.textContent = hsCartName; });
  product.querySelectorAll('[data-hs-product-form-sku]').forEach((field) => {
    field.textContent = hsCartSku ? 'Артикул ' + hsCartSku : '';
    field.hidden = !hsCartSku;
  });
  product.querySelectorAll('[data-hs-product-form-image]').forEach((image) => {
    if (hsProductImage) {
      image.src = hsProductImage;
      image.hidden = false;
    }
  });
  product.querySelectorAll('[data-hs-product-form-package]').forEach((field) => {
    field.textContent = hsProductPackage ? 'Упаковка: ' + hsProductPackage : '';
    field.hidden = !hsProductPackage;
  });

  const carry = product.querySelector('[data-hs-product-carry]');
  carry?.addEventListener('change', () => {
    const lift = product.querySelector('[data-hs-product-lift]');
    lift.hidden = !carry.checked;
    lift.querySelectorAll('input').forEach((input) => { input.disabled = !carry.checked; });
  });

  const review = product.querySelector('[data-hs-product-review-text]');
  review?.addEventListener('input', () => {
    product.querySelector('[data-hs-product-review-count]').textContent =
      review.value.length.toLocaleString('ru-RU') + ' / ' + review.maxLength.toLocaleString('ru-RU');
  });

  const invoice = product.querySelector('#hs-product-invoice');
  if (invoice) {
    const form = invoice.querySelector('form');
    const header = invoice.querySelector('[data-hs-product-form-header]');
    const success = invoice.querySelector('[data-hs-product-invoice-success]');
    invoice.addEventListener('hs:invoice-confirmed', (event) => {
      if (event.target !== form || !invoice.classList.contains('show')) return;
      success.querySelector('[data-hs-product-invoice-quantity]').textContent = form.elements.quantity.value;
      header.hidden = true;
      form.hidden = true;
      success.hidden = false;
      invoice.setAttribute('aria-labelledby', 'hs-product-invoice-success-title');
      success.querySelector('h2').focus();
    });
    invoice.addEventListener('hidden.bs.modal', () => {
      if (success.hidden) return;
      success.hidden = true;
      header.hidden = false;
      form.hidden = false;
      invoice.setAttribute('aria-labelledby', 'hs-product-invoice-title');
      form.reset();
    });
  }
  const videoModal = product.querySelector('#hs-product-video-modal');
  videoModal?.addEventListener('hide.bs.modal', () => videoModal.querySelector('video')?.pause());
}

export default function initProductDetail() {
  const product = document.querySelector('[data-hs-product-detail]');
  if (!product || product.dataset.hsReady) return;
  product.dataset.hsReady = 'true';

  const gallery = product.querySelector('[data-hs-product-gallery]');
  if (gallery) initGallery(gallery);
  product.querySelectorAll('[data-hs-purchase], [data-hs-product-sticky], [data-hs-product-bundle]').forEach(bindProductGridCart);
  initForms(product);
  initSticky(product);

  product.addEventListener('shown.bs.tab', (event) => {
    if (!event.target.closest('.hs-product-purchase__tabs')) return;
    const business = event.target.id === 'hs-product-business-tab';
    product.querySelectorAll('[data-hs-product-monthly], [data-hs-product-sticky-personal], [data-hs-product-retail-service]').forEach((item) => { item.hidden = business; });
    product.querySelectorAll('[data-hs-product-sticky-business], [data-hs-product-business-service]').forEach((item) => { item.hidden = !business; });
  });

  const copy = product.querySelector('[data-hs-product-copy]');
  copy?.addEventListener('click', async () => {
    const status = product.querySelector('[data-hs-product-copy-status]');
    try {
      await navigator.clipboard.writeText(copy.dataset.hsProductCopy);
      status.textContent = 'Промокод скопирован.';
    } catch {
      status.textContent = 'Не удалось скопировать. Выделите код и скопируйте его вручную.';
      const range = document.createRange();
      range.selectNodeContents(copy.querySelector('strong'));
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
    }
  });

  const extraReviews = [...product.querySelectorAll('[data-hs-product-review-extra]')];
  const more = product.querySelector('[data-hs-product-more-reviews]');
  if (more && extraReviews.length) {
    more.disabled = false;
    more.addEventListener('click', () => {
      extraReviews.forEach((review) => { review.hidden = false; });
      const first = extraReviews[0].querySelector('h3');
      first.tabIndex = -1;
      first.focus();
      more.hidden = true;
    });
  }

  product.addEventListener('click', (event) => {
    const control = event.target.closest('[data-hs-quantity-step]');
    if (control) changeQuantity(control);
  });
}
