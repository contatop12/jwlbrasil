/** Filtro da página /produtos/: categorias + busca por modelo, sincronizado com a URL. */
import { $, $$, norm, revealActiveChip } from './util.ts';

export default (): void => {
  const root = $('[data-filter-root]');
  if (!root) return;
  const items = $$<HTMLLIElement>('.pcard', root);
  const chips = $$<HTMLAnchorElement>('[data-filter]', root);
  const q = $<HTMLInputElement>('[data-filter-q]', root);
  const count = $('[data-filter-count]', root);
  const empty = $('[data-filter-empty]', root);
  const params = new URLSearchParams(location.search);
  // compatível com os links antigos do WordPress (?wpf_cat=microfone-com-fio)
  let catSel = params.get('categoria') ?? params.get('wpf_cat') ?? '';
  if (q) q.value = params.get('busca') ?? '';

  const apply = (push = true): void => {
    const term = norm(q?.value ?? '');
    const words = term.split(/\s+/).filter(Boolean);
    let n = 0;
    for (const li of items) {
      const ok = (!catSel || li.dataset.cat === catSel) && words.every((w) => norm(li.dataset.name ?? '').includes(w) || norm(li.dataset.name ?? '').replace(/-/g, '').includes(w.replace(/-/g, '')));
      li.hidden = !ok;
      if (ok) n++;
    }
    chips.forEach((c) => (c.dataset.filter === catSel ? c.setAttribute('aria-current', 'page') : c.removeAttribute('aria-current')));
    revealActiveChip();
    if (count) count.textContent = `${n} ${n === 1 ? 'produto' : 'produtos'}`;
    if (empty) empty.hidden = n > 0;
    if (push) {
      const u = new URL(location.href);
      u.search = '';
      if (catSel) u.searchParams.set('categoria', catSel);
      if (term) u.searchParams.set('busca', q!.value.trim());
      history.replaceState(null, '', u);
    }
  };
  chips.forEach((c) =>
    c.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey) return;
      e.preventDefault();
      catSel = c.dataset.filter ?? '';
      const go = (): void => apply();
      document.startViewTransition ? document.startViewTransition(go) : go();
    }),
  );
  q?.addEventListener('input', () => apply());
  apply(false);
};
