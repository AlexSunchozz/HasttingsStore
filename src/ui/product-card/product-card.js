export function emitProductCart(button) {
  button.dispatchEvent(
    new CustomEvent('hs:add-to-cart', {
      bubbles: true,
      detail: { product: button.dataset.hsProductCart },
    }),
  );
}
