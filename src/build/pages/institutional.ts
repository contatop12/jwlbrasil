import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { categories, company, counterfeitTips, FOUNDED, fullAddress, supportFaq, waLink, YEARS } from '../../data/site.ts';
import { attrs, html, slugify, type Safe } from '../../shared/html.ts';
import { byCategory, categoryUrl, highlights, productBySlug, products, productUrl, stores, ufsWithStores } from '../catalog.ts';
import { ctaStores, faqBlock, reviewsBlock, supportBand } from '../components.ts';
import { picture } from '../images.ts';
import { breadcrumbs, icon, type Page } from '../layout.ts';
import { faqSchema, webPage } from '../schema.ts';

const crumbsFor = (name: string, path: string) => [{ name: 'Início', path: '/' }, { name, path }];

const contactForm = (kind: 'contato' | 'assistencia', title: string): Safe => html`<form class="form" data-form="${kind}" action="/api/contato" method="post" novalidate>
  <h2 class="h3">${title}</h2>
  <input type="hidden" name="tipo" value="${kind}">
  <div class="form__hp" aria-hidden="true"><label>Não preencha<input name="empresa_site" tabindex="-1" autocomplete="off"></label></div>
  <div class="form__grid">
    <p class="field"><label for="${kind}-nome">Nome <span aria-hidden="true">*</span></label><input id="${kind}-nome" name="nome" required autocomplete="name" maxlength="120"></p>
    <p class="field"><label for="${kind}-tel">WhatsApp ou telefone <span aria-hidden="true">*</span></label><input id="${kind}-tel" name="telefone" type="tel" required autocomplete="tel" inputmode="tel" maxlength="30" placeholder="(11) 99999-9999"></p>
    <p class="field"><label for="${kind}-email">E-mail</label><input id="${kind}-email" name="email" type="email" autocomplete="email" maxlength="160"></p>
    <p class="field"><label for="${kind}-prod">${kind === 'assistencia' ? 'Modelo do produto' : 'Produto de interesse (opcional)'}</label><input id="${kind}-prod" name="produto" list="modelos" maxlength="80" data-prefill-product></p>
    <p class="field field--full"><label for="${kind}-msg">${kind === 'assistencia' ? 'O que está acontecendo com o equipamento?' : 'Mensagem'} <span aria-hidden="true">*</span></label><textarea id="${kind}-msg" name="mensagem" required rows="5" maxlength="2000"></textarea></p>
  </div>
  <datalist id="modelos">${products.map((p) => html`<option value="${p.name}">`)}</datalist>
  <p class="form__lgpd">Usamos seus dados só para responder a este contato, conforme a <a href="/politica-de-privacidade/">Política de privacidade</a>.</p>
  <button class="btn btn--red btn--lg" type="submit" data-form-submit>Enviar mensagem</button>
  <div class="form__status" data-form-status role="status" aria-live="polite"></div>
</form>`;

