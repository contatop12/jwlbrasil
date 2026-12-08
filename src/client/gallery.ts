/** Galeria da página de produto: troca de foto pelas miniaturas e ampliação em <dialog>. */
import { $, $$ } from './util.ts';

export default (): void => {
  const g = $('[data-gallery]');
  if (!g) return;
  const main = $<HTMLImageElement>('.gallery__img', g);
  const pic = main?.closest('picture');
  const thumbs = $$<HTMLButtonElement>('[data-gallery-thumb]', g);
  let full = thumbs[0]?.dataset.full ?? main?.currentSrc ?? '';

  thumbs.forEach((t) =>
    t.addEventListener('click', () => {
      if (!main || !pic) return;
      const swap = (): void => {
        pic.querySelectorAll('source').forEach((s) => s.remove());
        main.srcset = '';
        main.src = t.dataset.webp ?? main.src;
        const avif = document.createElement('source');
        avif.type = 'image/avif';
        avif.srcset = t.dataset.avif ?? '';
        pic.prepend(avif);
        full = t.dataset.full ?? full;
        thumbs.forEach((x) => x.removeAttribute('aria-current'));
        t.setAttribute('aria-current', 'true');
      };
      document.startViewTransition ? document.startViewTransition(swap) : swap();
    }),
  );

  const zoom = $<HTMLButtonElement>('[data-gallery-zoom]', g);
  zoom?.addEventListener('click', () => {
    const d = document.createElement('dialog');
    d.className = 'zoom';
    d.innerHTML = `<button type="button" class="zoom__x" aria-label="Fechar">×</button><img src="${full || main?.currentSrc || ''}" alt="${main?.alt ?? ''}">`;
    document.body.append(d);
    d.showModal();
    const close = (): void => {
      d.close();
      d.remove();
      zoom.focus();
    };
    d.addEventListener('click', (e) => (e.target === d || (e.target as HTMLElement).classList.contains('zoom__x')) && close());
    d.addEventListener('cancel', (e) => {
      e.preventDefault();
      close();
    });
  });
};
