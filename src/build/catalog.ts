/** Catálogo: tipos, URLs e dados derivados (destaques, FAQ automática, relacionados, lojas). */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { categories, categoryBySlug, IBGE_UF, UF_NAMES, type Category } from '../data/site.ts';
import { slugify } from '../shared/html.ts';

export interface SpecItem {
  label?: string;
  value?: string;
  text?: string;
}
export interface SpecGroup {
  title: string;
  items: SpecItem[];
}
export interface Product {
  slug: string;
  legacySlug: string | null;
  name: string;
  sku: string;
  category: string;
  tagline: string;
  specs: SpecGroup[];
  images: string[];
  video: string | null;
  tags: string[];
}
export interface Store {
  slug: string;
  name: string;
  address: string;
  district: string;
  city: string;
  uf: string;
  cep: string | null;
  phone: string | null;
  phoneDigits: string | null;
  lat: number | null;
  lng: number | null;
  website: string | null;
}

const ROOT = process.cwd();
const readJson = <T>(p: string): T => JSON.parse(readFileSync(join(ROOT, p), 'utf8')) as T;

const ORDER = categories.map((c) => c.slug);
export const products: Product[] = readJson<Product[]>('src/data/products.json').sort(
  (a, b) => ORDER.indexOf(a.category) - ORDER.indexOf(b.category) || a.name.localeCompare(b.name, 'pt-BR', { numeric: true }),
);
export const stores: Store[] = readJson<Store[]>('src/data/stores.json').sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));

export const productUrl = (p: Product): string => `/produtos/${p.category}/${p.slug}/`;
export const categoryUrl = (slug: string): string => `/categoria-produto/${slug}/`;
export const storeUrl = (s: Store): string => `/lojas/${s.slug}/`;
export const stateUrl = (uf: string): string => `/lojas/estado/${uf.toLowerCase()}/`;
export const cat = (p: Product): Category => categoryBySlug.get(p.category)!;
export const byCategory = (slug: string): Product[] => products.filter((p) => p.category === slug);
export const productBySlug = new Map(products.map((p) => [p.slug, p]));

/** Procura um valor de especificação por rótulo (regex), em todos os grupos. */
export const spec = (p: Product, re: RegExp): string | undefined => {
  for (const g of p.specs) for (const it of g.items) if (it.label && re.test(it.label)) return it.value;
  return undefined;
};
const hasText = (p: Product, re: RegExp): boolean => p.specs.some((g) => g.items.some((i) => re.test(i.text ?? '') || re.test(i.value ?? '')));

/** Até 4 destaques curtos para cards e topo da página de produto. */
export const highlights = (p: Product): { k: string; v: string }[] => {
  const out: { k: string; v: string }[] = [];
  const push = (k: string, v: string | undefined): void => {
    if (v && out.length < 4 && !out.some((o) => o.k === k)) out.push({ k, v: v.replace(/^UHF:?\s*/i, '').replace(/\s*\(.*?\)\s*/g, ' ').trim() });
  };
  push('Frequência', spec(p, /^(frequ[êe]ncia|faixa de (rf|frequ)|frequ[êe]ncia de trabalho|faixa de frequ[êe]ncia operacional)/i));
  push('Canais', spec(p, /^(canais|n[úu]mero de canais|canal ajust)/i));
  push('Alcance', spec(p, /^(alcance|dist[âa]ncia|faixa de trabalho)/i));
  push('Pilhas', spec(p, /^(dura[çc][ãa]o d|tempo de uso)/i));
  push('Resposta', spec(p, /^(resposta de [áa]udio|resposta de frequ|frequ[êe]ncia de resposta)/i));
  push('Resolução', spec(p, /^resolu[çc][ãa]o/i));
  push('Conexão', spec(p, /^conectividade/i));
  push('Phantom', spec(p, /^phantom/i));
  push('Diretividade', spec(p, /^(diretividade|padr[ãa]o polar)/i));
  push('Sensibilidade', spec(p, /^sensibilidade/i));
  push('Impedância', spec(p, /^imped[âa]ncia/i));
  push('Alimentação', spec(p, /^(alimenta|fonte de alimenta|input)/i));
  return out;
};

