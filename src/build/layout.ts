/** Casca de todas as páginas: <head> com SEO, cabeçalho, rodapé, aviso e consentimento. */
import { company, fullAddress, nav, SITE_URL, waLink, categories, YEARS } from '../data/site.ts';
import { attrs, html, jsonScript, raw, type Safe } from '../shared/html.ts';
import { categoryUrl } from './catalog.ts';
import { picture } from './images.ts';
import { organizationRef, orgSchema, websiteSchema, breadcrumbSchema } from './schema.ts';
import { icon } from './icons.ts';
import { fabContato } from './forms.ts';

export interface Crumb {
  name: string;
  path: string;
}
export interface PageMeta {
  path: string;
  title: string;
  description: string;
  og: string;
  ogAlt?: string;
  type?: 'website' | 'product' | 'article';
  schema?: object[];
  head?: Safe;
  noindex?: boolean;
  bodyClass?: string;
  crumbs?: Crumb[];
  /** módulos do cliente que a página usa (carregados sob demanda) */
  modules?: string[];
}
export interface Page {
  meta: PageMeta;
  body: Safe;
}
export interface Assets {
  css: string;
  js: string;
  font: string;
}


const abs = (p: string): string => (p.startsWith('http') ? p : SITE_URL + p);

/** Meta description até ~160 caracteres: corta no fim de frase quando possível, senão na última palavra. */
export const clampDesc = (d: string, max = 160): string => {
  if (d.length <= max) return d;
  const cut = d.slice(0, max);
  const dot = cut.lastIndexOf('. ');
  if (dot >= 90) return cut.slice(0, dot + 1);
  return cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:\s—-]+$/, '') + '…';
};

const head = (m: PageMeta, a: Assets): Safe => {
  const url = abs(m.path);
  const desc = clampDesc(m.description);
  const graph = [orgSchema(), websiteSchema(), ...(m.crumbs ? [breadcrumbSchema(m.crumbs)] : []), ...(m.schema ?? [])];
  return html`<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${m.title}</title>
<meta name="description" content="${desc}">
<link rel="canonical" href="${url}">
${m.noindex ? raw('<meta name="robots" content="noindex, follow">') : raw('<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">')}
<meta name="theme-color" content="#000000">
<meta name="color-scheme" content="light">
<meta name="format-detection" content="telephone=no">
<link rel="preload" href="${a.font}" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${a.css}">
${m.head ?? ''}
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="icon" href="/icon-192.png" type="image/png" sizes="192x192">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="alternate" type="text/plain" href="/llms.txt" title="llms.txt">
<meta property="og:locale" content="pt_BR">
<meta property="og:site_name" content="JWL Brasil">
<meta property="og:type" content="${m.type === 'product' ? 'product' : m.type === 'article' ? 'article' : 'website'}">
<meta property="og:title" content="${m.title}">
<meta property="og:description" content="${desc}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${abs(m.og)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${m.ogAlt ?? m.title}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${m.title}">
<meta name="twitter:description" content="${desc}">
<meta name="twitter:image" content="${abs(m.og)}">
<script type="speculationrules">{"prerender":[{"where":{"and":[{"href_matches":"/*"},{"not":{"href_matches":["/api/*","/*.pdf"]}}]},"eagerness":"moderate"}],"prefetch":[{"where":{"href_matches":"/*"},"eagerness":"conservative"}]}</script>
<script type="application/ld+json">${jsonScript({ '@context': 'https://schema.org', '@graph': graph })}</script>
<script type="module" src="${a.js}" data-modules="${(m.modules ?? []).join(' ')}"></script>`;
};

const header = (path: string): Safe => html`<a class="skip" href="#conteudo">Pular para o conteúdo</a>
<div class="notice" data-notice${path.startsWith('/u-585-original') ? raw(' hidden') : ''}>
  <p><strong>Atenção:</strong> há microfones U-585 falsificados no mercado. <a href="/u-585-original/">Veja como identificar o original</a>.</p>
  <button type="button" class="notice__x" data-notice-close aria-label="Fechar aviso">${icon('close')}</button>
</div>
<header class="hdr" data-hdr>
  <div class="hdr__in">
    <a class="hdr__logo" href="/" aria-label="JWL Brasil — página inicial">${picture('marca/logo-jwl-branco.png', { alt: 'JWL Brasil', sizes: '120px', fallbackWidth: 240, priority: true })}</a>
    <nav class="hdr__nav" id="menu" aria-label="Principal">
      <ul>${nav.map((n) => html`<li><a href="${n.href}"${attrs({ 'aria-current': path.startsWith(n.href) ? 'page' : undefined })}>${n.label}</a></li>`)}</ul>
    </nav>
    <a class="btn btn--red btn--sm hdr__cta" href="/lojas/">Encontrar loja</a>
    <button type="button" class="hdr__burger" aria-controls="menu" aria-expanded="false" data-burger><span class="sr">Abrir menu</span>${icon('menu')}</button>
  </div>
  <div class="hdr__meter" aria-hidden="true"><span data-progress></span></div>
</header>`;

