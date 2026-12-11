/** sitemap.xml, robots.txt, llms.txt, llms-full.txt, _headers, _redirects e manifest. */
import { categories, company, counterfeitTips, FOUNDED, fullAddress, homeFaq, SITE_URL, supportFaq, UF_NAMES, YEARS } from '../data/site.ts';
import { esc } from '../shared/html.ts';
import { byCategory, categoryUrl, highlights, products, productUrl, stores, storesIn, ufsWithStores, type Product } from './catalog.ts';
import { variantUrl } from './images.ts';

export interface SitemapEntry {
  path: string;
  images?: { loc: string; title: string }[];
  priority?: number;
  changefreq?: 'weekly' | 'monthly' | 'yearly';
}

export const sitemap = (entries: SitemapEntry[], lastmod: string): string => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${entries
  .map(
    (e) => `  <url>
    <loc>${SITE_URL}${e.path}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${e.changefreq ?? 'monthly'}</changefreq>
    <priority>${(e.priority ?? 0.5).toFixed(1)}</priority>${(e.images ?? [])
      .map((i) => `\n    <image:image><image:loc>${SITE_URL}${esc(i.loc)}</image:loc><image:title>${esc(i.title)}</image:title></image:image>`)
      .join('')}
  </url>`,
  )
  .join('\n')}
</urlset>
`;

export const productImagesForSitemap = (p: Product): { loc: string; title: string }[] => p.images.map((src, i) => ({ loc: variantUrl(src, 1200), title: `${p.name} — foto ${i + 1}` }));

const AI_BOTS = ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'Claude-User', 'PerplexityBot', 'Perplexity-User', 'Google-Extended', 'Applebot-Extended', 'Bingbot', 'CCBot', 'meta-externalagent', 'DuckAssistBot'];

export const robots = (): string => `# JWL Brasil — ${SITE_URL}
# Buscadores e assistentes de IA podem ler todo o conteúdo público.
User-agent: *
Allow: /
Disallow: /api/

${AI_BOTS.map((b) => `User-agent: ${b}\nAllow: /\nDisallow: /api/`).join('\n\n')}

Sitemap: ${SITE_URL}/sitemap.xml
`;

const line = (p: Product): string => {
  const hl = highlights(p);
  return `- [${p.name}](${SITE_URL}${productUrl(p)}): ${p.tagline}${hl.length ? ` (${hl.map((h) => `${h.k.toLowerCase()}: ${h.v}`).join('; ')})` : ''}`;
};

export const llms = (): string => `# JWL Brasil

> ${company.description} Sede em ${fullAddress}. Fundada em ${FOUNDED} (${YEARS} anos). Telefone ${company.phone.display}, vendas ${company.emails.vendas}, assistência técnica ${company.emails.assistencia} e WhatsApp ${company.whatsapp.display}.

Fatos principais:
- Garantia de ${company.warrantyMonths} meses a partir da compra, com assistência técnica permanente feita pela fábrica (inclui ajuste de frequência de microfones sem fio).
- ${products.length} produtos em ${categories.length} linhas; ${stores.length} lojas revendedoras em ${ufsWithStores().length} estados.
- Os produtos não são vendidos diretamente pelo site: a compra é feita nas revendas credenciadas.
- Existe falsificação do microfone U-585; o original opera entre 619 e 692 MHz.

## Páginas principais
- [Produtos](${SITE_URL}/produtos/): catálogo completo com filtros por linha
- [Onde comprar](${SITE_URL}/lojas/): busca de revendas por CEP, cidade ou estado
- [Assistência técnica](${SITE_URL}/assistencia-tecnica/): garantia, conserto e ajuste de frequência
- [Como identificar um U-585 original](${SITE_URL}/u-585-original/)
- [Sobre a JWL](${SITE_URL}/sobre-nos/)
- [Contato](${SITE_URL}/contato/)
- [Catálogo para imprimir](${SITE_URL}/catalogo/)

## Linhas de produto
${categories.map((c) => `- [${c.name}](${SITE_URL}${categoryUrl(c.slug)}): ${c.short}`).join('\n')}

## Produtos
${products.map(line).join('\n')}

