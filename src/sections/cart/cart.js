import { Offcanvas } from '../../js/vendors.js';
import { changeQuantity } from '../../ui/quantity/quantity.js';
import catalog from '../../data/catalog-demo-products.json';

const storageKey = 'hs-cart-v1';
const currency = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', minimumFractionDigits: 0, maximumFractionDigits: 2 });
const catalogPrices = new Map(catalog.map(({ product, amount }) => [product, amount]));

function readItems(value) {
  try {
    const items = JSON.parse(value);
    if (!Array.isArray(items)) return new Map();
    return new Map(items.filter((item) => item && typeof item.id === 'string' &&
      typeof item.name === 'string' && Number.isSafeInteger(item.quantity) && item.quantity > 0 &&
      (item.amount === null || Number.isSafeInteger(item.amount))).map((item) => [item.id, item]));
  } catch {
    return new Map();
  }
}

function cardItem(trigger, id) {
  const card = trigger.closest('[data-hs-cart-product], .hs-product-card');
  if (!card || card.dataset.hsCartAvailable === 'false') return null;
  const image = card.querySelector('[data-hs-cart-product-image], .hs-product-card__media');
  const name = (card.dataset.hsCartName || card.querySelector('h3')?.textContent)?.trim();
  const amount = card.dataset.hsCartAmount || card.dataset.hsCatalogPrice || catalogPrices.get(id);
  const media = image?.getAttribute('src');
  if (!name) return null;

  return {
    id,
    name,
    sku: card.dataset.hsCartSku || card.querySelector('[data-hs-product-sku]')?.dataset.hsProductSku || '',
    image: media ? new URL(media, document.baseURI).href : '',
    amount: amount != null && Number.isFinite(Number(amount)) ? Math.round(Number(amount) * 100) : null,
    quantity: 1,
  };
}

