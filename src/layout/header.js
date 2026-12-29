import { Collapse, Modal, Offcanvas } from '../js/vendors.js';

export default function initHeader() {
  const header = document.querySelector('[data-hs-header]');
  if (!header || header.dataset.hsReady) return;
  header.dataset.hsReady = 'true';
  const desktop = matchMedia('(min-width:1200px)');
  const controls = document.querySelectorAll('[data-hs-panel]');
  const panel = header.querySelector('.hs-header__panel');
  const menu = Offcanvas.getOrCreateInstance(panel);
  const flyouts = Array.from(panel.querySelectorAll('.hs-header__flyout'), (element) => ({
    element,
    collapse: Collapse.getOrCreateInstance(element, { toggle: false }),
  }));
  const body = panel.querySelector('.hs-header__body');
  const bar = header.querySelector('.hs-header__bar');
  const search = header.querySelector('input[type=search]');
  const close = panel.querySelector('.hs-header__close');
  let opener;
  let nextModal;

  const syncBarHeight = () => {
    document.documentElement.style.setProperty('--hs-header-bar-height', `${bar.getBoundingClientRect().height}px`);
  };
  new ResizeObserver(syncBarHeight).observe(bar);
  syncBarHeight();

  controls.forEach((control) => {
    const name = control.dataset.hsPanel;
    control.setAttribute('aria-controls', 'hs-' + name);
  });

  function syncFlyouts() {
    const active = flyouts.find(({ element }) => element.dataset.hsView === header.dataset.hsOpen);
    for (const flyout of flyouts) {
      if (flyout !== active) flyout.collapse.hide();
    }
    if (active && !flyouts.some(({ element }) => element !== active.element && element.matches('.show, .collapsing'))) {
      active.collapse.show();
    }
  }

  for (const { element } of flyouts) {
    element.addEventListener('shown.bs.collapse', syncFlyouts);
    element.addEventListener('hidden.bs.collapse', syncFlyouts);
  }

  function renderPanel(name) {
    header.dataset.hsOpen = name;
    syncFlyouts();
    for (const control of controls) {
      const key = control.dataset.hsPanel;
      control.setAttribute('aria-expanded', String(!!name && (key === name || (key === 'menu' && !desktop.matches))));
    }
  }

  function setPanel(name, trigger) {
    if (!desktop.matches && panel.classList.contains('hiding')) return;
    if (!name) {
      if (panel.matches('.show, .showing')) {
        menu.hide();
      } else {
        renderPanel('');
        opener?.focus({ preventScroll: true });
        opener = null;
      }
      return;
    }

    if (desktop.matches || !opener) opener = trigger;
    renderPanel(name);
    body.scrollTop = 0;
    if (!desktop.matches) {
      if (!panel.matches('.show, .showing')) menu.show(trigger);
      else if (panel.matches('.show')) (name === 'search' ? search : close).focus();
      return;
    }

    if (scrollY < 200 && bar.getBoundingClientRect().top < 0) window.scrollTo(0, 0);
    if (name === 'business') positionBusinessMenu();
    if (name === 'search') search.focus();
    else if (!header.contains(trigger))
      panel.querySelector('[data-hs-panel="' + name + '"]').focus({ preventScroll: true });
  }

  function positionBusinessMenu() {
    const button = panel.querySelector('[data-hs-panel="business"]');
    bar.style.setProperty('--hs-business-x', button.getBoundingClientRect().left + 'px');
  }

  panel.addEventListener('shown.bs.offcanvas', () => {
    (header.dataset.hsOpen === 'search' ? search : close).focus({ preventScroll: true });
  });
  panel.addEventListener('hidden.bs.offcanvas', () => {
    const returnFocus = opener;
    opener = null;
    renderPanel('');
    if (nextModal) {
      const modal = nextModal;
      nextModal = null;
      modal.addEventListener('hidden.bs.modal', () => returnFocus?.focus({ preventScroll: true }), { once: true });
      Modal.getOrCreateInstance(modal).show();
    } else {
      returnFocus?.focus({ preventScroll: true });
    }
  });

  controls.forEach((control) =>
    control.addEventListener('click', () => {
      const name = control.dataset.hsPanel;
      const fillsSearch = name === 'search' && control.hasAttribute('data-hs-query');
      if (fillsSearch) search.value = control.textContent.trim().replaceAll('\u00a0', ' ');
      setPanel(!fillsSearch && header.dataset.hsOpen === name ? '' : name, control);
    }),
  );
  header.addEventListener('click', (event) => {
    const query = event.target.closest('[data-hs-query]');
    if (query) {
      search.value = query.textContent;
      search.focus();
    }
    const modalTrigger = event.target.closest('[data-hs-modal]');
    if (modalTrigger) {
      const modal = document.querySelector(modalTrigger.dataset.hsModal);
      if (panel.matches('.show, .showing')) {
        nextModal = modal;
        menu.hide();
      } else {
        setPanel('');
        Modal.getOrCreateInstance(modal).show();
      }
    }
    if (event.target.closest('a[href]') && header.dataset.hsOpen) setPanel('');
  });
  document.addEventListener('click', (event) => {
    if (
      desktop.matches &&
      header.dataset.hsOpen &&
      !header.contains(event.target) &&
      !event.target.closest('[data-hs-panel]')
    )
      setPanel('');
  });
  document.addEventListener('keydown', (event) => {
    if (desktop.matches && event.key === 'Escape' && header.dataset.hsOpen) setPanel('');
  });

  const pin = () => header.classList.toggle('hs-is-pinned', scrollY >= 200);
  window.addEventListener('scroll', pin, { passive: true });
  window.addEventListener('resize', () => {
    if (header.dataset.hsOpen === 'business' && desktop.matches) positionBusinessMenu();
  });
  desktop.addEventListener('change', () => {
    setPanel('');
    pin();
  });
  pin();
  renderPanel('');
}
