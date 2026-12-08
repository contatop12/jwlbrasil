/**
 * Pipeline de imagens: AVIF + WebP em várias larguras (cache em .cache/img), helpers <picture>,
 * preload da imagem LCP e geração das imagens Open Graph (1200×630).
 */
import sharp, { type OverlayOptions } from 'sharp';
import { createHash } from 'node:crypto';
import { access, copyFile, mkdir, readdir, readFile, stat, writeFile } from 'node:fs/promises';
import { dirname, extname, join, relative } from 'node:path';
import { attrs, html, type Safe } from '../shared/html.ts';

export interface Variant {
  w: number;
  file: string;
}
export interface ImageInfo {
  src: string;
  width: number;
  height: number;
  color: string;
  alpha: boolean;
  avif: Variant[];
  webp: Variant[];
}

const ROOT = process.cwd();
const SRC_DIR = join(ROOT, 'assets-src', 'images');
const CACHE_DIR = join(ROOT, '.cache', 'img');
const PIPELINE = 'v2';

const WIDTHS: Record<string, number[]> = {
  produtos: [200, 360, 560, 840, 1200],
  site: [480, 800, 1200, 1600, 2000],
  marca: [96, 160, 240, 480],
  videos: [480, 960, 1280],
  render: [360, 560, 840, 1200, 1600],
  fundo: [640, 1024, 1440],
};
const QUALITY = { avif: { quality: 50, effort: 5 }, webp: { quality: 76, effort: 5 } };
const manifest = new Map<string, ImageInfo>();

const exists = async (p: string): Promise<boolean> => access(p).then(() => true, () => false);

const walk = async (dir: string): Promise<string[]> => {
  const out: string[] = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...(await walk(p)));
    else if (/\.(jpe?g|png|webp|avif)$/i.test(e.name)) out.push(p);
  }
  return out;
};

const hex = (r: number, g: number, b: number): string => '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');

const processOne = async (abs: string): Promise<ImageInfo> => {
  const rel = relative(SRC_DIR, abs).replace(/\\/g, '/');
  const folder = rel.split('/')[0] ?? '';
  const buf = await readFile(abs);
  const widthsCfg = WIDTHS[folder] ?? [640, 1280];
  const hash = createHash('sha1').update(buf).update(PIPELINE).update(JSON.stringify(widthsCfg)).digest('hex').slice(0, 8);
  const base = rel.slice(0, -extname(rel).length);
  const metaFile = join(CACHE_DIR, `${base}.${hash}.json`);
  if (await exists(metaFile)) return JSON.parse(await readFile(metaFile, 'utf8')) as ImageInfo;

  // .rotate() aplica a orientação EXIF antes de medir
  const prepared = await sharp(buf, { failOn: 'none' }).rotate().toBuffer();
  const img = sharp(prepared);
  const meta = await img.metadata();
  const width = meta.width ?? 0;
  const height = meta.height ?? 0;
  const st = await img.stats();
  const alpha = Boolean(meta.hasAlpha) && !st.isOpaque;
  const widths = [...new Set([...widthsCfg.filter((w) => w < width), Math.min(width, Math.max(...widthsCfg))])].sort((a, b) => a - b);
  const info: ImageInfo = { src: rel, width, height, color: hex(st.dominant.r, st.dominant.g, st.dominant.b), alpha, avif: [], webp: [] };
  await mkdir(dirname(join(CACHE_DIR, base)), { recursive: true });
  await Promise.all(
    widths.flatMap((w) =>
      (['avif', 'webp'] as const).map(async (fmt) => {
        const file = `${base}-${w}.${hash}.${fmt}`;
        let pipe = sharp(prepared).resize({ width: w, withoutEnlargement: true });
        pipe = fmt === 'avif' ? pipe.avif(QUALITY.avif) : pipe.webp({ ...QUALITY.webp, alphaQuality: 90 });
        await pipe.toFile(join(CACHE_DIR, file));
        info[fmt].push({ w, file });
      }),
    ),
  );
  info.avif.sort((a, b) => a.w - b.w);
  info.webp.sort((a, b) => a.w - b.w);
  await writeFile(metaFile, JSON.stringify(info));
  return info;
};