export const aboutPage = (o: { og: string; photo: string; videoPoster: string }): Page => {
  const title = `Sobre a JWL Brasil — áudio profissional desde ${FOUNDED}`;
  const description = `Conheça a JWL Brasil: fabricante e importadora de microfones, mesas de som e acessórios de áudio profissional fundada em ${FOUNDED} em São Paulo. Missão, visão e valores.`;
  const crumbs = crumbsFor('Sobre a JWL', '/sobre-nos/');
  const values = [
    ['Excelência', 'Compromisso com a qualidade dos produtos e do atendimento.'],
    ['Inovação', 'Busca constante por tecnologias de áudio mais avançadas.'],
    ['Integridade', 'Conduta ética, transparência e respeito em todas as ações.'],
    ['Paixão pelo som', 'Dedicação de quem vive o áudio todos os dias.'],
    ['Foco no cliente', 'O cliente no centro de cada decisão.'],
  ];
  return {
    meta: { path: '/sobre-nos/', title, description, og: o.og, crumbs, schema: [webPage('AboutPage', '/sobre-nos/', title, description)], modules: ['video', 'reveal'] },
    body: html`<section class="phead wrap">
  ${breadcrumbs(crumbs)}
  <h1 class="h1">A JWL Brasil</h1>
  <p class="phead__lead">Desde ${FOUNDED}, a JWL fabrica, importa e exporta equipamentos de áudio profissional. São ${YEARS} anos levando microfones, mesas de som e acessórios a igrejas, palcos, escolas e estúdios de todo o Brasil.</p>
</section>
<section class="about wrap">
  <div class="about__txt prose">
    <p>Fundada em São Paulo, a JWL Brasil conquistou espaço no mercado nacional e internacional de áudio. O diferencial vai além da importação: a empresa também fabrica, com um centro de referência que segue padrões rigorosos de controle de qualidade.</p>
    <h2 class="h3">Nossa filosofia é simples</h2>
    <p>Tecnologia e qualidade em primeiro lugar, com pensamento inovador e preço competitivo, sem abrir mão do serviço ao cliente. O portfólio combina novas tecnologias com o conhecimento acumulado ao longo de três décadas.</p>
    <p>A rede de representantes atua em diferentes regiões do país para atender lojistas de perto. Hoje são ${stores.length} revendas em ${ufsWithStores().length} estados, que levam a JWL a igrejas, shows, escolas e eventos.</p>
  </div>
  <figure class="about__img">${picture(o.photo, { alt: 'Microfones JWL Brasil', sizes: '(min-width: 900px) 40vw, 92vw', fallbackWidth: 800 })}</figure>
</section>
<section class="timeline wrap" aria-labelledby="trajetoria">
  <h2 id="trajetoria" class="h2">Trajetória</h2>
  <ol class="timeline__list" data-reveal-group>
    <li data-reveal><b>${FOUNDED}</b><p>A JWL Brasil é fundada em São Paulo como fabricante e importadora de áudio profissional.</p></li>
    <li data-reveal><b>Fábrica e qualidade</b><p>Centro próprio de controle de qualidade: todo produto é testado antes de sair.</p></li>
    <li data-reveal><b>Rede nacional</b><p>Representantes em várias regiões e ${stores.length} lojas revendedoras pelo país.</p></li>
    <li data-reveal><b>${FOUNDED + 30}</b><p>30 anos de JWL, com linhas UHF multifrequenciais, mesas HMX e interfaces USB-C.</p></li>
  </ol>
</section>
<section class="mvv wrap" aria-labelledby="mvv">
  <h2 id="mvv" class="sr">Missão, visão e valores</h2>
  <div class="mvv__grid">
    <article><h3 class="h3">Missão</h3><p>Fornecer soluções em áudio profissional inovadoras, confiáveis e acessíveis, com produtos de alta qualidade e atendimento excepcional, para melhorar experiências sonoras em diversas áreas.</p></article>
    <article><h3 class="h3">Visão</h3><p>Ser reconhecida como líder do mercado nacional em tecnologia de áudio profissional, referência em inovação, qualidade e serviço.</p></article>
    <article class="mvv__values"><h3 class="h3">Valores</h3><dl>${values.map(([k, v]) => html`<div><dt>${k}</dt><dd>${v}</dd></div>`)}</dl></article>
  </div>
</section>
<section class="story story--light">
  <div class="wrap story__in">
    <div class="story__video"><button type="button" class="yt" data-yt="${company.videoId}" aria-label="Assistir ao vídeo institucional da JWL Brasil">${picture(o.videoPoster, { alt: '', sizes: '(min-width: 900px) 50vw, 90vw', fallbackWidth: 800 })}<span class="yt__play">${icon('play')}</span></button></div>
    <div class="story__txt"><h2 class="h2">Conheça a JWL em vídeo</h2><p>Um passeio pela empresa, pelos produtos e pelas pessoas por trás da marca.</p></div>
  </div>
</section>
${reviewsBlock()}
${ctaStores()}`,
  };
};

