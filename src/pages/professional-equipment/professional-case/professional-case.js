import { Modal, Swiper, SwiperModules } from '../../../js/vendors.js';

const initialized = new WeakSet();

function fillFields(container, values) {
  container.querySelectorAll('[data-hs-case-field]').forEach((field) => {
    field.textContent = values[field.dataset.hsCaseField] ?? '';
  });
}

function renderCategory(category, categoryTemplate, productTemplate, assets) {
  const disclosure = categoryTemplate.content.firstElementChild.cloneNode(true);
  fillFields(disclosure, category);

  if (!category.products?.length) {
    const item = document.createElement('div');
    const label = disclosure.querySelector('summary');
    item.className = disclosure.className;
    item.classList.add('hs-professional-case__category--summary');
    item.append(...label.childNodes);
    return item;
  }

  disclosure.open = Boolean(category.open);
  const products = category.products.map((product) => {
    const item = productTemplate.content.firstElementChild.cloneNode(true);
    fillFields(item, product);
    item.querySelector('img').src = assets + product.image;
    return item;
  });
  disclosure.querySelector('ul').replaceChildren(...products);
  return disclosure;
}

export default function initProfessionalCase() {
  const modal = document.querySelector('#hs-professional-case');
  const projectRail = document.querySelector('#hs-home-gym-projects');
  if (!modal || !projectRail || initialized.has(modal)) return;

  const { projects, details } = JSON.parse(modal.querySelector('[data-hs-case-data]').textContent);
  const assets = modal.dataset.hsCaseImages;
  const body = modal.querySelector('.modal-body');
  const gallery = modal.querySelector('[data-hs-case-gallery]');
  const slides = gallery.querySelector('.swiper-wrapper');
  const dots = gallery.querySelector('.swiper-pagination');
  const steps = modal.querySelector('[data-hs-case-steps]');
  const equipment = modal.querySelector('[data-hs-case-equipment]');
  const categoryTemplate = modal.querySelector('[data-hs-case-category]');
  const productTemplate = modal.querySelector('[data-hs-case-product]');
  const action = modal.querySelector('[data-hs-case-action]');
  let slider;
  let activeTrigger;
  let requestTarget;
  let pageScroll;

  const restorePageScroll = (event) => {
    if (!modal.contains(event.target)) window.scrollTo({ ...pageScroll, behavior: 'instant' });
  };

  initialized.add(modal);
  projectRail.addEventListener('click', (event) => {
    // Swiper cancels clicks produced by dragging before they bubble to the section.
    const trigger = event.target.closest('[data-hs-case-card]')?.querySelector('[data-hs-case-id]');
    if (trigger && !event.defaultPrevented) Modal.getOrCreateInstance(modal).show(trigger);
  });

  modal.addEventListener('show.bs.modal', (event) => {
    const project = projects.find(({ id }) => id === event.relatedTarget?.dataset.hsCaseId);
    const detail = project && details[project.detail];
    if (!detail) {
      event.preventDefault();
      return;
    }

    activeTrigger = event.relatedTarget;
    pageScroll = { left: window.scrollX, top: window.scrollY };
    fillFields(body, {
      ...detail,
      title: project.title,
      area: `${project.area}\u00a0м²`,
      count: project.count,
      total: detail.total ?? `${detail.budget}\u00a0₽`,
    });
    steps.replaceChildren(...detail.steps.map((text) => {
      const item = document.createElement('li');
      item.textContent = text;
      return item;
    }));
    equipment.replaceChildren(...detail.equipment.map((category) =>
      renderCategory(category, categoryTemplate, productTemplate, assets),
    ));

    const featured = detail.photos.find(({ file }) => file === project.photo);
    const photos = featured ? [featured, ...detail.photos.filter((photo) => photo !== featured)] : detail.photos;
    slides.replaceChildren(...photos.map(({ file, alt }) => {
      const item = document.createElement('div');
      item.className = 'swiper-slide';
      const photo = document.createElement('img');
      photo.src = assets + file;
      photo.alt = alt;
      item.append(photo);
      return item;
    }));
    gallery.hidden = photos.length === 0;
    body.scrollTop = 0;
  });

  modal.addEventListener('shown.bs.modal', () => {
    // Keep focus traversal from scrolling the page before Bootstrap redirects focus.
    document.addEventListener('focusin', restorePageScroll, true);
    if (gallery.hidden) return;

    const readGap = () => parseFloat(getComputedStyle(gallery).columnGap);
    slider = new Swiper(gallery, {
      modules: [SwiperModules.Pagination, SwiperModules.A11y],
      slidesPerView: 'auto',
      spaceBetween: readGap(),
      speed: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 300,
      pagination: { el: dots, clickable: true },
      a11y: { paginationBulletMessage: 'Фото {{index}}', slideLabelMessage: '{{index}} из {{slidesLength}}' },
      on: {
        beforeResize(instance) {
          instance.params.spaceBetween = readGap();
        },
      },
    });
  });

  gallery.addEventListener('keydown', (event) => {
    if (!slider || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;

    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      slider.slidePrev();
    }
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      slider.slideNext();
    }
  });

  modal.addEventListener('hidden.bs.modal', () => {
    slider?.destroy(true, true);
    slider = null;
    document.removeEventListener('focusin', restorePageScroll, true);

    if (requestTarget) {
      location.hash = action.hash;
      requestTarget.tabIndex = -1;
      requestTarget.focus({ preventScroll: true });
      requestTarget.scrollIntoView();
    } else {
      activeTrigger?.focus({ preventScroll: true });
    }
    activeTrigger = null;
    requestTarget = null;
  });

  action.addEventListener('click', (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;

    requestTarget = document.getElementById(action.hash.slice(1));
    if (!requestTarget) return;

    event.preventDefault();
    Modal.getOrCreateInstance(modal).hide();
  });
}
