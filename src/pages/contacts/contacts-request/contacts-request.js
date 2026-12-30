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
      const files = [...attachment.files];
      const isReview = attachment.hasAttribute('data-hs-review-media');
      const photos = files.filter((file) => /\.(jpe?g|png|webp)$/i.test(file.name));
      const videos = files.filter((file) => /\.(mp4|mov)$/i.test(file.name));
      const videoLimit = Number(attachment.dataset.hsVideoMaxBytes);
      let error = '';
      if (files.some((file) => !extensions.some((extension) => file.name.toLowerCase().endsWith(extension)))) {
        error = `Выберите файл ${acceptedFormats}.`;
      } else if (isReview && (photos.length > 5 || videos.length > 1)) {
        error = 'Можно добавить до 5 фотографий и одного видео.';
      } else if ((isReview ? photos : files).some((file) => file.size > maxAttachmentSize)) {
        error = 'Размер файла превышает 10 МБ.';
      } else if (isReview && videoLimit > 0 && videos.some((file) => file.size > videoLimit)) {
        error = 'Видео превышает допустимый размер.';
      }

      attachment.setCustomValidity(error);
      if (error) attachment.setAttribute('aria-invalid', 'true');
      else attachment.removeAttribute('aria-invalid');
      status.textContent = error || files.map((file) => file.name).join(', ');
    };

    attachment.addEventListener('change', updateAttachment);
    form.addEventListener('reset', () => setTimeout(updateAttachment, 0));
    updateAttachment();
  });
}
