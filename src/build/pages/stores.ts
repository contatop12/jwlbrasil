import { categories, company, UF_NAMES, UF_PREP } from '../../data/site.ts';
import { html } from '../../shared/html.ts';
import { categoryUrl, nearby, stateUrl, stores, storesIn, storeUrl, ufsWithStores, type Store } from '../catalog.ts';
import { brazilMap, faqBlock, pinMap, supportBand } from '../components.ts';
import { FORMULARIOS_CONTATO, indicacaoLoja } from '../forms.ts';
import { breadcrumbs, icon, type Page } from '../layout.ts';
import { faqSchema, itemList, storePlace, webPage } from '../schema.ts';

const mapsLink = (s: Store): string =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${s.name}, ${s.address}, ${s.city} - ${s.uf}${s.cep ? ', ' + s.cep : ''}`)}`;

const storeItem = (s: Store, extra = ''): ReturnType<typeof html> => html`<li class="store">
  <h3 class="store__name"><a href="${storeUrl(s)}">${s.name}</a>${extra ? html` <span class="store__km">${extra}</span>` : ''}</h3>
  <address class="store__addr">${s.address}${s.district ? `, ${s.district}` : ''}<br>${s.city}/${s.uf}${s.cep ? ` — CEP ${s.cep}` : ''}</address>
  <p class="store__acts">${s.phone ? html`<a href="tel:+55${s.phoneDigits}">${icon('phone')}${s.phone}</a>` : ''}<a href="${mapsLink(s)}" rel="noopener" target="_blank">${icon('pin')}Ver rota</a></p>
</li>`;

const storesFaq = [
  { q: 'Como encontrar a loja JWL mais próxima?', a: 'Digite seu CEP, cidade ou bairro na busca desta página, ou toque em “Usar minha localização”. A lista mostra as revendas em ordem de distância, com endereço, telefone e rota.' },
  { q: 'Todas as lojas têm todos os produtos JWL?', a: 'Não necessariamente. O estoque varia de loja para loja; ligue antes para confirmar a disponibilidade do modelo que você procura.' },
  { q: 'Tenho uma loja e quero revender JWL. Como faço?', a: `Envie uma mensagem pela página de contato ou um e-mail para ${company.emails.vendas} com o nome da loja, CNPJ e cidade. A equipe comercial retorna com as condições.` },
];

