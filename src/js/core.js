import initHeader from '../layout/header.js';

// Допустимые символы совпадают с pattern телефонных полей.
const nonPhoneChars = /[^\d\s+()-]/g;

function filterPhone(event) {
  const input = event.target;
  if (input.type !== 'tel' || event.isComposing) return;
  const { value, selectionStart } = input;
  const filtered = value.replace(nonPhoneChars, '');
  if (filtered === value) return;
  const cursor = value.slice(0, selectionStart).replace(nonPhoneChars, '').length;
  input.value = filtered;
  input.setSelectionRange(cursor, cursor);
}

function formatPhone(input) {
  if (!input.value || !input.validity.valid) return;
  const digits = input.value.replace(/\D/g, '');
  const local = digits.length === 11 && /^[78]/.test(digits) ? digits.slice(1) : digits;
  if (local.length !== 10 || (input.value.trim().startsWith('+') && !input.value.trim().startsWith('+7'))) return;
  input.value = '+7 (' + local.slice(0, 3) + ') ' + local.slice(3, 6) + '-' + local.slice(6, 8) + '-' + local.slice(8);
}

export default function initCore() {
  initHeader();
  document.addEventListener('beforeinput', (event) => {
    // Не затираем выделенную часть номера при вводе букв.
    if (event.target.type === 'tel' && !event.isComposing && event.data && !event.data.replace(nonPhoneChars, '')) {
      event.preventDefault();
    }
  });
  document.addEventListener('input', filterPhone);
  document.addEventListener('compositionend', filterPhone);
  document.addEventListener('focusout', (event) => {
    if (event.target.matches('[data-hs-phone]')) formatPhone(event.target);
  });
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