export default function initCart() {
  const panel = document.querySelector('[data-hs-cart]');
  if (!panel || panel.dataset.hsCartReady) return;
  panel.dataset.hsCartReady = 'true';
  const find = (key) => panel.querySelector('[data-hs-cart-' + key + ']');
  const list = find('items');
  const template = find('row');
  const heading = find('heading');
  const stepOne = panel.querySelector('[data-hs-cart-step="1"]');
  const stepTwo = panel.querySelector('[data-hs-cart-step="2"]');
  const form = stepTwo.querySelector('form');
  const drawer = Offcanvas.getOrCreateInstance(panel);
  let items = new Map();
  let step = 1;
  let returnFocus;

  try {
    items = readItems(localStorage.getItem(storageKey));
  } catch {
    // Private contexts can deny persistent storage.
  }

  function render() {
    const values = [...items.values()];
    const count = values.reduce((total, item) => total + item.quantity, 0);
    const totals = values.reduce((total, item) => total + (item.amount ?? 0) * item.quantity, 0);
    const hasQuote = values.some((item) => item.amount === null);
    const totalLabel = hasQuote && !totals ? 'По запросу' : currency.format(totals / 100) + (hasQuote ? ' + по запросу' : '');

    document.querySelectorAll('[data-hs-cart-trigger]').forEach((trigger) => {
      trigger.setAttribute('aria-label', count ? 'Корзина, товаров: ' + count : 'Корзина');
      const badge = trigger.querySelector('[data-hs-cart-count]');
      badge.hidden = !count;
      badge.textContent = count;
    });
    if (!count) step = 1;
    heading.textContent = step === 1 ? 'Корзина (' + count + ')' : 'Оформление заявки';
    find('progress').textContent = 'Шаг ' + step + ' из 2';
    stepOne.hidden = step !== 1;
    stepTwo.hidden = step !== 2;
    find('empty').hidden = !!count;
    find('summary').hidden = !count;
    find('next').disabled = !count;
    find('order-total').hidden = values.length < 2;
    panel.querySelectorAll('[data-hs-cart-total]').forEach((output) => { output.textContent = totalLabel; });

    const rows = values.map((item) => {
      const row = template.content.firstElementChild.cloneNode(true);
      row.dataset.hsCartId = item.id;
      const image = row.querySelector('[data-hs-cart-image]');
      if (item.image) image.src = item.image;
      else image.remove();
      const sku = row.querySelector('[data-hs-cart-sku]');
      sku.textContent = item.sku && 'Артикул ' + item.sku;
      sku.hidden = !item.sku;
      row.querySelector('[data-hs-cart-name]').textContent = item.name;
      row.querySelector('[data-hs-cart-price]').textContent = item.amount === null ? 'По запросу' : currency.format(item.amount / 100);
      row.querySelector('input').value = item.quantity;
      row.querySelector('[data-hs-quantity-step="-1"]').disabled = item.quantity === 1;
      return row;
    });

    list.replaceChildren(...rows);
    find('order').replaceChildren(...values.map((item) => {
      const row = document.createElement('li');
      const name = document.createElement('span');
      const price = document.createElement('strong');
      name.textContent = item.name + ' · ' + item.quantity + ' шт.';
      price.textContent = item.amount === null ? 'По запросу' : currency.format(item.amount * item.quantity / 100);
      row.append(name, price);
      return row;
    }));
    form.elements.items.value = JSON.stringify(values.map(({ id, quantity }) => ({ id, quantity })));
  }

  function save() {
    try {
      localStorage.setItem(storageKey, JSON.stringify([...items.values()]));
    } catch {
      // The demo still works for the current page.
    }
    render();
  }

  function openStep(next) {
    step = next;
    render();
    panel.querySelector('.offcanvas-body').scrollTop = 0;
    heading.focus({ preventScroll: true });
  }

  document.addEventListener('hs:add-to-cart', (event) => {
    if (!(event.target instanceof Element)) return;
    const trigger = event.target.closest('[data-hs-product-cart]');
    const id = event.detail?.product;
    if (!trigger || typeof id !== 'string' || !id || trigger.disabled) return;
    const item = cardItem(trigger, id);
    if (!item) return;
    item.quantity += items.get(id)?.quantity || 0;
    items.set(id, item);
    step = 1;
    save();
    returnFocus = trigger;
    drawer.show(trigger);
    find('status').textContent = 'Добавлено в корзину: ' + item.name;
  });

  panel.addEventListener('click', (event) => {
    const control = event.target.closest('button');
    if (!control) return;
    if (control.hasAttribute('data-hs-cart-next')) openStep(2);
    if (control.hasAttribute('data-hs-cart-back')) openStep(1);
    if (control.hasAttribute('data-hs-quantity-step')) changeQuantity(control);
    if (control.hasAttribute('data-hs-cart-remove')) {
      items.delete(control.closest('[data-hs-cart-id]').dataset.hsCartId);
      save();
      (list.querySelector('[data-hs-cart-remove]') || heading).focus({ preventScroll: true });
    }
  });

  list.addEventListener('change', (event) => {
    const input = event.target.closest('input[type="number"]');
    if (!input) return;
    const row = input.closest('[data-hs-cart-id]');
    const item = items.get(row.dataset.hsCartId);
    const quantity = Math.max(1, Math.trunc(Number(input.value)) || 1);
    if (!Number.isSafeInteger(quantity)) {
      input.value = item.quantity;
      return;
    }
    const control = document.activeElement;
    const stepValue = control?.dataset.hsQuantityStep;
    const index = [...list.children].indexOf(row);
    item.quantity = quantity;
    save();
    const updated = list.children[index];
    if (control === input || stepValue) {
      const button = updated.querySelector('[data-hs-quantity-step="' + stepValue + '"]');
      (button && !button.disabled ? button : updated.querySelector('input')).focus({ preventScroll: true });
    }
  });

  window.addEventListener('storage', (event) => {
    if (event.key !== storageKey && event.key !== null) return;
    items = readItems(event.newValue);
    render();
  });
  panel.addEventListener('shown.bs.offcanvas', () => heading.focus({ preventScroll: true }));
  panel.addEventListener('hidden.bs.offcanvas', () => {
    step = 1;
    render();
    if (returnFocus?.getClientRects().length) returnFocus.focus({ preventScroll: true });
    returnFocus = null;
  });

  render();
}
