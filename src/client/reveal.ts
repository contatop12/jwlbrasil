/** Revela blocos ao entrar na tela (classe .is-in) e acende os pontos do mapa. CSS faz a animação. */
import { $$, reducedMotion } from './util.ts';

export default (): void => {
  const els = $$('[data-reveal], .brmap, .strip__meter');
  if (reducedMotion() || !('IntersectionObserver' in window)) {
    els.forEach((el) => el.classList.add('is-in'));
    return;
  }
  document.documentElement.classList.add('js-reveal');
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        const el = e.target as HTMLElement;
        const group = el.closest('[data-reveal-group]');
        if (group) el.style.setProperty('--d', `${[...group.querySelectorAll('[data-reveal]')].indexOf(el) * 70}ms`);
        el.classList.add('is-in');
        io.unobserve(el);
      }
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.12 },
  );
  els.forEach((el) => io.observe(el));
};
