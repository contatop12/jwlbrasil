import { categories, company, waLink, type Category } from '../../data/site.ts';
import { attrs, html } from '../../shared/html.ts';
import { byCategory, cat, categoryUrl, highlights, productFaq, products, productUrl, related, spec, type Product } from '../catalog.ts';
import { ctaStores, faqBlock, productCard, supportBand, vtName } from '../components.ts';
import { image, picture, preloadImage, url, variantUrl } from '../images.ts';
import { breadcrumbs, icon, type Page } from '../layout.ts';
import { faqSchema, itemList, productSchema, webPage } from '../schema.ts';

const chips = (active?: string) => html`<nav class="chips" aria-label="Categorias">
  <a class="chip" href="/produtos/" data-filter=""${attrs({ 'aria-current': active ? undefined : 'page' })}>Todos <span>${products.length}</span></a>
  ${categories.map((c) => html`<a class="chip" href="${categoryUrl(c.slug)}" data-filter="${c.slug}"${attrs({ 'aria-current': active === c.slug ? 'page' : undefined })}>${c.name} <span>${byCategory(c.slug).length}</span></a>`)}
</nav>`;

export const productsPage = (o: { og: string }): Page => {
  const title = 'Produtos JWL — microfones, mesas de som, interfaces e acessórios';
  const description = `Conheça os ${products.length} produtos JWL: microfones sem fio UHF, microfones dinâmicos, mesas de som de 4 a 16 canais, interfaces de áudio USB e acessórios originais, com ficha técnica completa.`;
  const crumbs = [{ name: 'Início', path: '/' }, { name: 'Produtos', path: '/produtos/' }];
  return {
    meta: {
      path: '/produtos/',
      title,
      description,
      og: o.og,
      crumbs,
      schema: [webPage('CollectionPage', '/produtos/', title, description), itemList('Produtos JWL', products.map((p) => ({ name: p.name, url: productUrl(p) })))],
      modules: ['filter', 'reveal'],
    },
    body: html`<section class="phead wrap">
  ${breadcrumbs(crumbs)}
  <h1 class="h1">Produtos JWL</h1>
  <p class="phead__lead">Microfones com e sem fio, mesas de som, interfaces de áudio e acessórios. Abra qualquer modelo para ver a ficha técnica completa e onde comprar.</p>
</section>
<section class="catalog wrap" data-filter-root>
  <div class="catalog__bar">
    ${chips()}
    <div class="catalog__search">
      <label for="busca" class="sr">Buscar produto por modelo</label>
      ${icon('search')}<input id="busca" type="search" placeholder="Buscar modelo, ex.: U-585" data-filter-q autocomplete="off">
    </div>
  </div>
  <p class="catalog__count" data-filter-count aria-live="polite">${products.length} produtos</p>
  <ul class="pgrid" data-filter-list>${products.map((p, i) => productCard(p, { priority: i < 4 }))}</ul>
  <p class="catalog__empty" data-filter-empty hidden>Nenhum produto com esse nome. Tente só o número do modelo (por exemplo, 585) ou <a href="/contato/">fale com a JWL</a>.</p>
</section>
${ctaStores()}`,
  };
};

export const categoryPage = (c: Category, o: { og: string }): Page => {
  const list = byCategory(c.slug);
  const path = categoryUrl(c.slug);
  const title = `${c.name} JWL — modelos e ficha técnica`;
  const description = `${c.short} Veja os ${list.length} modelos de ${c.name.toLowerCase()} JWL, compare especificações e encontre a revenda mais próxima.`.slice(0, 300);
  const crumbs = [{ name: 'Início', path: '/' }, { name: 'Produtos', path: '/produtos/' }, { name: c.name, path }];
  return {
    meta: {
      path,
      title,
      description,
      og: o.og,
      crumbs,
      schema: [webPage('CollectionPage', path, title, description), itemList(c.name, list.map((p) => ({ name: p.name, url: productUrl(p) }))), ...(c.faq.length ? [faqSchema(c.faq)] : [])],
      modules: ['reveal'],
    },
    body: html`<section class="phead wrap">
  ${breadcrumbs(crumbs)}
  <h1 class="h1">${c.name}</h1>
  ${c.intro.map((p, i) => html`<p${attrs({ class: i === 0 ? 'phead__lead' : 'phead__p' })}>${p}</p>`)}
</section>
<section class="catalog wrap">
  <div class="catalog__bar">${chips(c.slug)}</div>
  <ul class="pgrid">${list.map((p, i) => productCard(p, { priority: i < 4 }))}</ul>
</section>
${faqBlock(c.faq, `Dúvidas sobre ${c.name.toLowerCase()}`)}
${ctaStores()}`,
  };
};

