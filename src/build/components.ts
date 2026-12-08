/** Blocos reutilizados pelas páginas. */
import { company, reviews, reviewsTotal, UF_NAMES, waLink } from '../data/site.ts';
import { attrs, html, type Safe } from '../shared/html.ts';
import { cat, highlights, MAP_H, MAP_W, productUrl, project, stateUrl, statePaths, stores, ufsWithStores, type Product } from './catalog.ts';
import { picture } from './images.ts';
import { icon } from './layout.ts';

export const vtName = (slug: string): string => 'p-' + slug.replace(/[^a-z0-9-]/g, '');

export const productCard = (p: Product, o: { priority?: boolean; sizes?: string } = {}): Safe => {
  const hl = highlights(p).slice(0, 2);
  return html`<li class="pcard" data-cat="${p.category}" data-name="${(p.name + ' ' + p.tagline + ' ' + p.tags.join(' ')).toLowerCase()}">
  <a href="${productUrl(p)}" class="pcard__a">
    <div class="pcard__img">${p.images[0] ? picture(p.images[0], { alt: `${p.name} — ${p.tagline}`, sizes: o.sizes ?? '(min-width: 1100px) 280px, (min-width: 700px) 30vw, 46vw', fallbackWidth: 560, priority: o.priority, vt: vtName(p.slug) }) : ''}</div>
    <div class="pcard__txt">
      <span class="pcard__cat">${cat(p).name}</span>
      <h3 class="pcard__name">${p.name}</h3>
      <p class="pcard__tag">${p.tagline}</p>
      ${hl.length ? html`<dl class="pcard__hl">${hl.map((h) => html`<div><dt>${h.k}</dt><dd>${h.v}</dd></div>`)}</dl>` : ''}
    </div>
  </a>
</li>`;
};

export const faqBlock = (faq: { q: string; a: string }[], title = 'Perguntas frequentes', id = 'perguntas'): Safe =>
  faq.length
    ? html`<section class="faq wrap" aria-labelledby="${id}">
  <h2 id="${id}" class="h2">${title}</h2>
  <div class="faq__list">${faq.map((f, i) => html`<details class="faq__item"${attrs({ open: i === 0 })}><summary><h3>${f.q}</h3><span class="faq__plus" aria-hidden="true"></span></summary><div class="faq__a"><p>${f.a}</p></div></details>`)}</div>
</section>`
    : html``;

export const ctaStores = (title = 'Encontre uma loja JWL perto de você', text = `Mais de ${Math.floor(stores.length / 10) * 10} revendas em ${ufsWithStores().length} estados. Busque pelo seu CEP ou cidade.`): Safe => html`<section class="cta-stores">
  <div class="wrap cta-stores__in">
    <div><h2 class="h2">${title}</h2><p>${text}</p></div>
    <form class="cepform" action="/lojas/" method="get" role="search">
      <label for="cep-${title.length}" class="sr">CEP ou cidade</label>
      <input id="cep-${title.length}" name="q" type="search" inputmode="search" placeholder="Seu CEP ou cidade" autocomplete="postal-code">
      <button class="btn btn--red" type="submit">${icon('search')}Buscar lojas</button>
    </form>
  </div>
</section>`;

export const supportBand = (): Safe => html`<section class="support-band">
  <div class="wrap support-band__in">
    <div>
      <h2 class="h2">Assistência técnica de fábrica</h2>
      <p>Garantia de ${company.warrantyMonths} meses, ajuste de frequência e conserto feito pela própria JWL, em São Paulo.</p>
    </div>
    <div class="support-band__btns">
      <a class="btn btn--light" href="${waLink('Olá! Preciso de suporte técnico para um produto JWL.')}" rel="noopener" target="_blank">${icon('whatsapp')}Suporte no WhatsApp</a>
      <a class="btn btn--ghost-light" href="/assistencia-tecnica/">Como funciona</a>
    </div>
  </div>
</section>`;

