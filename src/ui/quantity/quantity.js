export function changeQuantity(control) {
  const input = control.closest('[data-hs-quantity]').querySelector('input');
  const quantity = Math.max(1, Math.trunc(Number(input.value)) || 1);
  const next = Math.max(1, quantity + Number(control.dataset.hsQuantityStep));
  if (!Number.isSafeInteger(next)) return;
  input.value = next;
  input.dispatchEvent(new Event('change', { bubbles: true }));
}
