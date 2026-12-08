import { categories, company, homeFaq, YEARS } from '../../data/site.ts';
import { html } from '../../shared/html.ts';
import { byCategory, categoryUrl, highlights, productBySlug, productUrl, stores, ufsWithStores } from '../catalog.ts';
import { brazilMap, ctaStores, faqBlock, reviewsBlock, supportBand } from '../components.ts';
import { picture, preloadImage } from '../images.ts';
import { icon, type Page } from '../layout.ts';
import { faqSchema, webPage } from '../schema.ts';

/** Fundo do topo: palco gerado por IA, exibido com baixa opacidade. */
const HERO_BG = 'fundo/hero-palco.jpg';

export const homePage = (o: { og: string; heroImage: string; videoPoster: string }): Page => {
  // foto do produto: usada se o navegador não tiver WebGL2 (ou sem JavaScript)
  const heroPhoto = picture(o.heroImage, { alt: 'Microfone sem fio JWL U-585 com dois bastões e receptor', sizes: '(min-width: 900px) 46vw, 90vw', fallbackWidth: 840 });
  const featured = ['u-585', 'mx-402i', 'globo-tk-20'].map((s) => productBySlug.get(s)!).filter(Boolean);
  const ufs = ufsWithStores();
  const lines = categories.filter((c) => byCategory(c.slug).length);
  const title = 'JWL Brasil — Microfones sem fio, mesas de som e áudio profissional';
  const description = `Fabricante brasileira de áudio profissional desde 1995: microfones UHF, microfones com fio, mesas de som e interfaces. ${stores.length} lojas revendedoras e assistência técnica própria.`;
  return {
    meta: {
      path: '/',
      title,
      description,
      og: o.og,
      bodyClass: 'is-home',
      head: preloadImage(HERO_BG, '100vw'),
      schema: [webPage('WebPage', '/', title, description), faqSchema(homeFaq)],
      modules: ['wave', 'mic3d', 'video', 'reveal'],
    },
    body: html`
<section class="hero" aria-labelledby="hero-title">
  ${picture(HERO_BG, { alt: '', sizes: '100vw', priority: true, class: 'hero__bg', fallbackWidth: 1024 })}
  <div class="hero__in wrap">
    <div class="hero__copy">
      <h1 id="hero-title" class="hero__h1"><span class="hero__slogan">Fale bem.<br>Fale JWL.</span><span class="hero__sub">Microfones, mesas de som e áudio profissional desde 1995</span></h1>
      <p class="hero__lead">Microfones com e sem fio, mesas de som e interfaces de uma fabricante brasileira com ${YEARS} anos de estrada, ${stores.length} revendas pelo país e assistência técnica própria em São Paulo.</p>
      <div class="hero__btns">
        <a class="btn btn--red btn--lg" href="/produtos/">Ver produtos</a>
        <a class="btn btn--ghost-light btn--lg" href="/lojas/">${icon('pin')}Onde comprar</a>
      </div>
    </div>
    <div class="hero__media hero__3d" data-mic3d>
      <canvas role="img" aria-label="Microfone sem fio JWL em 3D. Arraste para girar."></canvas>
      <p class="hero__hint" aria-hidden="true">${icon('rotate')}Arraste para girar</p>
      <template>${heroPhoto}</template>
      <noscript>${heroPhoto}</noscript>
    </div>
  </div>
  <div class="hero__signal" data-wave-wrap>
    <canvas class="hero__wave" data-wave aria-hidden="true"></canvas>
    <div class="hero__voice wrap">
      <button type="button" class="voice-btn" data-voice aria-pressed="false">${icon('mic')}<span data-voice-label>Teste com a sua voz</span></button>
      <p class="hero__note" data-voice-note>Fale perto do microfone do seu aparelho e veja a onda reagir. Nada é gravado nem enviado.</p>
    </div>
  </div>
</section>

<section class="lines" aria-labelledby="linhas">
  <div class="wrap">
    <header class="shead"><h2 id="linhas" class="h2">Escolha pelo tipo de equipamento</h2><p>Do microfone de mão à mesa de 16 canais: tudo o que a JWL fabrica, separado por linha.</p></header>
  </div>
  <ol class="strips wrap" data-reveal-group>
    ${lines.map((c) => {
      const n = byCategory(c.slug).length;
      return html`<li class="strip" data-reveal>
      <a href="${categoryUrl(c.slug)}">
        <div class="strip__img">${picture(c.cover, { alt: '', sizes: '(min-width: 1100px) 190px, 40vw', fallbackWidth: 360 })}</div>
        <div class="strip__meter" aria-hidden="true"><i style="--lvl:${Math.min(1, 0.25 + n / 16).toFixed(2)}"></i></div>
        <h3 class="strip__name">${c.name}</h3>
        <p class="strip__count">${n} ${n === 1 ? 'modelo' : 'modelos'}</p>
        <p class="strip__desc">${c.short}</p>
      </a>
    </li>`;
    })}
  </ol>
</section>

<section class="featured" aria-labelledby="destaques">
  <div class="wrap">
    <header class="shead"><h2 id="destaques" class="h2">Os mais procurados nas revendas</h2></header>
    ${featured.map((p, i) => html`<article class="feat${i % 2 ? ' feat--rev' : ''}" data-reveal>
      <a class="feat__img" href="${productUrl(p)}" tabindex="-1" aria-hidden="true">${picture(p.images[0]!, { alt: '', sizes: '(min-width: 900px) 40vw, 90vw', fallbackWidth: 840 })}</a>
      <div class="feat__txt">
        <h3 class="feat__name"><a href="${productUrl(p)}">${p.name}</a></h3>
        <p class="feat__tag">${p.tagline}</p>
        <dl class="specline">${highlights(p).map((h) => html`<div><dt>${h.k}</dt><dd>${h.v}</dd></div>`)}</dl>
        <a class="btn btn--dark" href="${productUrl(p)}">Ver ficha técnica do ${p.name}</a>
      </div>
    </article>`)}
  </div>
</section>

<section class="where" aria-labelledby="onde">
  <div class="wrap where__in">
    <div class="where__txt">
      <h2 id="onde" class="h2">${stores.length} lojas vendem JWL pelo Brasil</h2>
      <p>Cada ponto no mapa é uma revenda credenciada. Comprar com elas garante produto original, nota fiscal e a garantia de ${company.warrantyMonths} meses.</p>
      <ul class="where__ufs">${ufs.slice(0, 6).map((u) => html`<li><a href="/lojas/estado/${u.uf.toLowerCase()}/"><b>${u.count}</b> ${u.name}</a></li>`)}</ul>
      <form class="cepform" action="/lojas/" method="get" role="search">
        <label for="home-cep" class="sr">CEP ou cidade</label>
        <input id="home-cep" name="q" type="search" placeholder="Seu CEP ou cidade" autocomplete="postal-code">
        <button class="btn btn--red" type="submit">${icon('search')}Buscar</button>
      </form>
    </div>
    <div class="where__map" data-reveal>${brazilMap({ interactive: true })}</div>
  </div>
</section>

<section class="story" aria-labelledby="historia">
  <div class="wrap story__in">
    <div class="story__video">
      <button type="button" class="yt" data-yt="${company.videoId}" aria-label="Assistir ao vídeo institucional da JWL Brasil">
        ${picture(o.videoPoster, { alt: '', sizes: '(min-width: 900px) 50vw, 90vw', fallbackWidth: 800 })}
        <span class="yt__play">${icon('play')}</span>
      </button>
    </div>
    <div class="story__txt">
      <h2 id="historia" class="h2">${YEARS} anos fazendo som no Brasil</h2>
      <p>A JWL nasceu em 1995, em São Paulo, e cresceu fabricando, importando e exportando equipamentos de áudio. Hoje desenvolve microfones, mixers e acessórios com centro próprio de controle de qualidade.</p>
      <p>Igrejas, escolas, bandas, eventos e estúdios usam JWL no Brasil inteiro, e cada produto passa por teste antes de chegar à loja.</p>
      <a class="btn btn--dark" href="/sobre-nos/">Conheça a história da JWL</a>
    </div>
  </div>
</section>

${supportBand()}
${reviewsBlock()}
${faqBlock(homeFaq, 'Dúvidas sobre a JWL')}
${ctaStores()}
`,
  };
};