export const storesPage = (o: { og: string; dataUrl: string }): Page => {
  const ufs = ufsWithStores();
  const title = `Onde comprar JWL — ${stores.length} lojas revendedoras no Brasil`;
  const description = `Encontre a loja JWL mais próxima pelo CEP, cidade ou localização. ${stores.length} revendas em ${ufs.length} estados com endereço, telefone e rota.`;
  const crumbs = [{ name: 'Início', path: '/' }, { name: 'Onde comprar', path: '/lojas/' }];
  return {
    meta: {
      path: '/lojas/',
      title,
      description,
      og: o.og,
      crumbs,
      head: html`<link rel="preload" href="${o.dataUrl}" as="fetch" crossorigin>`,
      schema: [webPage('CollectionPage', '/lojas/', title, description), faqSchema(storesFaq)],
      modules: FORMULARIOS_CONTATO ? ['locator', 'form', 'reveal'] : ['locator', 'reveal'],
    },
    body: html`<section class="phead wrap">
  ${breadcrumbs(crumbs)}
  <h1 class="h1">Onde comprar produtos JWL</h1>
  <p class="phead__lead">${stores.length} lojas revendedoras em ${ufs.length} estados. Busque pelo CEP ou cidade para ver as mais próximas, com telefone e rota.</p>
</section>
<section class="locator wrap" data-locator data-src="${o.dataUrl}">
  <div class="locator__panel">
    <form class="locator__form" data-locator-form role="search">
      <label for="loc-q">CEP, cidade, bairro ou nome da loja</label>
      <div class="locator__row">
        <input id="loc-q" name="q" type="search" placeholder="Ex.: 01522-010 ou Salvador" autocomplete="postal-code" data-locator-q>
        <button class="btn btn--red" type="submit">${icon('search')}Buscar</button>
      </div>
      <div class="locator__row locator__row--2">
        <button class="btn btn--ghost btn--sm" type="button" data-locator-geo>${icon('locate')}Usar minha localização</button>
        <label class="sr" for="loc-uf">Estado</label>
        <select id="loc-uf" data-locator-uf>
          <option value="">Todos os estados</option>
          ${ufs.map((u) => html`<option value="${u.uf}">${u.name} (${u.count})</option>`)}
        </select>
      </div>
    </form>
    <p class="locator__status" data-locator-status aria-live="polite">Escolha um estado no mapa ou faça uma busca.</p>
    <ol class="stores" data-locator-list></ol>
    ${indicacaoLoja()}
  </div>
  <div class="locator__map">${brazilMap({ interactive: true, id: 'mapa-lojas' })}</div>
</section>
<section class="ufs wrap" aria-labelledby="estados">
  <h2 id="estados" class="h2">Lojas por estado</h2>
  <ul class="ufs__list">${ufs.map((u) => html`<li><a href="${stateUrl(u.uf)}"><span class="ufs__uf">${u.uf}</span><span class="ufs__name">${u.name}</span><span class="ufs__n">${u.count} ${u.count === 1 ? 'loja' : 'lojas'} em ${u.cities} ${u.cities === 1 ? 'cidade' : 'cidades'}</span></a></li>`)}</ul>
</section>
${faqBlock(storesFaq, 'Dúvidas sobre as revendas')}
${supportBand()}`,
  };
};