const lc = (s: string): string => s.charAt(0).toLowerCase() + s.slice(1);

/** Perguntas e respostas geradas a partir da ficha técnica (só o que está na página). */
export const productFaq = (p: Product): { q: string; a: string }[] => {
  const f: { q: string; a: string }[] = [];
  const n = p.name;
  const freq = spec(p, /^(frequ[êe]ncia|faixa de (rf|frequ)|frequ[êe]ncia de trabalho|faixa de frequ[êe]ncia operacional)/i);
  if (freq && /MHz/i.test(freq)) f.push({ q: `Qual a frequência do ${n}?`, a: `O ${n} opera na faixa UHF de ${freq.replace(/^UHF:?\s*/i, '')}.` });
  const range = spec(p, /^(alcance|dist[âa]ncia|faixa de trabalho)/i);
  if (range) f.push({ q: `Qual o alcance do ${n}?`, a: `O alcance informado na ficha técnica é de ${lc(range.replace(/\(.*?\)/g, '').trim())}. Paredes, estruturas metálicas e outros equipamentos sem fio podem reduzir essa distância.` });
  const bat = spec(p, /^(dura[çc][ãa]o d|tempo de uso)/i);
  const pil = spec(p, /^(pilhas|fonte de alimenta|alimenta[çc][ãa]o|tens[ãa]o de alimenta)/i);
  if (bat) f.push({ q: `Quanto tempo dura a bateria do ${n}?`, a: `${bat.replace(/^até/i, 'Até')} de uso${pil ? `, com alimentação ${lc(pil)}` : ''}.` });
  const ch = spec(p, /^(canais|n[úu]mero de canais|canal ajust)/i);
  if (ch) f.push({ q: `Quantos canais o ${n} tem?`, a: `${ch.charAt(0).toUpperCase() + ch.slice(1)}. Isso permite trocar de canal se houver interferência ou mais de um sistema no mesmo local.` });
  if (/microfone/.test(p.category)) {
    const dyn = hasText(p, /din[âa]mic/i);
    const cond = hasText(p, /condensador/i);
    if (dyn || cond) f.push({ q: `O ${n} é dinâmico ou condensador?`, a: dyn && cond ? `O kit combina cápsula dinâmica (bastão) e condensadora (headset), conforme a ficha técnica.` : dyn ? `É um microfone dinâmico: resistente, não precisa de phantom power e capta principalmente o som à frente da cápsula.` : `Usa cápsula condensadora, mais sensível a detalhes da voz.` });
  }
  const ph = spec(p, /^phantom/i);
  if (ph) f.push({ q: `O ${n} tem phantom power?`, a: /n[ãa]o/i.test(ph) ? `Não.` : `Sim${/\d/.test(ph) ? `, de ${ph}` : ''}: alimenta microfones condensadores pela própria entrada XLR.` });
  f.push({ q: `Onde comprar o ${n}?`, a: `O ${n} é vendido pelas lojas revendedoras JWL em todo o Brasil. Busque a mais próxima pelo CEP na página Onde comprar ou fale com a JWL pelo telefone (11) 3349-7800.` });
  f.push({ q: `O ${n} tem garantia?`, a: `Sim, 6 meses a partir da compra, com assistência técnica própria da JWL em São Paulo.` });
  return f;
};

export const related = (p: Product, n = 4): Product[] => {
  const same = byCategory(p.category).filter((x) => x.slug !== p.slug);
  const base = p.name.match(/^[A-Z]+-?\d+/)?.[0];
  const family = products.filter((x) => x.slug !== p.slug && base && x.name.includes(base) && x.category !== p.category);
  return [...family, ...same].slice(0, n);
};

// ------------------------------------------------------------------ lojas

