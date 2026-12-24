const maxAttachmentSize = 10 * 1024 * 1024;
export default function initContactsRequest() {
  document.querySelectorAll('[data-hs-attachment-form]').forEach((form) => {
    const attachment = form.elements.namedItem('attachment');
    const status = form.querySelector('.hs-contacts-request__upload-status');
    if (!attachment || !status || attachment.dataset.hsReady) return;

    attachment.dataset.hsReady = 'true';
    const extensions = attachment.accept.toLowerCase().split(',');
    const extensionLabels = extensions.map((extension) => extension.slice(1).toUpperCase());
    const acceptedFormats = extensionLabels.slice(0, -1).join(', ') + ' или ' + extensionLabels.at(-1);

    const updateAttachment = () => {
      const file = attachment.files[0];
      let error = '';
      if (file && !extensions.some((extension) => file.name.toLowerCase().endsWith(extension))) {
        error = `Выберите файл ${acceptedFormats}.`;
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