const summary = (p: Product): string => {
  const c = cat(p);
  const parts: string[] = [`O ${p.name} é ${/^(microfone|mesa|interface|transmissor|plug|globo|copo|cápsula|fonte)/i.test(p.tagline) ? 'um(a) ' : ''}${p.tagline.charAt(0).toLowerCase() + p.tagline.slice(1)} da JWL Brasil, da linha de ${c.name.toLowerCase()}.`];
  const f = spec(p, /^(frequ[êe]ncia|faixa de (rf|frequ)|frequ[êe]ncia de trabalho|faixa de frequ[êe]ncia operacional)/i);
  if (f && /MHz/i.test(f)) parts.push(`Opera em UHF, na faixa de ${f.replace(/^UHF:?\s*/i, '')}.`);
  const r = spec(p, /^(alcance|dist[âa]ncia|faixa de trabalho)/i);
  if (r) parts.push(`Alcance informado: ${r.replace(/\(.*?\)/g, '').trim().toLowerCase()}.`);
  const resp = spec(p, /^(resposta de [áa]udio|resposta de frequ|frequ[êe]ncia de resposta)/i);
  if (resp) parts.push(`Resposta de frequência de ${resp}.`);
  parts.push(`Tem garantia de ${company.warrantyMonths} meses e é vendido nas revendas JWL de todo o país.`);
  return parts.join(' ').replace(/um\(a\) (mesa|interface|cápsula|fonte)/i, 'uma $1').replace(/um\(a\) /i, 'um ');
};

