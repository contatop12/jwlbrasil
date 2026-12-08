/** YouTube só carrega no clique (youtube-nocookie) e vídeos de produto tocam sem som quando aparecem na tela. */
import { $$, reducedMotion } from './util.ts';

export default (): void => {
  $$<HTMLButtonElement>('[data-yt]').forEach((b) =>
    b.addEventListener('click', () => {
      const id = b.dataset.yt;
      const f = document.createElement('iframe');
      f.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&modestbranding=1`;
      f.title = b.getAttribute('aria-label') ?? 'Vídeo';
      f.allow = 'accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen';
      f.allowFullscreen = true;
      f.className = 'yt__frame';
      b.replaceWith(f);
      f.focus();
    }),
  );
  if (reducedMotion()) return;
  const vids = $$<HTMLVideoElement>('video[data-autoplay-inview]');
  if (!vids.length) return;
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        const v = e.target as HTMLVideoElement;
        if (e.isIntersecting) {
          if (v.dataset.user) continue;
          v.muted = true;
          v.preload = 'auto';
          v.play().catch(() => undefined);
        } else if (!v.paused) v.pause();
      }
    },
    { threshold: 0.6 },
  );
  vids.forEach((v) => {
    v.addEventListener('volumechange', () => (v.dataset.user = '1'));
    io.observe(v);
  });
};