## Opcional
- [Versão completa para IA, com fichas técnicas e lista de lojas](${SITE_URL}/llms-full.txt)
`;

export const llmsFull = (): string => {
  const out: string[] = [`# JWL Brasil — conteúdo completo\n\n${company.description}\n\nEndereço: ${fullAddress}. Telefone ${company.phone.display}. WhatsApp de suporte ${company.whatsapp.display}. E-mails: ${company.emails.vendas} (vendas) e ${company.emails.assistencia} (assistência).\n`];
  out.push('## Perguntas frequentes\n' + [...homeFaq, ...supportFaq].map((f) => `### ${f.q}\n${f.a}`).join('\n\n'));
  out.push('## Como identificar um U-585 original\n' + counterfeitTips.map((t) => `- ${t.t}: ${t.d}`).join('\n'));
  for (const c of categories) {
    const list = byCategory(c.slug);
    if (!list.length) continue;
    out.push(`## ${c.name}\n${c.intro.join('\n\n')}`);
    for (const p of list) {
      const specs = p.specs.map((g) => `${g.title ? `**${g.title}**\n` : ''}${g.items.map((i) => (i.label ? `- ${i.label}: ${i.value}` : `- ${i.text}`)).join('\n')}`).join('\n');
      out.push(`### ${p.name}\n${p.tagline}. URL: ${SITE_URL}${productUrl(p)}\n\n${specs}`);
    }
  }
  out.push(
    '## Lojas revendedoras por estado\n' +
      ufsWithStores()
        .map((u) => `### ${UF_NAMES[u.uf]} (${u.count})\n` + storesIn(u.uf).map((s) => `- ${s.name} — ${s.address}, ${s.city}/${s.uf}${s.phone ? ` — ${s.phone}` : ''}`).join('\n'))
        .join('\n\n'),
  );
  return out.join('\n\n') + '\n';
};

// HSTS sem includeSubDomains: cpanel., mail., autodiscover. e ftp. (hospedagem do e-mail) não têm HTTPS válido,
// e o navegador bloquearia esses endereços sem opção de prosseguir.
export const headers = (): string => `/*
  X-Content-Type-Options: nosniff
  X-Frame-Options: SAMEORIGIN
  Referrer-Policy: strict-origin-when-cross-origin
  Strict-Transport-Security: max-age=31536000
  Permissions-Policy: camera=(), payment=(), usb=(), geolocation=(self), microphone=(self)
  Cross-Origin-Opener-Policy: same-origin
  Content-Security-Policy: default-src 'self'; script-src 'self' 'inline-speculation-rules' https://www.googletagmanager.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://i.ytimg.com https://*.google-analytics.com https://*.googletagmanager.com; font-src 'self'; media-src 'self'; connect-src 'self' https://viacep.com.br https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com; frame-src https://www.youtube-nocookie.com; frame-ancestors 'self'; base-uri 'self'; form-action 'self'; object-src 'none'; upgrade-insecure-requests

/assets/*
  Cache-Control: public, max-age=31536000, immutable
/img/*
  Cache-Control: public, max-age=31536000, immutable
/video/*
  Cache-Control: public, max-age=31536000, immutable
/fonts/*
  Cache-Control: public, max-age=31536000, immutable
  Access-Control-Allow-Origin: *
/mapa/*
  Cache-Control: public, max-age=31536000, immutable
/og/*
  Cache-Control: public, max-age=604800
/dados/*
  Cache-Control: public, max-age=3600, stale-while-revalidate=86400
/llms.txt
  Content-Type: text/plain; charset=utf-8
/llms-full.txt
  Content-Type: text/plain; charset=utf-8
`;

export const redirects = (): string => {
  const lines = [
    '# URLs antigas do WordPress → novas páginas (301)',
    ...products.filter((p) => p.legacySlug).map((p) => `/produtos/${p.category}/${p.legacySlug}/ ${productUrl(p)} 301`),
    // /produtos/<categoria>/ (URL de produto sem o modelo) → página da categoria
    ...categories.flatMap((c) => [`/produtos/${c.slug}/ ${categoryUrl(c.slug)} 301`, `/produtos/${c.slug} ${categoryUrl(c.slug)} 301`]),
    '/carrinho/ /produtos/ 301',
    '/carrinho /produtos/ 301',
    '/loja/ /produtos/ 301',
    '/minha-conta/ /contato/ 301',
    '/finalizar-compra/ /produtos/ 301',
    '/lojas/1514/ /lojas/ 301',
    '/2023/07/21/ola-mundo/ / 301',
    '/feed/ / 301',
    '/category/* / 301',
    '/et_tb_item_type/* / 301',
    '/author/* /sobre-nos/ 301',
    '/produto-tag/* /produtos/ 301',
    '/categoria-produto/:cat/page/* /categoria-produto/:cat/ 301',
    '/wp-content/uploads/* /produtos/ 302',
  ];
  return lines.join('\n') + '\n';
};

export const manifest = (): string =>
  JSON.stringify(
    {
      name: 'JWL Brasil',
      short_name: 'JWL',
      description: company.description,
      lang: 'pt-BR',
      start_url: '/',
      display: 'standalone',
      background_color: '#000000',
      theme_color: '#000000',
      icons: [
        { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
        { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
    },
    null,
    1,
  );