export const productPage = (p: Product, o: { og: string; video?: { av1: string; h264: string; poster: string; date: string } }): Page => {
  const c = cat(p);
  const path = productUrl(p);
  const hl = highlights(p);
  const faq = productFaq(p);
  const title = `${p.name} JWL — ${p.tagline.replace(/ — .*$/, '')}`.slice(0, 68);
  const description = `${p.name}: ${p.tagline.charAt(0).toLowerCase() + p.tagline.slice(1)}. ${hl.map((h) => `${h.k} ${h.v}`).join(', ')}${hl.length ? '. ' : ''}Ficha técnica, fotos e onde comprar.`.slice(0, 300);
  const crumbs = [{ name: 'Início', path: '/' }, { name: 'Produtos', path: '/produtos/' }, { name: c.name, path: categoryUrl(c.slug) }, { name: p.name, path }];
  const imgs = p.images.map((src) => variantUrl(src, 1200));
  const rel = related(p);
  return {
    meta: {
      path,
      title,
      description,
      og: o.og,
      ogAlt: `${p.name} — ${p.tagline}`,
      type: 'product',
      crumbs,
      head: p.images[0] ? preloadImage(p.images[0], '(min-width: 1000px) 560px, 92vw') : undefined,
      schema: [
        webPage('ItemPage', path, title, description, { mainEntity: { '@id': `https://jwlbrasil.com.br${path}#produto` } }),
        productSchema(p, imgs, o.video ? { url: o.video.h264, poster: o.video.poster, date: o.video.date } : undefined),
        faqSchema(faq),
      ],
      modules: ['gallery', 'reveal', 'video'],
    },
    body: html`<div class="wrap prod__crumbs">${breadcrumbs(crumbs)}</div>
<section class="prod wrap">
  <div class="gallery" data-gallery>
    <div class="gallery__main">
      <button type="button" class="gallery__zoom" data-gallery-zoom aria-label="Ampliar foto do ${p.name}">
        ${p.images[0] ? picture(p.images[0], { alt: `${p.name} — ${p.tagline}`, sizes: '(min-width: 1000px) 560px, 92vw', priority: true, fallbackWidth: 840, vt: vtName(p.slug), imgClass: 'gallery__img' }) : ''}
      </button>
    </div>
    ${p.images.length > 1
      ? html`<ul class="gallery__thumbs" aria-label="Fotos do produto">${p.images.map((src, i) => {
          const info = image(src);
          const big = info.webp.find((v) => v.w >= 840) ?? info.webp[info.webp.length - 1]!;
          const bigAvif = info.avif.find((v) => v.w >= 840) ?? info.avif[info.avif.length - 1]!;
          return html`<li><button type="button" data-gallery-thumb data-webp="${url(big.file)}" data-avif="${url(bigAvif.file)}" data-full="${variantUrl(src, 1200)}"${attrs({ 'aria-current': i === 0 ? 'true' : undefined })} aria-label="Foto ${i + 1} de ${p.images.length}">${picture(src, { alt: '', sizes: '84px', fallbackWidth: 200 })}</button></li>`;
        })}</ul>`
      : ''}
  </div>
  <div class="prod__info">
    <p class="prod__cat"><a href="${categoryUrl(c.slug)}">${c.name}</a></p>
    <h1 class="prod__name">${p.name}</h1>
    <p class="prod__tag">${p.tagline}</p>
    ${hl.length ? html`<dl class="specline specline--big">${hl.map((h) => html`<div><dt>${h.k}</dt><dd>${h.v}</dd></div>`)}</dl>` : ''}
    <p class="prod__summary">${summary(p)}</p>
    <div class="prod__btns">
      <a class="btn btn--red btn--lg" href="/lojas/">${icon('pin')}Onde comprar o ${p.name}</a>
      <a class="btn btn--ghost btn--lg" href="/contato/?produto=${encodeURIComponent(p.name)}">Falar com a JWL</a>
    </div>
    <ul class="prod__trust">
      <li>${icon('shield')}Garantia de ${company.warrantyMonths} meses</li>
      <li>${icon('wrench')}<a href="/assistencia-tecnica/">Assistência técnica de fábrica</a></li>
      <li>${icon('whatsapp')}<a href="${waLink(`Olá! Tenho uma dúvida técnica sobre o ${p.name}.`)}" rel="noopener" target="_blank">Dúvida técnica no WhatsApp</a></li>
    </ul>
  </div>
</section>

${o.video
  ? html`<section class="pvideo wrap" aria-labelledby="video-${p.slug}">
  <h2 id="video-${p.slug}" class="h2">${p.name} em vídeo</h2>
  <video class="pvideo__v" controls playsinline preload="none" poster="${o.video.poster}" width="1280" height="720" data-autoplay-inview>
    <source src="${o.video.av1}" type='video/mp4; codecs="av01.0.05M.08, mp4a.40.2"'>
    <source src="${o.video.h264}" type="video/mp4">
  </video>
</section>`
  : ''}

<section class="rack wrap" aria-labelledby="ficha">
  <h2 id="ficha" class="h2">Ficha técnica do ${p.name}</h2>
  <div class="rack__panel">
    ${p.specs.map((g) => html`<div class="rack__group">
      ${p.specs.length > 1 || g.title !== 'Especificações' ? html`<h3 class="rack__title">${g.title}</h3>` : ''}
      <dl class="rack__dl">${g.items.map((it) => (it.label ? html`<div><dt>${it.label}</dt><dd>${it.value}</dd></div>` : html`<div class="rack__note"><dd>${it.text}</dd></div>`))}</dl>
    </div>`)}
  </div>
  <p class="rack__foot">Modelo/SKU: ${p.sku}. Especificações informadas pelo fabricante; podem mudar sem aviso prévio.</p>
</section>

${faqBlock(faq, `Perguntas sobre o ${p.name}`)}

${rel.length
  ? html`<section class="related wrap" aria-labelledby="rel">
  <h2 id="rel" class="h2">Combina com o ${p.name}</h2>
  <ul class="pgrid pgrid--4">${rel.map((r) => productCard(r))}</ul>
</section>`
  : ''}
${supportBand()}
${ctaStores(`Onde comprar o ${p.name}`)}`,
  };
};
