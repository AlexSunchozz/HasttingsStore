import initHeader from '../layout/header.js';
export default function initCore() {
  initHeader();
  document.querySelectorAll('[data-hs-form],.hs-search').forEach((form) => {
    if (form.dataset.hsReady) return;
    form.dataset.hsReady = 'true';
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      form.dispatchEvent(
        new CustomEvent('hs:submit', {
          bubbles: true,
          detail: { type: form.dataset.hsForm || 'search', data: new FormData(form) },
        }),
      );
    });
  });
}