export const reviewsBlock = (): Safe => html`<section class="reviews wrap" aria-labelledby="avaliacoes">
  <div class="reviews__head">
    <h2 id="avaliacoes" class="h2">Quem já foi atendido pela JWL</h2>
    <p class="reviews__score"><span class="stars" aria-hidden="true">★★★★★</span> Avaliação “Excelente” no Google, com base em ${reviewsTotal} avaliações.</p>
  </div>
  <ul class="reviews__list">${reviews.map((r) => html`<li class="review"><blockquote><p>${r.text}</p></blockquote><p class="review__by">${r.name} <time datetime="${r.date}">${new Date(r.date + 'T12:00:00').toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}</time></p></li>`)}</ul>
</section>`;

/** Mapa do Brasil com estados clicáveis e um ponto por loja. */
export const brazilMap = (o: { highlight?: string; dots?: boolean; interactive?: boolean; id?: string } = {}): Safe => {
  const counts = new Map(ufsWithStores().map((u) => [u.uf, u.count]));
  const dots = (o.dots ?? true) ? stores.filter((s) => s.lat !== null && (!o.highlight || s.uf === o.highlight || true)) : [];
  return html`<svg class="brmap${o.highlight ? ' brmap--focus' : ''}" viewBox="0 0 ${MAP_W} ${MAP_H}" role="img" aria-label="Mapa do Brasil com ${stores.length} lojas revendedoras JWL"${attrs({ id: o.id, 'data-brmap': o.interactive ? '' : undefined })}>
  <g class="brmap__uf">${statePaths().map((s) => {
    const n = counts.get(s.uf) ?? 0;
    const cls = ['uf', n ? 'uf--on' : '', o.highlight === s.uf ? 'uf--hl' : ''].filter(Boolean).join(' ');
    const path = html`<path class="${cls}" d="${s.d}" data-uf="${s.uf}"><title>${UF_NAMES[s.uf] ?? s.uf}: ${n ? `${n} ${n === 1 ? 'loja' : 'lojas'}` : 'sem revenda cadastrada'}</title></path>`;
    return n && o.interactive ? html`<a href="${stateUrl(s.uf)}" aria-label="Lojas ${UF_NAMES[s.uf]}">${path}</a>` : path;
  })}</g>
  <g class="brmap__dots" aria-hidden="true">${dots.map((s, i) => {
    const [x, y] = project(s.lat!, s.lng!);
    return html`<circle cx="${x}" cy="${y}" r="4.2" style="--i:${i % 60}"${attrs({ class: o.highlight && s.uf !== o.highlight ? 'off' : undefined })}/>`;
  })}</g>
</svg>`;
};

export const sectionHead = (title: string, text?: string, id?: string): Safe => html`<header class="shead"><h2 class="h2"${attrs({ id })}>${title}</h2>${text ? html`<p>${text}</p>` : ''}</header>`;

/** Mapa estático (arquivo SVG externo, em cache) com um pino: usado nas 300+ páginas de loja. */
let mapUrl = '/mapa/brasil.svg';
export const setMapUrl = (u: string): void => {
  mapUrl = u;
};
export const brazilMapFile = (): string => {
  const dots = stores
    .filter((s) => s.lat !== null)
    .map((s) => {
      const [x, y] = project(s.lat!, s.lng!);
      return `<circle cx="${Math.round(x)}" cy="${Math.round(y)}" r="4"/>`;
    })
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${MAP_W} ${MAP_H}"><style>path{fill:#1f2023;stroke:#3a3b40;stroke-width:1.2}circle{fill:#7a2a24}</style>${statePaths()
    .map((s) => `<path d="${s.d}"/>`)
    .join('')}${dots}</svg>`;
};
export const pinMap = (lat: number | null, lng: number | null, label: string): Safe => {
  const pos = lat !== null && lng !== null ? project(lat, lng) : null;
  return html`<div class="pinmap"><img src="${mapUrl}" alt="" width="${MAP_W}" height="${MAP_H}" loading="lazy" decoding="async">${pos ? html`<span class="pinmap__pin" style="left:${((pos[0] / MAP_W) * 100).toFixed(2)}%;top:${((pos[1] / MAP_H) * 100).toFixed(2)}%" role="img" aria-label="${label}"></span>` : ''}</div>`;
};
