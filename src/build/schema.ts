/** Dados estruturados (schema.org, JSON-LD). Só marcamos o que aparece na página. */
import { company, FOUNDED, SITE_URL } from '../data/site.ts';
import type { Product, Store } from './catalog.ts';
import { cat, productUrl, storeUrl } from './catalog.ts';

const ORG_ID = `${SITE_URL}/#organizacao`;
export const organizationRef = { '@id': ORG_ID };
const abs = (p: string): string => (p.startsWith('http') ? p : SITE_URL + p);

let logoUrl = '/img/logo.png';
export const setLogoUrl = (u: string): void => {
  logoUrl = u;
};

const postal = {
  '@type': 'PostalAddress',
  streetAddress: company.address.street,
  addressLocality: company.address.city,
  addressRegion: company.address.uf,
  postalCode: company.address.cep,
  addressCountry: 'BR',
};

export const orgSchema = (): object => ({
  '@type': 'Organization',
  '@id': ORG_ID,
  name: company.name,
  legalName: company.legalName,
  alternateName: ['JWL', 'JWL Áudio'],
  url: SITE_URL + '/',
  logo: { '@type': 'ImageObject', url: abs(logoUrl) },
  description: company.description,
  slogan: company.slogan,
  foundingDate: String(FOUNDED),
  address: postal,
  email: company.emails.vendas,
  telephone: company.phone.e164,
  contactPoint: [
    { '@type': 'ContactPoint', contactType: 'sales', telephone: company.phone.e164, email: company.emails.vendas, areaServed: 'BR', availableLanguage: 'pt-BR' },
    { '@type': 'ContactPoint', contactType: 'technical support', telephone: '+' + company.whatsapp.number, email: company.emails.assistencia, areaServed: 'BR', availableLanguage: 'pt-BR' },
  ],
  sameAs: [company.social.instagram, company.social.facebook],
  knowsAbout: ['microfones sem fio UHF', 'microfones dinâmicos', 'mesas de som', 'interfaces de áudio', 'áudio profissional'],
});

export const websiteSchema = (): object => ({
  '@type': 'WebSite',
  '@id': `${SITE_URL}/#site`,
  url: SITE_URL + '/',
  name: 'JWL Brasil',
  inLanguage: 'pt-BR',
  publisher: organizationRef,
  potentialAction: { '@type': 'SearchAction', target: `${SITE_URL}/produtos/?busca={search_term_string}`, 'query-input': 'required name=search_term_string' },
});

export const breadcrumbSchema = (crumbs: { name: string; path: string }[]): object => ({
  '@type': 'BreadcrumbList',
  itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: abs(c.path) })),
});

export const webPage = (type: string, path: string, name: string, description: string, extra: object = {}): object => ({
  '@type': type,
  '@id': abs(path) + '#pagina',
  url: abs(path),
  name,
  description,
  inLanguage: 'pt-BR',
  isPartOf: { '@id': `${SITE_URL}/#site` },
  about: organizationRef,
  ...extra,
});

export const faqSchema = (faq: { q: string; a: string }[]): object => ({
  '@type': 'FAQPage',
  mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
});

export const productSchema = (p: Product, images: string[], video?: { url: string; poster: string; date: string }): object => ({
  '@type': 'Product',
  '@id': abs(productUrl(p)) + '#produto',
  name: `${p.name} — ${p.tagline}`.replace(/ — .*? — /, ' — '),
  sku: p.sku,
  mpn: p.sku,
  model: p.name,
  category: cat(p).name,
  description: p.tagline,
  image: images.map(abs),
  url: abs(productUrl(p)),
  brand: { '@type': 'Brand', name: 'JWL' },
  manufacturer: organizationRef,
  additionalProperty: p.specs.flatMap((g) => g.items.filter((i) => i.label).map((i) => ({ '@type': 'PropertyValue', name: i.label, value: i.value }))).slice(0, 40),
  ...(video
    ? { subjectOf: { '@type': 'VideoObject', name: `${p.name} em detalhes`, description: `Vídeo de apresentação do ${p.name}.`, thumbnailUrl: abs(video.poster), contentUrl: abs(video.url), uploadDate: video.date } }
    : {}),
});

export const itemList = (name: string, items: { name: string; url: string }[]): object => ({
  '@type': 'ItemList',
  name,
  numberOfItems: items.length,
  itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, url: abs(it.url) })),
});

export const storePlace = (s: Store): object => ({
  '@type': 'Store',
  '@id': abs(storeUrl(s)) + '#loja',
  name: s.name,
  url: abs(storeUrl(s)),
  address: { '@type': 'PostalAddress', streetAddress: s.address, addressLocality: s.city, addressRegion: s.uf, postalCode: s.cep ?? undefined, addressCountry: 'BR' },
  ...(s.phone ? { telephone: s.phone } : {}),
  ...(s.lat !== null ? { geo: { '@type': 'GeoCoordinates', latitude: s.lat, longitude: s.lng } } : {}),
});
