const initializedToolbars = new WeakSet();

export default function initCatalogToolbar() {
  document.querySelectorAll('[data-hs-catalog-toolbar]').forEach((toolbar) => {
    const summary = toolbar.querySelector('[data-hs-catalog-type-label]');
    if (!summary || initializedToolbars.has(toolbar)) return;

    const updateSummary = () => {
      const selected = toolbar.querySelector('input[type="radio"]:checked');
      if (selected) summary.textContent = selected.nextElementSibling.textContent;
    };

    toolbar.addEventListener('change', updateSummary);
    updateSummary();
    initializedToolbars.add(toolbar);
  });
}
