const initialized = new WeakSet();

export default function initCatalogProducts() {
  document.querySelectorAll('[data-hs-catalog-products]').forEach((section) => {
    if (initialized.has(section)) return;
    section.addEventListener('click', (event) => {
      const button = event.target.closest('[data-hs-product-cart]');
      if (!button) return;
      button.dispatchEvent(new CustomEvent('hs:add-to-cart', {
        bubbles: true,
        detail: { product: button.dataset.hsProductCart },
      }));
    });
    initialized.add(section);
    initCatalogSortControls(section);
    initCatalogFilterControls(section);
  });
}

function initCatalogSortControls(section) {
  const sort = section.querySelector('#hs-catalog-sort');
  const sortLabels = section.querySelectorAll('[data-hs-catalog-sort-label]');
  const sortMenu = section.querySelector('[data-hs-catalog-sort-menu]');
  if (!sort || !sortMenu) return;

  const sortToggle = sortMenu.querySelector('[data-bs-toggle="dropdown"]');
  const sortOptions = sortMenu.querySelectorAll('[data-hs-catalog-sort-value]');
  const sortRadios = Array.from(sort.querySelectorAll('[name="hs-catalog-sort"]'));

  const updateSortLabel = () => {
    const selected = sortRadios.find((radio) => radio.checked);
    if (!selected) return;

    sortLabels.forEach((label) => {
      label.textContent = selected.labels[0].textContent.trim();
    });
    sortOptions.forEach((option) => {
      const active = option.dataset.hsCatalogSortValue === selected.value;
      option.classList.toggle('active', active);
      option.setAttribute('aria-pressed', String(active));
    });
  };
  sort.addEventListener('change', updateSortLabel);
  sortMenu.addEventListener('click', (event) => {
    const option = event.target.closest('[data-hs-catalog-sort-value]');
    if (!option) return;

    const radio = sortRadios.find((item) => item.value === option.dataset.hsCatalogSortValue);
    if (radio && !radio.checked) {
      radio.checked = true;
      radio.dispatchEvent(new Event('change', { bubbles: true }));
    }
    sortToggle.focus();
  });
  updateSortLabel();
}

function initCatalogFilterControls(section) {
  const panel = section.querySelector('#hs-catalog-filters');
  const form = panel?.querySelector('form');
  if (!form) return;

  const panelBody = panel.querySelector('.offcanvas-body');
  const clear = panel.querySelector('[data-hs-catalog-clear]');
  const filterSets = new Map(
    Array.from(form.querySelectorAll('[data-hs-catalog-filter-type]'), (fieldset) => [
      fieldset.dataset.hsCatalogFilterType,
      fieldset,
    ]),
  );
  const empty = form.querySelector('[data-hs-catalog-filter-empty]');
  const actions = form.querySelector('[data-hs-catalog-filter-actions]');
  const main = section.closest('main');
  if (!filterSets.size || !clear || !empty || !actions) return;

  const updateClear = () => {
    const hasValues = Array.from(new FormData(form).values()).some(Boolean);
    if (!hasValues && document.activeElement === clear) {
      panel.querySelector('[data-bs-dismiss="offcanvas"]')?.focus();
    }
    clear.hidden = !hasValues;
  };
  const updateCategory = () => {
    const selected = main.querySelector('[name="hs-catalog-product-type"]:checked')?.value ?? 'all';
    const type = selected === 'professional-strength' ? 'home-strength' : selected;
    const activeSet = filterSets.get(type);

    filterSets.forEach((fieldset) => {
      fieldset.hidden = fieldset !== activeSet;
      fieldset.disabled = fieldset.hidden;
    });
    actions.hidden = !activeSet;
    empty.hidden = Boolean(activeSet);
    panel.scrollTop = 0;
    panelBody.scrollTop = 0;
    updateClear();
  };

  form.addEventListener('input', (event) => {
    const field = event.target;
    if (!field.matches('[data-hs-catalog-number]')) return;
    const value = field.value.replace(/[^0-9]/g, '');
    if (field.value !== value) {
      const cursor = field.value.slice(0, field.selectionStart).replace(/[^0-9]/g, '').length;
      field.value = value;
      field.setSelectionRange(cursor, cursor);
    }
    updateClear();
  });
  form.addEventListener('change', updateClear);
  main?.addEventListener('change', (event) => {
    if (event.target.name === 'hs-catalog-product-type') updateCategory();
  });
  form.addEventListener('reset', () => queueMicrotask(updateClear));
  updateCategory();
}