export const supportPage = (o: { og: string }): Page => {
  const title = 'Assistência técnica JWL — garantia, conserto e ajuste de frequência';
  const description = `Assistência técnica oficial JWL em São Paulo: garantia de ${company.warrantyMonths} meses, conserto, troca de peças e ajuste de frequência de microfones sem fio. Atendimento por WhatsApp ${company.whatsapp.display}.`;
  const crumbs = crumbsFor('Assistência técnica', '/assistencia-tecnica/');
  const steps = [
    ['Chame a assistência', `Pelo WhatsApp ${company.whatsapp.display} ou pelo formulário, conte o modelo e o problema.`],
    ['Envie a nota fiscal', 'Uma foto da nota comprova a garantia e agiliza o atendimento.'],
    ['Diagnóstico', 'A equipe técnica orienta a distância ou combina a entrega do produto na sede.'],
    ['Conserto ou ajuste', 'Na garantia, sem custo; fora dela, com orçamento aprovado por você antes.'],
  ];
  return {
    meta: {
      path: '/assistencia-tecnica/',
      title,
      description,
      og: o.og,
      crumbs,
      schema: [
        webPage('WebPage', '/assistencia-tecnica/', title, description),
        { '@type': 'Service', name: 'Assistência técnica JWL', serviceType: 'Assistência técnica de equipamentos de áudio', provider: { '@id': 'https://jwlbrasil.com.br/#organizacao' }, areaServed: 'BR', availableChannel: { '@type': 'ServiceChannel', servicePhone: '+' + company.whatsapp.number, serviceUrl: 'https://jwlbrasil.com.br/assistencia-tecnica/' } },
        faqSchema(supportFaq),
      ],
      modules: ['form', 'reveal'],
    },
    body: html`<section class="phead wrap">
  ${breadcrumbs(crumbs)}
  <h1 class="h1">Assistência técnica JWL</h1>
  <p class="phead__lead">Todo produto JWL tem garantia de ${company.warrantyMonths} meses a partir da compra e assistência técnica permanente, feita pela própria fábrica. Também ajustamos a frequência de microfones sem fio.</p>
  <div class="phead__btns">
    <a class="btn btn--red btn--lg" href="${waLink('Olá! Preciso de suporte técnico para um produto JWL.')}" rel="noopener" target="_blank">${icon('whatsapp')}WhatsApp ${company.whatsapp.display}</a>
    <a class="btn btn--ghost btn--lg" href="mailto:${company.emails.assistencia}">${icon('mail')}${company.emails.assistencia}</a>
  </div>
</section>
<section class="steps wrap" aria-labelledby="como">
  <h2 id="como" class="h2">Como funciona o atendimento</h2>
  <ol class="steps__list" data-reveal-group>${steps.map(([t, d]) => html`<li data-reveal><h3>${t}</h3><p>${d}</p></li>`)}</ol>
</section>
<section class="visit wrap">
  <div class="visit__txt prose">
    <h2 class="h2">Atendimento na sede, em São Paulo</h2>
    <p>A sede da JWL é onde os produtos são testados e ajustados. Quem prefere atendimento presencial pode levar o equipamento, com hora combinada pelo WhatsApp.</p>
    <address class="visit__addr">${icon('pin')}<span>${fullAddress}</span></address>
    <p><a class="btn btn--ghost btn--sm" href="${company.mapsUrl}" rel="noopener" target="_blank">Abrir no mapa</a></p>
  </div>
  ${contactForm('assistencia', 'Abrir um chamado')}
</section>
${faqBlock(supportFaq, 'Dúvidas sobre garantia e assistência')}
${reviewsBlock()}`,
  };
};

export const contactPage = (o: { og: string }): Page => {
  const title = 'Contato JWL Brasil — telefone, e-mail e endereço';
  const description = `Fale com a JWL Brasil: telefone ${company.phone.display}, e-mail ${company.emails.vendas} e endereço no Cambuci, São Paulo. Envie sua mensagem pelo formulário.`;
  const crumbs = crumbsFor('Contato', '/contato/');
  return {
    meta: { path: '/contato/', title, description, og: o.og, crumbs, schema: [webPage('ContactPage', '/contato/', title, description)], modules: ['form'] },
    body: html`<section class="phead wrap">
  ${breadcrumbs(crumbs)}
  <h1 class="h1">Fale com a JWL Brasil</h1>
  <p class="phead__lead">Dúvidas sobre produtos, revenda ou parcerias: escolha o canal mais prático para você.</p>
</section>
<section class="contact wrap">
  <ul class="contact__ways">
    <li><span>${icon('phone')}</span><div><h2 class="h3">Telefone</h2><p><a href="tel:${company.phone.e164}">${company.phone.display}</a></p></div></li>
    <li><span>${icon('mail')}</span><div><h2 class="h3">Vendas e revendas</h2><p><a href="mailto:${company.emails.vendas}">${company.emails.vendas}</a></p></div></li>
    <li><span>${icon('wrench')}</span><div><h2 class="h3">Suporte técnico</h2><p><a href="${waLink('Olá! Preciso de suporte técnico para um produto JWL.')}" rel="noopener" target="_blank">WhatsApp ${company.whatsapp.display}</a><br><a href="mailto:${company.emails.assistencia}">${company.emails.assistencia}</a></p></div></li>
    <li><span>${icon('pin')}</span><div><h2 class="h3">Endereço</h2><address><a href="${company.mapsUrl}" rel="noopener" target="_blank">${fullAddress}</a></address></div></li>
  </ul>
  ${contactForm('contato', 'Envie uma mensagem')}
</section>
${ctaStores('Quer comprar? Veja a loja mais próxima')}`,
  };
};

