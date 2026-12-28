export function emitProductCart(button) {
  button.dispatchEvent(
    new CustomEvent('hs:add-to-cart', {
      bubbles: true,
      detail: { product: button.dataset.hsProductCart },
    }),
  );
}

const cartGrids = new WeakSet();

export function bindProductGridCart(grid) {
  if (cartGrids.has(grid)) return;
  cartGrids.add(grid);

  grid.addEventListener('click', (event) => {
    const button = event.target.closest('[data-hs-product-cart]');
    if (button && grid.swiper?.allowClick !== false) emitProductCart(button);
  });
}