export const statePage = (uf: string, o: { og: string }): Page => {
  const list = storesIn(uf);
  const name = UF_NAMES[uf] ?? uf;
  const prep = UF_PREP[uf] ?? 'em';
  const cities = [...new Set(list.map((s) => s.city))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const path = stateUrl(uf);
  const title = `Lojas JWL ${prep} ${name} — ${list.length} revendas`;
  const description = `Onde comprar microfones, mesas de som e acessórios JWL ${prep} ${name}: ${list.length} lojas em ${cities.slice(0, 4).join(', ')}${cities.length > 4 ? ' e outras cidades' : ''}, com endereço e telefone.`;
  const crumbs = [{ name: 'Início', path: '/' }, { name: 'Onde comprar', path: '/lojas/' }, { name: name, path }];
  return {
    meta: {
      path,
      title,
      description,
      og: o.og,
      crumbs,
      schema: [webPage('CollectionPage', path, title, description), itemList(`Lojas JWL ${prep} ${name}`, list.map((s) => ({ name: `${s.name} — ${s.city}`, url: storeUrl(s) })))],
      modules: ['reveal'],
    },
    body: html`<section class="phead wrap">
  ${breadcrumbs(crumbs)}
  <h1 class="h1">Lojas JWL ${prep} ${name}</h1>
  <p class="phead__lead">${list.length} ${list.length === 1 ? 'revenda credenciada' : 'revendas credenciadas'} em ${cities.length} ${cities.length === 1 ? 'cidade' : 'cidades'}. Ligue antes para confirmar o estoque do modelo que você procura.</p>
  ${cities.length > 3 ? html`<nav class="citynav" aria-label="Cidades">${cities.map((c) => html`<a href="#cidade-${c.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-')}">${c}</a>`)}</nav>` : ''}
</section>
<section class="state wrap">
  <div class="state__list">
    ${cities.map((city) => html`<section class="city" id="cidade-${city.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-')}">
      <h2 class="city__name">${city}</h2>
      <ul class="stores">${list.filter((s) => s.city === city).map((s) => storeItem(s))}</ul>
    </section>`)}
  </div>
  <div class="state__map">${brazilMap({ highlight: uf, interactive: true })}<a class="btn btn--ghost btn--sm" href="/lojas/">${icon('search')}Buscar por CEP</a></div>
</section>
${supportBand()}`,
  };
};

export const storePage = (s: Store, o: { og: string }): Page => {
  const path = storeUrl(s);
  const near = nearby(s, 4);
  const name = UF_NAMES[s.uf] ?? s.uf;
  // homônimas na mesma cidade ganham o bairro; nomes longos encurtam o sufixo (título até ~70 caracteres)
  const twin = stores.some((o) => o !== s && o.name === s.name && o.city === s.city);
  const label = twin ? `${s.name} (${s.address})` : s.name;
  const place = `${s.city}/${s.uf}`;
  const title = [`${label} — revenda JWL em ${place}`, `${label} — JWL em ${place}`, `${label} — JWL ${s.uf}`].find((t) => t.length <= 70) ?? `${label} — JWL ${s.uf}`;
  const description = `${s.name}, revendedora de produtos JWL em ${s.city}/${s.uf}: ${s.address}${s.district ? ', ' + s.district : ''}.${s.phone ? ` Telefone ${s.phone}.` : ''} Veja rota e outras lojas próximas.`;
  const crumbs = [{ name: 'Início', path: '/' }, { name: 'Onde comprar', path: '/lojas/' }, { name, path: stateUrl(s.uf) }, { name: s.name, path }];
  return {
    meta: { path, title, description, og: o.og, crumbs, schema: [webPage('WebPage', path, title, description), storePlace(s)], modules: [] },
    body: html`<section class="phead wrap">
  ${breadcrumbs(crumbs)}
  <h1 class="h1">${s.name}</h1>
  <p class="phead__lead">Revenda credenciada JWL em ${s.city}/${s.uf}. Aqui você encontra microfones, mesas de som e acessórios JWL originais, com nota fiscal e garantia de fábrica.</p>
</section>
<section class="onestore wrap">
  <div class="onestore__card">
    <h2 class="h3">Endereço e contato</h2>
    <address>${s.address}${s.district ? html`<br>${s.district}` : ''}<br>${s.city}/${s.uf}${s.cep ? html`<br>CEP ${s.cep}` : ''}</address>
    <div class="onestore__btns">
      ${s.phone ? html`<a class="btn btn--red" href="tel:+55${s.phoneDigits}">${icon('phone')}Ligar: ${s.phone}</a>` : ''}
      <a class="btn btn--ghost" href="${mapsLink(s)}" rel="noopener" target="_blank">${icon('pin')}Abrir rota no mapa</a>
    </div>
    <p class="onestore__tip">O estoque muda de loja para loja. Ligue antes para confirmar o modelo que você procura.</p>
  </div>
  <div class="onestore__map">${pinMap(s.lat, s.lng, `Localização aproximada de ${s.name} no mapa do Brasil`)}</div>
</section>
${near.length
  ? html`<section class="near wrap" aria-labelledby="perto">
  <h2 id="perto" class="h2">Outras lojas JWL perto de ${s.city}</h2>
  <ul class="stores stores--grid">${near.map((n) => storeItem(n.store, Number.isFinite(n.km) ? `${n.km < 1 ? '<1' : Math.round(n.km)} km` : ''))}</ul>
  <p class="onestore__all"><a class="btn btn--ghost btn--sm" href="${stateUrl(s.uf)}">Todas as lojas ${UF_PREP[s.uf] ?? 'em'} ${name}</a></p>
</section>`
  : ''}
<section class="wrap shop-lines" aria-labelledby="linhas-loja">
  <h2 id="linhas-loja" class="h2">Linhas JWL que você pode procurar</h2>
  <ul class="tags">${categories.map((c) => html`<li><a href="${categoryUrl(c.slug)}">${c.name}</a></li>`)}</ul>
</section>`,
  };
};