export const ufsWithStores = (): { uf: string; name: string; count: number; cities: number }[] => {
  const m = new Map<string, Store[]>();
  for (const s of stores) m.set(s.uf, [...(m.get(s.uf) ?? []), s]);
  return [...m.entries()]
    .map(([uf, list]) => ({ uf, name: UF_NAMES[uf] ?? uf, count: list.length, cities: new Set(list.map((s) => s.city)).size }))
    .sort((a, b) => b.count - a.count);
};
export const storesIn = (uf: string): Store[] => stores.filter((s) => s.uf === uf);
export const citySlug = (city: string): string => slugify(city);

const R = 6371;
export const distanceKm = (a: { lat: number; lng: number }, b: { lat: number; lng: number }): number => {
  const rad = (x: number): number => (x * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};
export const nearby = (s: Store, n = 4): { store: Store; km: number }[] => {
  if (s.lat === null || s.lng === null) return storesIn(s.uf).filter((x) => x.slug !== s.slug).slice(0, n).map((store) => ({ store, km: NaN }));
  return stores
    .filter((x) => x.slug !== s.slug && x.lat !== null && x.lng !== null)
    .map((store) => ({ store, km: distanceKm(s as { lat: number; lng: number }, store as { lat: number; lng: number }) }))
    .sort((a, b) => a.km - b.km)
    .slice(0, n);
};

/** Dados enxutos para o buscador de lojas no navegador. */
export const storesJson = (): string =>
  JSON.stringify(
    stores.map((s) => [s.slug, s.name, s.address, s.district, s.city, s.uf, s.cep ?? '', s.phone ?? '', s.phoneDigits ?? '', s.lat ?? 0, s.lng ?? 0]),
  );

// ------------------------------------------------------------------ mapa do Brasil (SVG)

/** Projeção equiretangular com correção de cosseno na latitude média do Brasil. */
const BOUNDS = { minLng: -74.1, maxLng: -34.7, minLat: -33.8, maxLat: 5.3 };
const K = Math.cos((-14 * Math.PI) / 180);
export const MAP_W = 1000;
export const MAP_H = Math.round(((BOUNDS.maxLat - BOUNDS.minLat) / ((BOUNDS.maxLng - BOUNDS.minLng) * K)) * MAP_W);
export const project = (lat: number, lng: number): [number, number] => [
  +(((lng - BOUNDS.minLng) / (BOUNDS.maxLng - BOUNDS.minLng)) * MAP_W).toFixed(1),
  +(((BOUNDS.maxLat - lat) / (BOUNDS.maxLat - BOUNDS.minLat)) * MAP_H).toFixed(1),
];

interface Geo {
  features: { properties: { codarea: string }; geometry: { type: 'Polygon' | 'MultiPolygon'; coordinates: number[][][] | number[][][][] } }[];
}
let statePathsCache: { uf: string; d: string; cx: number; cy: number }[] | null = null;
export const statePaths = (): { uf: string; d: string; cx: number; cy: number }[] => {
  if (statePathsCache) return statePathsCache;
  const geo = readJson<Geo>('assets-src/geo/br-uf.geojson');
  statePathsCache = geo.features.map((f) => {
    const polys = (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates) as number[][][][];
    let sx = 0;
    let sy = 0;
    let n = 0;
    const d = polys
      .map((poly) =>
        poly
          .map((ring) => {
            let last = '';
            const pts: string[] = [];
            for (const [lng, lat] of ring as unknown as [number, number][]) {
              const [x, y] = project(lat, lng);
              const key = `${Math.round(x)},${Math.round(y)}`;
              if (key === last) continue; // simplificação: descarta pontos que caem no mesmo pixel
              last = key;
              pts.push(key);
              sx += x;
              sy += y;
              n++;
            }
            return 'M' + pts.join('L') + 'Z';
          })
          .join(''),
      )
      .join('');
    return { uf: IBGE_UF[f.properties.codarea] ?? f.properties.codarea, d, cx: Math.round(sx / n), cy: Math.round(sy / n) };
  });
  return statePathsCache;
};