export const buildImages = async (distDir: string, log = console.log): Promise<void> => {
  const files = await walk(SRC_DIR);
  const t0 = Date.now();
  const queue = [...files];
  await Promise.all(
    Array.from({ length: 6 }, async () => {
      while (queue.length) {
        const info = await processOne(queue.shift()!);
        manifest.set(info.src, info);
      }
    }),
  );
  let bytes = 0;
  let orig = 0;
  for (const info of manifest.values()) {
    orig += (await stat(join(SRC_DIR, info.src))).size;
    for (const v of [...info.avif, ...info.webp]) {
      const to = join(distDir, 'img', v.file);
      await mkdir(dirname(to), { recursive: true });
      await copyFile(join(CACHE_DIR, v.file), to);
      bytes += (await stat(to)).size;
    }
  }
  log(`  ${manifest.size} imagens (${(orig / 1048576).toFixed(1)} MB originais) → ${(bytes / 1048576).toFixed(1)} MB em AVIF+WebP, todas as larguras (${Date.now() - t0} ms)`);
};

export const has = (src: string): boolean => manifest.has(src);
export const image = (src: string): ImageInfo => {
  const info = manifest.get(src);
  if (!info) throw new Error(`Imagem não encontrada: ${src}`);
  return info;
};
export const url = (file: string): string => '/img/' + file;
const srcset = (vs: Variant[]): string => vs.map((v) => `${url(v.file)} ${v.w}w`).join(', ');

export interface PictureOptions {
  alt: string;
  sizes?: string;
  class?: string;
  imgClass?: string;
  priority?: boolean;
  fallbackWidth?: number;
  style?: string;
  vt?: string;
}

export const picture = (src: string, o: PictureOptions): Safe => {
  const info = image(src);
  const fb = info.webp.find((v) => v.w >= (o.fallbackWidth ?? 800)) ?? info.webp[info.webp.length - 1]!;
  const sizes = o.sizes ?? '100vw';
  const style = [info.alpha ? '' : `background-color:${info.color}`, o.vt ? `view-transition-name:${o.vt}` : '', o.style ?? ''].filter(Boolean).join(';');
  return html`<picture${attrs({ class: o.class })}><source type="image/avif" srcset="${srcset(info.avif)}" sizes="${sizes}"><source type="image/webp" srcset="${srcset(info.webp)}" sizes="${sizes}"><img${attrs({
    src: url(fb.file),
    alt: o.alt,
    width: info.width,
    height: info.height,
    loading: o.priority ? 'eager' : 'lazy',
    decoding: o.priority ? 'sync' : 'async',
    fetchpriority: o.priority ? 'high' : undefined,
    class: o.imgClass,
    style: style || undefined,
  })}></picture>`;
};

export const preloadImage = (src: string, sizes: string): Safe => {
  const info = image(src);
  return html`<link rel="preload" as="image" type="image/avif" imagesrcset="${srcset(info.avif)}" imagesizes="${sizes}" fetchpriority="high">`;
};

/** URL de uma variante (para schema, OG, CSS). */
export const variantUrl = (src: string, minWidth = 1200, fmt: 'webp' | 'avif' = 'webp'): string => {
  const list = image(src)[fmt];
  return url((list.find((v) => v.w >= minWidth) ?? list[list.length - 1]!).file);
};

/** JPEG 1200×630 para Open Graph: foto + faixa preta com a marca e o filete vermelho. */
export const ogImage = async (distDir: string, name: string, src: string, opts: { fit?: 'cover' | 'contain'; logo: Buffer }): Promise<string> => {
  const out = join(distDir, 'og', `${name}.jpg`);
  await mkdir(dirname(out), { recursive: true });
  if (await exists(out)) return `/og/${name}.jpg`;
  const W = 1200;
  const H = 630;
  const fit = opts.fit ?? 'cover';
  const input = await readFile(join(SRC_DIR, src));
  const photo =
    fit === 'cover'
      ? await sharp(input).rotate().resize({ width: W, height: H - 120, fit: 'cover', position: 'attention' }).toBuffer()
      : await sharp(input).rotate().resize({ width: 640, height: 470, fit: 'contain', background: '#ffffff' }).flatten({ background: '#ffffff' }).toBuffer();
  const band = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect x="0" y="${H - 120}" width="${W}" height="120" fill="#000"/><rect x="0" y="${H - 126}" width="${W}" height="6" fill="#E02B20"/></svg>`,
  );
  const logo = await sharp(opts.logo).resize({ height: 72 }).png().toBuffer();
  const layers: OverlayOptions[] = [fit === 'cover' ? { input: photo, left: 0, top: 0 } : { input: photo, left: (W - 640) / 2, top: 20 }, { input: band, left: 0, top: 0 }, { input: logo, left: 56, top: H - 96 }];
  await sharp({ create: { width: W, height: H, channels: 3, background: '#ffffff' } })
    .composite(layers)
    .jpeg({ quality: 80, mozjpeg: true })
    .toFile(out);
  return `/og/${name}.jpg`;
};