export const catalogPage = (o: { og: string }): Page => {
  const title = 'Catálogo JWL — todos os produtos com especificações';
  const description = `Catálogo completo JWL com ${products.length} produtos: microfones sem fio e com fio, mesas de som, interfaces de áudio e acessórios, com as principais especificações. Pronto para imprimir ou salvar em PDF.`;
  const crumbs = crumbsFor('Catálogo', '/catalogo/');
  return {
    meta: { path: '/catalogo/', title, description, og: o.og, crumbs, bodyClass: 'is-catalog', schema: [webPage('CollectionPage', '/catalogo/', title, description)], modules: ['print'] },
    body: html`<section class="phead wrap">
  ${breadcrumbs(crumbs)}
  <h1 class="h1">Catálogo JWL ${new Date().getFullYear()}</h1>
  <p class="phead__lead">Todos os produtos da JWL em uma página, com as especificações principais. Use o botão para imprimir ou salvar em PDF e levar para a loja.</p>
  <p class="noprint"><button type="button" class="btn btn--red" data-print>${icon('printer')}Imprimir ou salvar PDF</button></p>
</section>
<div class="cat-print wrap">
${categories
  .filter((c) => byCategory(c.slug).length)
  .map((c) => html`<section class="cat-sec" aria-labelledby="c-${c.slug}">
  <h2 id="c-${c.slug}" class="cat-sec__h"><a href="${categoryUrl(c.slug)}">${c.name}</a></h2>
  <ul class="cat-items">${byCategory(c.slug).map((p) => html`<li class="cat-item">
    <div class="cat-item__img">${p.images[0] ? picture(p.images[0], { alt: p.name, sizes: '120px', fallbackWidth: 200 }) : ''}</div>
    <div><h3><a href="${productUrl(p)}">${p.name}</a></h3><p>${p.tagline}</p>${highlights(p).length ? html`<dl class="specline specline--sm">${highlights(p).map((h) => html`<div><dt>${h.k}</dt><dd>${h.v}</dd></div>`)}</dl>` : ''}</div>
  </li>`)}</ul>
</section>`)}
<p class="cat-foot">JWL Brasil — ${company.phone.display} — ${company.emails.vendas} — jwlbrasil.com.br. Especificações sujeitas a alteração sem aviso.</p>
</div>`,
  };
};

export const counterfeitPage = (o: { og: string; image: string }): Page => {
  const p = productBySlug.get('u-585');
  const title = 'Como identificar um microfone JWL U-585 original';
  const description = 'O microfone JWL U-585 está sendo falsificado. Veja 4 sinais para conferir se o seu é original: frequência, fundo do bastão, número de série e embalagem.';
  const crumbs = crumbsFor('U-585 original', '/u-585-original/');
  const faq = [
    { q: 'Qual a frequência do U-585 original?', a: 'O U-585 original opera na faixa UHF de 619 a 692 MHz. Unidades com frequência acima de 700 MHz não são originais.' },
    { q: 'Onde comprar um U-585 original?', a: 'Somente em lojas revendedoras credenciadas JWL. A lista completa, com busca por CEP, está na página Onde comprar.' },
    { q: 'Comprei um U-585 e acho que é falso. O que faço?', a: `Fale com a JWL pelo WhatsApp ${company.whatsapp.display} ou pelo e-mail ${company.emails.assistencia}, com fotos do produto, da embalagem e da nota fiscal.` },
  ];
  return {
    meta: { path: '/u-585-original/', title, description, og: o.og, crumbs, type: 'article', schema: [webPage('WebPage', '/u-585-original/', title, description), faqSchema(faq)], modules: [] },
    body: html`<section class="phead wrap">
  ${breadcrumbs(crumbs)}
  <h1 class="h1">Como identificar um U-585 original</h1>
  <p class="phead__lead">A JWL identificou cópias falsificadas do microfone <a href="${p ? productUrl(p) : '/produtos/'}">U-585 dinâmico unidirecional</a>. Compre apenas nas revendas credenciadas e confira os quatro pontos abaixo. As medidas judiciais já estão em andamento.</p>
</section>
<section class="fake wrap">
  <ol class="fake__list">${counterfeitTips.map((t) => html`<li><h2 class="h3">${t.t}</h2><p>${t.d}</p></li>`)}</ol>
  <figure class="fake__img">${picture(o.image, { alt: 'Comunicado oficial da JWL Brasil sobre microfones U-585 falsificados', sizes: '(min-width: 900px) 340px, 80vw', fallbackWidth: 560 })}<figcaption>Comunicado oficial da JWL Brasil e da Pei Liang.</figcaption></figure>
</section>
${faqBlock(faq)}
${ctaStores('Compre o U-585 em uma revenda credenciada')}`,
  };
};

