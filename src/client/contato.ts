/**
 * Página Contato: seletor "Como podemos ajudar?" (mostra só o fluxo escolhido), link direto ?assunto=… para
 * campanhas (ex.: /contato/?assunto=revenda) e medição da busca de loja.
 */
import { $, $$ } from './util.ts';
import { track } from './analytics.ts';

/** Sinônimos aceitos em ?assunto= (as chaves oficiais são os valores dos radios). */
const ALIAS: Record<string, string> = {
  revender: 'revenda',
  'novo-revendedor': 'revenda',
  'revendedor-atual': 'revendedor',
  lojas: 'loja',
  'onde-comprar': 'loja',
  produto: 'duvida',
  garantia: 'assistencia',
  suporte: 'assistencia',
  parcerias: 'parceria',
  outros: 'parceria',
};

const seletor = (root: HTMLElement): void => {
  const radios = $$<HTMLInputElement>('.opt__in', root);
  const panels = $$<HTMLElement>('[data-flow]', root);
  const live = $('[data-helper-live]', root);
  const show = (key: string, anunciar: boolean): HTMLElement | undefined => {
    const panel = panels.find((p) => p.dataset.flow === key);
    panels.forEach((p) => (p.hidden = p !== panel));
    root.classList.toggle('has-flow', !!panel);
    if (anunciar && live && panel) live.textContent = `${$('.flow__t', panel)?.textContent ?? ''}: continue abaixo.`;
    return panel;
  };

  radios.forEach((r) =>
    r.addEventListener('change', () => {
      if (!r.checked) return;
      show(r.value, true);
      // a escolha vai para a URL sem perder utm_*, gclid e outros parâmetros que já estejam lá
      const u = new URL(location.href);
      u.searchParams.set('assunto', r.value);
      history.replaceState(history.state, '', u);
    }),
  );

  const pedido = (new URLSearchParams(location.search).get('assunto') ?? '').trim().toLowerCase();
  const key = ALIAS[pedido] ?? pedido;
  const doLink = radios.find((r) => r.value === key);
  // opção que leva direto ao WhatsApp (ex.: ?assunto=revenda): fica destacada, a um toque do WhatsApp
  const atalho = key && !doLink ? $(`a[data-opt="${CSS.escape(key)}"]`, root) : null;
  if (atalho) {
    atalho.classList.add('is-hi');
    if (atalho.getBoundingClientRect().top > innerHeight * 0.7) root.scrollIntoView({ block: 'start' });
    return;
  }
  // sem ?assunto= válido a página abre sem opção marcada (salvo o navegador restaurar uma escolha ao voltar)
  const alvo = doLink ?? radios.find((r) => r.checked);
  if (!alvo) return;
  alvo.checked = true;
  const panel = show(alvo.value, false);
  // link de campanha: se o painel abriu abaixo da dobra (celular, telas baixas), rola até o card,
  // deixando à vista a opção marcada e o começo do painel
  if (doLink && panel && panel.getBoundingClientRect().top > innerHeight * 0.7) root.scrollIntoView({ block: 'start' });
};

/** Envio da busca de loja do painel "Quero encontrar uma loja" (cliques em links com data-track: core.ts). */
const medir = (): void => {
  $$<HTMLFormElement>('form[data-store-search]').forEach((f) =>
    f.addEventListener('submit', (e) => {
      const q = (f.elements.namedItem('q') as HTMLInputElement | null)?.value.trim() ?? '';
      track('jwl_encontrar_loja_clique', { origem: 'contato_loja', com_busca: q ? 'sim' : 'nao' }, true);
      if (!q) {
        e.preventDefault();
        location.href = '/lojas/';
      }
    }),
  );
};

export default (): void => {
  const root = $('[data-helper]');
  if (root) seletor(root);
  medir();
};
