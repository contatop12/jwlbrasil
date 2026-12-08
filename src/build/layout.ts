/** Casca de todas as páginas: <head> com SEO, cabeçalho, rodapé, aviso e consentimento. */
import { company, fullAddress, nav, SITE_URL, waLink, categories, YEARS } from '../data/site.ts';
import { attrs, html, jsonScript, raw, type Safe } from '../shared/html.ts';
import { categoryUrl } from './catalog.ts';
import { picture } from './images.ts';
import { organizationRef, orgSchema, websiteSchema, breadcrumbSchema } from './schema.ts';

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

const ICONS: Record<string, string> = {
  whatsapp: '<path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .1-1.3c0-.1-.2-.2-.5-.3Z" fill="currentColor"/>',
  phone: '<path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1l-2.3 2.2Z" fill="currentColor"/>',
  mail: '<path d="M3 5h18v14H3z" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="m3 6 9 7 9-7" fill="none" stroke="currentColor" stroke-width="1.8"/>',
  pin: '<path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12Z" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="10" r="2.6" fill="currentColor"/>',
  instagram: '<rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="17.3" cy="6.7" r="1.2" fill="currentColor"/>',
  facebook: '<path d="M14 8V6.3c0-.8.2-1.3 1.4-1.3H17V2h-2.6C11.3 2 10 3.6 10 6.2V8H8v3h2v11h4V11h2.7l.4-3H14Z" fill="currentColor"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="m15.5 15.5 5 5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  locate: '<circle cx="12" cy="12" r="7" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="2.5" fill="currentColor"/><path d="M12 1v4M12 19v4M1 12h4M19 12h4" stroke="currentColor" stroke-width="1.8"/>',
  menu: '<path d="M3 7h18M3 12h18M3 17h18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  close: '<path d="m5 5 14 14M19 5 5 19" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  play: '<path d="M8 5v14l11-7z" fill="currentColor"/>',
  mic: '<rect x="9" y="2" width="6" height="12" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4M8 22h8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  rotate: '<path d="M20 11.5c0 2.5-3.6 4.5-8 4.5s-8-2-8-4.5S7.6 7 12 7c2 0 3.8.4 5.2 1" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M15.2 5.4 17.8 8l-3.2 1.2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  shield: '<path d="M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5l-8-3Z" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="m8.5 12 2.5 2.5 4.5-5" fill="none" stroke="currentColor" stroke-width="1.8"/>',
  wrench: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.2L3 17.8V21h3.2l6.3-6.3a4 4 0 0 0 5.2-5.4l-2.6 2.6-2.4-.6-.6-2.4 2.6-2.6Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
  wave: '<path d="M2 12h3l2-6 3 12 3-15 3 18 2-9h4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/>',
  printer: '<path d="M6 9V3h12v6M6 18H4v-7h16v7h-2M7 14h10v7H7z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
  arrow: '<path d="M5 12h14m-6-6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  external: '<path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
};
export const icon = (name: string, cls = 'i'): Safe => raw(`<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICONS[name] ?? ''}</svg>`);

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
    <p><a href="/politica-de-privacidade/">Política de privacidade</a> <a href="/termos-de-uso/">Termos de uso</a> <button type="button" class="linklike" data-consent-open>Cookies</button></p>
    <p class="ftr__dev">Desenvolvido por <a href="https://p12digital.com.br/" rel="noopener" target="_blank">P12 Digital</a></p>
  </div>
</footer>
<a class="wa-float" href="${waLink('Olá! Vim do site da JWL e preciso de suporte técnico.')}" rel="noopener" target="_blank" aria-label="Suporte técnico no WhatsApp">${icon('whatsapp')}<span>Suporte</span></a>
<div class="consent" data-consent hidden role="region" aria-label="Preferências de cookies">
  <p>Usamos cookies do Google Analytics para medir visitas e melhorar o site, só com a sua permissão. <a href="/politica-de-privacidade/#cookies">Saiba mais</a>.</p>
  <div class="consent__btns"><button type="button" class="btn btn--ghost btn--sm" data-consent-no>Recusar</button><button type="button" class="btn btn--red btn--sm" data-consent-yes>Aceitar</button></div>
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

export { organizationRef, fullAddress };
