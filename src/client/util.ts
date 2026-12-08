/** Rola só o contêiner horizontal (não a página) até o filtro ativo, quando ele estiver fora da vista. */
export const revealActiveChip = (): void => {
  const bar = document.querySelector<HTMLElement>('.chips');
  if (bar && !bar.dataset.fade) {
    // esmaecimento à direita só enquanto houver mais filtros para rolar
    bar.dataset.fade = '1';
    const upd = (): void => {
      bar.toggleAttribute('data-end', bar.scrollLeft + bar.clientWidth >= bar.scrollWidth - 4);
    };
    bar.addEventListener('scroll', upd, { passive: true });
    addEventListener('resize', upd, { passive: true });
    upd();
  }
  const cur = bar?.querySelector<HTMLElement>('[aria-current]');
  if (!bar || !cur || bar.scrollWidth <= bar.clientWidth) return;
  const l = cur.offsetLeft - bar.offsetLeft;
  if (l < bar.scrollLeft || l + cur.offsetWidth > bar.scrollLeft + bar.clientWidth) bar.scrollTo({ left: l - 16, behavior: 'smooth' });
};

export const $ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document): T | null => root.querySelector<T>(sel);
export const $$ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document): T[] => [...root.querySelectorAll<T>(sel)];
export const reducedMotion = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const norm = (s: string): string => s.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
export const store = {
  get: (k: string): string | null => {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set: (k: string, v: string): void => {
    try {
      localStorage.setItem(k, v);
    } catch {
      /* modo privado */
    }
  },
};
export const escapeHtml = (s: string): string => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