interface Legal {
  title: string;
  blocks: { t: string; x: string }[];
}
const legal = JSON.parse(readFileSync(join(process.cwd(), 'src/data/legal.json'), 'utf8')) as Record<string, Legal>;

export const legalPage = (slug: 'politica-de-privacidade' | 'termos-de-uso', o: { og: string }): Page => {
  const d = legal[slug]!;
  const name = slug === 'termos-de-uso' ? 'Termos de uso' : 'Política de privacidade';
  const path = `/${slug}/`;
  const title = `${name} — JWL Brasil`;
  const description = slug === 'termos-de-uso' ? 'Termos e condições de uso do site da JWL Brasil: uso do conteúdo, marcas, informações de produtos, links externos e responsabilidades.' : 'Como a JWL Brasil coleta, usa e protege dados pessoais neste site, incluindo cookies e formulários, conforme a LGPD.';
  const crumbs = crumbsFor(name, path);
  const blocks = d.blocks.filter((b) => b.x !== 'Seguir' && b.x.length > 1);
  const isHead = (b: { t: string; x: string }): boolean => /^h[2-4]$/.test(b.t) || (b.t === 'p' && b.x.length < 70 && !/[.:;]$/.test(b.x));
  const extra =
    slug === 'politica-de-privacidade'
      ? html`<h2 id="cookies">Cookies e medição de audiência</h2><p>Este site usa o Google Analytics para medir visitas e melhorar o conteúdo. A medição começa quando você entra no site. Se você tocar em “Não quero” no aviso de cookies, a medição é interrompida, os cookies de medição são apagados e não voltamos a carregá-la nas próximas visitas. A escolha fica guardada por 12 meses; para mudá-la, limpe os dados do site no seu navegador.</p><h2>Formulários</h2><p>Os dados enviados pelos formulários de contato e assistência (nome, telefone, e-mail, produto e mensagem) são usados exclusivamente para responder à sua solicitação. Para exercer seus direitos previstos na LGPD, escreva para ${company.emails.vendas}.</p>`
      : html``;
  return {
    meta: { path, title, description, og: o.og, crumbs, schema: [webPage('WebPage', path, title, description)], modules: [] },
    body: html`<section class="phead wrap">${breadcrumbs(crumbs)}<h1 class="h1">${name}</h1></section>
<article class="legal wrap prose">${blocks.map((b) => (isHead(b) ? html`<h2>${b.x}</h2>` : b.t === 'li' ? html`<ul><li>${b.x}</li></ul>` : html`<p>${b.x}</p>`))}${extra}</article>`,
  };
};

export const notFoundPage = (o: { og: string }): Page => ({
  meta: { path: '/404', title: 'Página não encontrada — JWL Brasil', description: 'A página que você procura não existe ou mudou de endereço.', og: o.og, noindex: true, modules: [] },
  body: html`<section class="nf wrap">
  <p class="nf__code" aria-hidden="true">404</p>
  <h1 class="h1">Sem sinal nesta frequência</h1>
  <p class="phead__lead">A página que você procura não existe ou mudou de endereço. Estes caminhos costumam ajudar:</p>
  <ul class="tags">
    <li><a href="/produtos/">Todos os produtos</a></li>
    <li><a href="/lojas/">Onde comprar</a></li>
    <li><a href="/assistencia-tecnica/">Assistência técnica</a></li>
    <li><a href="/contato/">Contato</a></li>
  </ul>
</section>`,
});

export { slugify, attrs };