const footer = (): Safe => html`<footer class="ftr">
  <div class="ftr__top wrap">
    <div class="ftr__brand">
      ${picture('marca/logo-jwl-branco.png', { alt: 'JWL Brasil', sizes: '160px', fallbackWidth: 240 })}
      <p>Áudio profissional desde 1995. ${YEARS} anos fabricando e importando microfones, mesas de som e acessórios.</p>
      <div class="ftr__social">
        <a href="${company.social.instagram}" rel="noopener" target="_blank" aria-label="Instagram da JWL Brasil">${icon('instagram')}</a>
        <a href="${company.social.facebook}" rel="noopener" target="_blank" aria-label="Facebook da JWL Brasil">${icon('facebook')}</a>
      </div>
    </div>
    <nav class="ftr__col" aria-label="Produtos">
      <h2>Produtos</h2>
      <ul>${categories.map((c) => html`<li><a href="${categoryUrl(c.slug)}">${c.name}</a></li>`)}</ul>
    </nav>
    <nav class="ftr__col" aria-label="Institucional">
      <h2>A JWL</h2>
      <ul>
        <li><a href="/sobre-nos/">Sobre nós</a></li>
        <li><a href="/catalogo/">Catálogo</a></li>
        <li><a href="/lojas/">Onde comprar</a></li>
        <li><a href="/assistencia-tecnica/">Assistência técnica</a></li>
        <li><a href="/u-585-original/">U-585 original</a></li>
        <li><a href="/contato/">Contato</a></li>
      </ul>
    </nav>
    <div class="ftr__col ftr__contact">
      <h2>Fale com a JWL</h2>
      <p><a href="tel:${company.phone.e164}">${icon('phone')}${company.phone.display}</a></p>
      <p><a href="${waLink('Olá! Vim do site da JWL e preciso de suporte.')}" rel="noopener" target="_blank">${icon('whatsapp')}${company.whatsapp.display} <small>suporte</small></a></p>
      <p><a href="mailto:${company.emails.vendas}">${icon('mail')}${company.emails.vendas}</a></p>
      <address><a href="${company.mapsUrl}" rel="noopener" target="_blank">${icon('pin')}<span>${company.address.street}<br>${company.address.district}, ${company.address.city}/${company.address.uf}<br>CEP ${company.address.cep}</span></a></address>
    </div>
  </div>
  <div class="ftr__seals wrap">
    ${picture('marca/hma-pro-audio.png', { alt: 'HMA Pro Audio', sizes: '140px', fallbackWidth: 240, class: 'ftr__seal' })}
    ${picture('marca/anatel.png', { alt: 'Anatel', sizes: '110px', fallbackWidth: 240, class: 'ftr__seal' })}
  </div>
  <div class="ftr__bottom wrap">
    <p>© ${new Date().getFullYear()} JWL Brasil — ${company.legalName}. Todos os direitos reservados.</p>
    <p><a href="/politica-de-privacidade/">Política de privacidade</a> <a href="/termos-de-uso/">Termos de uso</a></p>
    <p class="ftr__dev">Desenvolvido por <a href="https://p12digital.com.br/" rel="noopener" target="_blank">P12 Digital</a></p>
  </div>
</footer>
${fabContato()}
<div class="consent" data-consent hidden role="region" aria-label="Aviso de cookies">
  <p>Usamos cookies para melhorar sua experiência e medir o desempenho do site. <a href="/politica-de-privacidade/#cookies">Política de privacidade</a>.</p>
  <div class="consent__btns"><button type="button" class="consent__no" data-consent-no>Não quero</button><button type="button" class="btn btn--red btn--sm" data-consent-yes>Entendi</button></div>
</div>`;

export const breadcrumbs = (crumbs: Crumb[]): Safe => html`<nav class="crumbs" aria-label="Você está em"><ol>${crumbs.map((c, i) =>
  i === crumbs.length - 1 ? html`<li aria-current="page">${c.name}</li>` : html`<li><a href="${c.path}">${c.name}</a></li>`,
)}</ol></nav>`;

export const layout = (page: Page, a: Assets): string => {
  const m = page.meta;
  return `<!doctype html>
<html lang="pt-BR">
<head>
${head(m, a)}
</head>
<body${attrs({ class: m.bodyClass })}>
${header(m.path)}
<main id="conteudo" tabindex="-1">
${page.body}
</main>
${footer()}
</body>
</html>`;
};

export { organizationRef, fullAddress, icon };
