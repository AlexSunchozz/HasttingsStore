const maxAttachmentSize = 10 * 1024 * 1024;
const allowedExtension = /\.(pdf|docx?|xlsx?|txt)$/i;

export default function initContactsRequest() {
  document.querySelectorAll('[data-hs-form="contacts-request"]').forEach((form) => {
    const attachment = form.elements.namedItem('attachment');
    const status = form.querySelector('.hs-contacts-request__upload-status');
    if (!attachment || !status || attachment.dataset.hsReady) return;

    attachment.dataset.hsReady = 'true';

    const updateAttachment = () => {
      const file = attachment.files[0];
      let error = '';
      if (file && !allowedExtension.test(file.name)) {
        error = 'Выберите файл PDF, DOC, DOCX, XLS, XLSX или TXT.';
      } else if (file && file.size > maxAttachmentSize) {
        error = 'Размер файла превышает 10 МБ.';
      }

      attachment.setCustomValidity(error);
      if (error) attachment.setAttribute('aria-invalid', 'true');
      else attachment.removeAttribute('aria-invalid');
      status.textContent = error || file?.name || '';
    };

    attachment.addEventListener('change', updateAttachment);
    form.addEventListener('reset', () => setTimeout(updateAttachment, 0));
    updateAttachment();
  });
}
