/**
 * Gera o site estático em dist/: páginas, imagens AVIF/WebP, CSS/JS com hash, vídeos, OG e arquivos de SEO.
 *   node scripts/build.ts            build completo
 *   node scripts/build.ts --watch    rebuild ao salvar (com --serve sobe o servidor local)
 */
import * as esbuild from 'esbuild';
import sharp from 'sharp';
import { createHash } from 'node:crypto';
import { copyFile, mkdir, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { watch } from 'node:fs';
import { dirname, join } from 'node:path';
import { brotliCompressSync } from 'node:zlib';
import { spawn, spawnSync } from 'node:child_process';
import * as imgs from '../src/build/images.ts';
import * as catalog from '../src/build/catalog.ts';
import { layout } from '../src/build/layout.ts';
import * as seo from '../src/build/seo-files.ts';
import * as schema from '../src/build/schema.ts';
import { homePage } from '../src/build/pages/home.ts';
import * as prod from '../src/build/pages/products.ts';
import * as st from '../src/build/pages/stores.ts';
import * as inst from '../src/build/pages/institutional.ts';
import { categories } from '../src/data/site.ts';
import { brazilMapFile, setMapUrl } from '../src/build/components.ts';

const ROOT = process.cwd();
const DIST = join(ROOT, 'dist');
const args = new Set(process.argv.slice(2));

const hash = (buf: Buffer | string): string => createHash('sha1').update(buf).digest('hex').slice(0, 10);
const out = async (rel: string, data: string | Buffer): Promise<void> => {
  const p = join(DIST, rel);
  await mkdir(dirname(p), { recursive: true });
  await writeFile(p, data);
};

const icoFromPng = (png: Buffer, size: number): Buffer => {
  const h = Buffer.alloc(22);
  h.writeUInt16LE(0, 0);
  h.writeUInt16LE(1, 2);
  h.writeUInt16LE(1, 4);
  h.writeUInt8(size >= 256 ? 0 : size, 6);
  h.writeUInt8(size >= 256 ? 0 : size, 7);
  h.writeUInt16LE(1, 12);
  h.writeUInt16LE(32, 14);
  h.writeUInt32LE(png.length, 16);
  h.writeUInt32LE(22, 18);
  return Buffer.concat([h, png]);
};

const build = async (): Promise<void> => {
  const t0 = Date.now();
  await rm(DIST, { recursive: true, force: true });
  await mkdir(DIST, { recursive: true });

  console.log('▸ imagens');
  await imgs.buildImages(DIST);

  console.log('▸ fonte, CSS e JS');
  const fontBuf = await readFile(join(ROOT, 'assets-src/fonts/archivo-var-latin.woff2'));
  const fontPath = `/fonts/archivo.${hash(fontBuf)}.woff2`;
  await out(fontPath, fontBuf);

  const cssSrc = (await readFile(join(ROOT, 'src/styles/site.css'), 'utf8')).replaceAll('__FONT__', fontPath);
  const css = await esbuild.transform(cssSrc, { loader: 'css', minify: true, target: ['chrome111', 'safari16.4', 'firefox115'] });
  const cssPath = `/assets/site.${hash(css.code)}.css`;
  await out(cssPath, css.code);

  const js = await esbuild.build({
    entryPoints: [join(ROOT, 'src/client/main.ts')],
    bundle: true,
    splitting: true,
    format: 'esm',
    minify: true,
    target: ['es2022'],
    outdir: join(DIST, 'assets'),
    entryNames: '[name].[hash]',
    chunkNames: 'c/[name].[hash]',
    metafile: true,
    legalComments: 'none',
    define: { 'process.env.NODE_ENV': '"production"' },
  });
  const mainOut = Object.entries(js.metafile.outputs).find(([, o]) => o.entryPoint?.endsWith('main.ts'))![0];
  const jsPath = '/' + mainOut.replace(/\\/g, '/').replace(/^.*?dist\//, '');

  console.log('▸ vídeos, dados e ícones');
  const videoDir = join(ROOT, 'assets-src/video/web');
  const videos = new Map<string, { av1: string; h264: string; poster: string; date: string }>();
  const dates: Record<string, string> = { 'u-685': '2024-06-01' };
  for (const f of await readdir(videoDir).catch(() => [] as string[])) {
    const m = f.match(/^(.+)\.(av1|h264)\.mp4$/);
    if (!m) continue;
    const buf = await readFile(join(videoDir, f));
    const p = `/video/${m[1]}.${hash(buf)}.${m[2]}.mp4`;
    await out(p, buf);
    const cur = videos.get(m[1]!) ?? { av1: '', h264: '', poster: imgs.variantUrl(`videos/${m[1]}.jpg`, 1280), date: dates[m[1]!] ?? '2024-11-01' };
    cur[m[2] as 'av1' | 'h264'] = p;
    videos.set(m[1]!, cur);
  }
  const mapSvg = brazilMapFile();
  const mapPath = `/mapa/brasil.${hash(mapSvg)}.svg`;
  await out(mapPath, mapSvg);
  setMapUrl(mapPath);
  const storesData = catalog.storesJson();
  const storesPath = `/dados/lojas.${hash(storesData)}.json`;
  await out(storesPath, storesData);

  const fav = await readFile(join(ROOT, 'assets-src/images/marca/favicon-jwl.png'));
  const square = (s: number, pad = 0): Promise<Buffer> =>
    sharp(fav).resize(s - pad * 2, s - pad * 2, { fit: 'contain', background: '#00000000' }).extend({ top: pad, bottom: pad, left: pad, right: pad, background: '#00000000' }).png().toBuffer();
  await out('favicon.ico', icoFromPng(await square(32), 32));
  await out('icon-192.png', await square(192));
  await out('icon-512.png', await sharp(fav).resize(400, 400, { fit: 'contain', background: '#000' }).extend({ top: 56, bottom: 56, left: 56, right: 56, background: '#000' }).png().toBuffer());
  await out('apple-touch-icon.png', await sharp(fav).resize(150, 150, { fit: 'contain', background: '#000' }).extend({ top: 15, bottom: 15, left: 15, right: 15, background: '#000' }).flatten({ background: '#000' }).png().toBuffer());
  const logoPng = await sharp(await readFile(join(ROOT, 'assets-src/images/marca/logo-jwl-brasil.png'))).resize({ width: 600 }).png().toBuffer();
  await out('logo-jwl-brasil.png', logoPng);
  schema.setLogoUrl('/logo-jwl-brasil.png');

  console.log('▸ imagens Open Graph');
  const logoWhite = await readFile(join(ROOT, 'assets-src/images/marca/logo-jwl-branco.png'));
  const og = (name: string, src: string, fit: 'cover' | 'contain' = 'cover'): Promise<string> => imgs.ogImage(DIST, name, src, { fit, logo: logoWhite });
  const ogHome = await og('home', 'site/banner-home.webp');
  const ogProducts = await og('produtos', 'site/banner-produtos.webp');
  const ogStores = await og('lojas', 'site/cat-microfones.jpg', 'contain');
  const ogAbout = await og('sobre', 'site/banner-quem-somos.webp');
  const ogContact = await og('contato', 'site/banner-contato.webp');
  const ogCatalog = await og('catalogo', 'site/banner-catalogo.webp');
  const ogSupport = await og('assistencia', 'site/jwl-microfones.jpg');
  const ogFake = await og('u-585-original', 'site/destaque-u585.png', 'contain');
  const ogCat = new Map<string, string>();
  for (const c of categories) ogCat.set(c.slug, await og(`cat-${c.slug}`, c.cover, 'contain'));
  const ogProd = new Map<string, string>();
  for (const p of catalog.products) if (p.images[0]) ogProd.set(p.slug, await og(`p-${p.slug}`, p.images[0], 'contain'));

  console.log('▸ páginas');
  const assets = { css: cssPath, js: jsPath, font: fontPath };
  const hero = imgs.has('render/u-585-hero.png') ? 'render/u-585-hero.png' : 'site/destaque-u585.png';
  const poster = 'site/video-institucional.jpg';
  const pages = [
    homePage({ og: ogHome, heroImage: hero, videoPoster: poster }),
    prod.productsPage({ og: ogProducts }),
    ...categories.filter((c) => catalog.byCategory(c.slug).length).map((c) => prod.categoryPage(c, { og: ogCat.get(c.slug)! })),
    ...catalog.products.map((p) => prod.productPage(p, { og: ogProd.get(p.slug) ?? ogProducts, video: p.video ? videos.get(p.video) : undefined })),
    st.storesPage({ og: ogStores, dataUrl: storesPath }),
    ...catalog.ufsWithStores().map((u) => st.statePage(u.uf, { og: ogStores })),
    ...catalog.stores.map((s) => st.storePage(s, { og: ogStores })),
    inst.aboutPage({ og: ogAbout, photo: 'site/jwl-microfones.jpg', videoPoster: poster }),
    inst.supportPage({ og: ogSupport }),
    inst.contactPage({ og: ogContact }),
    inst.catalogPage({ og: ogCatalog }),
    inst.counterfeitPage({ og: ogFake, image: 'site/aviso-u585.jpg' }),
    inst.legalPage('politica-de-privacidade', { og: ogHome }),
    inst.legalPage('termos-de-uso', { og: ogHome }),
    inst.notFoundPage({ og: ogHome }),
  ];
  const seen = new Set<string>();
  for (const page of pages) {
    const p = page.meta.path;
    if (seen.has(p)) throw new Error('Caminho duplicado: ' + p);
    seen.add(p);
    const file = p === '/404' ? '404.html' : join(p, 'index.html');
    await out(file, layout(page, assets));
  }

  console.log('▸ SEO: sitemap, robots, llms');
  const lastmod = new Date().toISOString().slice(0, 10);
  const entries = pages
    .filter((pg) => !pg.meta.noindex)
    .map((pg) => {
      const path = pg.meta.path;
      const product = catalog.products.find((x) => catalog.productUrl(x) === path);
      const priority = path === '/' ? 1 : /^\/(produtos|lojas)\/$/.test(path) ? 0.9 : product || path.startsWith('/categoria-produto/') ? 0.8 : path.startsWith('/lojas/estado/') ? 0.6 : path.startsWith('/lojas/') ? 0.4 : 0.5;
      return { path, priority, changefreq: priority >= 0.8 ? ('weekly' as const) : ('monthly' as const), images: product ? seo.productImagesForSitemap(product) : undefined };
    });
  await out('sitemap.xml', seo.sitemap(entries, lastmod));
  await out('robots.txt', seo.robots());
  await out('llms.txt', seo.llms());
  await out('llms-full.txt', seo.llmsFull());
  await out('_headers', seo.headers());
  await out('_redirects', seo.redirects());
  await out('manifest.webmanifest', seo.manifest());

  // relatório
  const report = async (rel: string): Promise<string> => {
    const b = await readFile(join(DIST, rel));
    return `${rel.padEnd(40)} ${(b.length / 1024).toFixed(1).padStart(7)} kB  (br ${(brotliCompressSync(b).length / 1024).toFixed(1)} kB)`;
  };
  for (const r of ['index.html', cssPath.slice(1), jsPath.slice(1), 'produtos/index.html', 'lojas/index.html', storesPath.slice(1)]) console.log('  ' + (await report(r)));
  let total = 0;
  const walk = async (d: string): Promise<void> => {
    for (const e of await readdir(d, { withFileTypes: true })) {
      const p = join(d, e.name);
      if (e.isDirectory()) await walk(p);
      else total += (await stat(p)).size;
    }
  };
  await walk(DIST);
  console.log(`✓ ${pages.length} páginas, dist ${(total / 1048576).toFixed(1)} MB, ${((Date.now() - t0) / 1000).toFixed(1)} s`);
};

if (process.env.JWL_CHILD || !args.has('--watch')) {
  await build();
} else {
  // modo watch: cada rebuild roda em um processo novo (módulos e dados sempre frescos)
  const rebuild = (): void => {
    spawnSync(process.execPath, [join(ROOT, 'scripts/build.ts')], { stdio: 'inherit', env: { ...process.env, JWL_CHILD: '1' } });
  };
  rebuild();
  if (args.has('--serve')) spawn(process.execPath, [join(ROOT, 'scripts/serve.ts')], { stdio: 'inherit' });
  let timer: NodeJS.Timeout | undefined;
  for (const dir of ['src', 'assets-src']) {
    watch(join(ROOT, dir), { recursive: true }, () => {
      clearTimeout(timer);
      timer = setTimeout(rebuild, 250);
    });
  }
  console.log('… observando src/ e assets-src/');
}
