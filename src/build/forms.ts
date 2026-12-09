/**
 * Formulários do site, montados a partir dos fluxos de src/shared/contato.ts (rótulos, obrigatórios, opções e
 * limites vêm de lá, para o HTML, o navegador e o Worker não divergirem). O envio fica com src/client/form.ts.
 */
import { company, waLink } from '../data/site.ts';
import { attrs, html, type Safe } from '../shared/html.ts';
import { FLUXOS, LINHAS, UFS, type Motivo } from '../shared/contato.ts';
import { products } from './catalog.ts';
import { icon } from './icons.ts';

/**
 * Página Contato e indicação de loja (Onde comprar).
 *  false → cada opção mostra só os botões de WhatsApp e e-mail, com mensagem pronta para o assunto (modo atual).
 *  true  → voltam os formulários completos de cada fluxo, já configurados e testados: validação no navegador e no
 *          Worker, envio ao webhook (n8n → planilha de leads) e eventos de envio confirmado.
 * Para reativar: troque para true e publique (npm run deploy). A página Assistência técnica mantém o formulário dela.
 */
export const FORMULARIOS_CONTATO = false;

/** Prefixo dos ids de cada formulário (o mesmo campo aparece em fluxos diferentes na mesma página). */
const P: Record<Motivo, string> = { novo_revendedor: 'rev', revendedor_atual: 'ra', indicacao_loja: 'ind', duvida_produto: 'duv', parceria: 'par', assistencia: 'ast' };

interface CampoOpts {
  label?: string;
  type?: string;
  auto?: string;
  mode?: string;
  placeholder?: string;
  hint?: string;
  full?: boolean;
  rows?: number;
  list?: string;
  /** mostra "(opcional)" ao lado do rótulo */
  opcional?: boolean;
  /** campo condicional: `outro:Valor1|Valor2` (fica oculto e desativado até o outro campo ter um desses valores) */
  when?: string;
  prefill?: boolean;
}

const campo = (m: Motivo, name: string, o: CampoOpts = {}): Safe => {
  const c = FLUXOS[m].campos.find((x) => x.name === name);
  if (!c) throw new Error(`campo ${name} não existe no fluxo ${m}`);
  const id = `${P[m]}-${name}`;
  const describedby = [o.hint ? `${id}-hint` : '', `${id}-err`].filter(Boolean).join(' ');
  const common = { id, name, required: !!c.required, 'aria-describedby': describedby, autocomplete: o.auto, disabled: !!o.when };
  let control: Safe;
  if (c.kind === 'textarea') {
    control = html`<textarea${attrs({ ...common, rows: o.rows ?? 4, maxlength: c.max })}></textarea>`;
  } else if (c.kind === 'enum' || c.kind === 'uf') {
    const opts = c.kind === 'uf' ? UFS : c.options!;
    control = html`<select${attrs(common)}><option value="">${c.kind === 'uf' ? 'UF' : 'Selecione'}</option>${opts.map((v) => html`<option>${v}</option>`)}</select>`;
  } else {
    const type = o.type ?? (c.kind === 'tel' ? 'tel' : c.kind === 'email' ? 'email' : 'text');
    control = html`<input${attrs({ ...common, type, maxlength: c.max, inputmode: o.mode ?? (c.kind === 'tel' ? 'tel' : undefined), placeholder: o.placeholder, list: o.list, 'data-prefill-product': o.prefill })}>`;
  }
  return html`<div${attrs({ class: `field${o.full ? ' field--full' : ''}`, 'data-when': o.when, hidden: !!o.when })}>
  <label for="${id}">${o.label ?? c.label}${c.required ? html` <span class="field__req" aria-hidden="true">*</span>` : o.opcional ? html` <span class="field__opt">(opcional)</span>` : ''}</label>
  ${o.hint ? html`<span class="field__hint" id="${id}-hint">${o.hint}</span>` : ''}
  ${control}
  <span class="field__err" id="${id}-err" data-err></span>
</div>`;
};

const whatsapp = (m: Motivo): Safe => campo(m, 'whatsapp', { label: 'WhatsApp com DDD', auto: 'tel-national', placeholder: '(11) 99999-9999' });
const emailCampo = (m: Motivo): Safe => campo(m, 'email', { auto: 'email', placeholder: 'nome@empresa.com.br' });
const nome = (m: Motivo): Safe => campo(m, 'nome', { auto: 'name' });

/** WhatsApp e e-mail juntos, com a regra "pelo menos um dos dois". */
const retorno = (m: Motivo): Safe => html`<fieldset class="fgroup field--full" data-group="retorno" aria-describedby="${P[m]}-retorno-hint ${P[m]}-retorno-err">
  <legend>Como prefere receber a resposta? <span class="field__req" aria-hidden="true">*</span></legend>
  <span class="field__hint" id="${P[m]}-retorno-hint">Informe pelo menos um: WhatsApp ou e-mail.</span>
  <div class="form__grid">${whatsapp(m)}${emailCampo(m)}</div>
  <span class="field__err" id="${P[m]}-retorno-err" data-err-group></span>
</fieldset>`;

/** Casca comum: título, armadilha para robôs, aviso de privacidade, botão e status anunciado. */
const formulario = (m: Motivo, o: { title: string; submit: string; body: Safe; intro?: Safe; extra?: Safe; tag?: 'h2' | 'h3'; cls?: string }): Safe => {
  const t = `${P[m]}-t`;
  const title = o.tag === 'h2' ? html`<h2 class="h3" id="${t}">${o.title}</h2>` : html`<h3 class="flow__t" id="${t}">${o.title}</h3>`;
  return html`<form class="form${o.cls ? ' ' + o.cls : ''}" data-form="${m}" action="/api/contato" method="post" novalidate aria-labelledby="${t}">
  ${title}
  ${o.intro ?? ''}
  <div class="form__hp" aria-hidden="true"><label>Não preencha<input name="empresa_site" tabindex="-1" autocomplete="off"></label></div>
  ${o.body}
  ${o.extra ?? ''}
  <p class="form__lgpd">Usamos seus dados só para responder a este contato, conforme a <a href="/politica-de-privacidade/">Política de privacidade</a>.</p>
  <button class="btn btn--red btn--lg form__send" type="submit" data-form-submit>${o.submit}</button>
  <div class="form__status" data-form-status role="status" aria-live="polite"></div>
</form>`;
};

/** Sugestões de modelo para os campos de produto (uma vez por página). */
export const modelosList = (): Safe => html`<datalist id="modelos">${products.map((p) => html`<option value="${p.name}">`)}</datalist>`;

// ---------- página Contato ----------

export const OPCOES = [
  { key: 'revenda', label: 'Quero comprar para revender' },
  { key: 'revendedor', label: 'Já revendo JWL' },
  { key: 'loja', label: 'Quero encontrar uma loja' },
  { key: 'duvida', label: 'Dúvida sobre um produto' },
  { key: 'assistencia', label: 'Assistência técnica ou garantia' },
  { key: 'parceria', label: 'Parcerias e outros assuntos' },
] as const;

const ASSIST_MSG = 'Olá! Preciso de ajuda com um equipamento JWL.\nModelo:\nDescrição do problema:';

const fluxoRevenda = (): Safe =>
  formulario('novo_revendedor', {
    title: 'Cadastro de revendedor',
    submit: 'Solicitar contato comercial',
    body: html`<div class="form__grid">
    ${nome('novo_revendedor')}
    ${whatsapp('novo_revendedor')}
    ${campo('novo_revendedor', 'empresa', { auto: 'organization' })}
    ${campo('novo_revendedor', 'operacao')}
    ${campo('novo_revendedor', 'cidade', { auto: 'address-level2' })}
    ${campo('novo_revendedor', 'uf', { auto: 'address-level1' })}
  </div>
  <details class="form__more">
    <summary>Adicionar mais informações (opcional)</summary>
    <div class="form__grid">
      ${emailCampo('novo_revendedor')}
      ${campo('novo_revendedor', 'cnpj', { placeholder: '00.000.000/0000-00', hint: 'Com ou sem pontuação.' })}
      ${campo('novo_revendedor', 'site', { placeholder: 'sualoja.com.br ou @sualoja', auto: 'url', full: true })}
      <fieldset class="fgroup field--full checks">
        <legend>Linhas de interesse</legend>
        <div class="checks__list">${LINHAS.map((l) => html`<label class="check"><input type="checkbox" name="linhas" value="${l}"><span>${l}</span></label>`)}</div>
      </fieldset>
    </div>
  </details>`,
  });

const fluxoRevendedor = (): Safe =>
  formulario('revendedor_atual', {
    title: 'Atendimento ao revendedor',
    submit: 'Enviar ao comercial',
    body: html`<div class="form__grid">
    ${nome('revendedor_atual')}
    ${campo('revendedor_atual', 'empresa', { auto: 'organization' })}
    ${whatsapp('revendedor_atual')}
    ${campo('revendedor_atual', 'assunto')}
    ${campo('revendedor_atual', 'pedido', { opcional: true, when: 'assunto:Pedidos|Entrega', full: true })}
    ${campo('revendedor_atual', 'mensagem', { full: true })}
  </div>`,
  });

const fluxoLoja = (): Safe => html`<h3 class="flow__t" id="loja-t">Encontre uma loja JWL</h3>
<p>Para comprar equipamentos JWL para uso próprio ou profissional, encontre uma loja que venda nossos produtos na sua região.</p>
<form class="flow__search" action="/lojas/" method="get" role="search" aria-labelledby="loja-t" data-store-search>
  <label for="loja-q">Cidade, UF ou CEP <span class="field__opt">(opcional)</span></label>
  <div class="cepform cepform--light">
    <input id="loja-q" name="q" type="search" placeholder="Ex.: Campinas ou 01522-010" autocomplete="address-level2" maxlength="80">
    <button class="btn btn--red" type="submit">${icon('search')}Encontrar loja</button>
  </div>
</form>`;

const fluxoDuvida = (): Safe =>
  formulario('duvida_produto', {
    title: 'Tire sua dúvida sobre um produto',
    submit: 'Enviar dúvida',
    body: html`<div class="form__grid">
    ${nome('duvida_produto')}
    ${campo('duvida_produto', 'produto', { opcional: true, hint: 'Se souber, informe o nome ou código do equipamento.', list: 'modelos', prefill: true })}
    ${campo('duvida_produto', 'mensagem', { full: true })}
    ${retorno('duvida_produto')}
  </div>`,
    extra: html`<p class="flow__aside">Quer saber preço ou disponibilidade? Quem informa é a loja revendedora. <a href="/lojas/" data-track="jwl_encontrar_loja_clique" data-track-origem="contato_duvida">Encontrar loja</a></p>`,
  });

const fluxoParceria = (): Safe =>
  formulario('parceria', {
    title: 'Parcerias e outros assuntos',
    submit: 'Enviar mensagem',
    body: html`<div class="form__grid">
    ${nome('parceria')}
    ${campo('parceria', 'empresa', { opcional: true, auto: 'organization' })}
    ${campo('parceria', 'assunto', { full: true })}
    ${campo('parceria', 'mensagem', { full: true })}
    ${retorno('parceria')}
  </div>`,
  });

type OpcaoKey = (typeof OPCOES)[number]['key'];

// ---------- modo atual: WhatsApp e e-mail com mensagem pronta por assunto ----------

interface Canal {
  titulo: string;
  texto: string;
  /** versão curta do texto, para o painel do botão flutuante */
  curto: string;
  /** mensagem que já vai escrita no WhatsApp e no corpo do e-mail (a pessoa completa e pode editar) */
  msg: string;
  assunto: string;
  email: string;
  /** evento de clique (com `canal` = whatsapp | email e `origem` = contato | botao_flutuante) */
  evento: string;
  wa?: string;
  mail?: string;
  extra?: Safe;
}

const mailto = (to: string, subject: string, body: string): string => `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

const CANAIS: Record<OpcaoKey, Canal> = {
  revenda: {
    titulo: 'Quero revender JWL',
    texto: 'A venda direta da JWL é para lojistas, distribuidores e revendedores de todo o Brasil. Fale com a equipe comercial: a mensagem já vai pronta, é só completar com os dados da sua empresa.',
    msg: 'Olá! Quero revender produtos JWL.\nNome:\nEmpresa:\nCidade/UF:\nTipo de operação (loja física, loja online ou distribuidor):',
    assunto: 'Quero revender produtos JWL',
    email: company.emails.vendas,
    evento: 'jwl_novo_revendedor_clique',
    curto: `Lojistas, distribuidores e revendedores: fale com o comercial. A mensagem já vai pronta para você completar.`,
  },
  revendedor: {
    titulo: 'Atendimento ao revendedor',
    texto: 'Pedidos, reposição, disponibilidade de produtos, entrega ou financeiro: fale com o comercial. Se tiver, informe o número do pedido.',
    msg: 'Olá! Já sou revendedor JWL e preciso de atendimento.\nEmpresa:\nAssunto (pedido, reposição, disponibilidade, entrega ou financeiro):\nNúmero do pedido (se tiver):',
    assunto: 'Atendimento ao revendedor JWL',
    email: company.emails.vendas,
    evento: 'jwl_revendedor_atual_clique',
    curto: `Pedidos, reposição, disponibilidade, entrega ou financeiro: fale com o comercial.`,
  },
  loja: {
    titulo: 'Encontre uma loja JWL',
    texto: '',
    msg: 'Olá! Quero comprar produtos JWL e gostaria da indicação de uma loja na minha região.\nCidade/UF:\nProduto procurado:',
    assunto: 'Indicação de loja JWL',
    email: company.emails.vendas,
    evento: 'jwl_indicacao_loja_clique',
    curto: `Busque a revenda mais próxima pelo CEP ou cidade, ou peça à JWL a indicação de uma loja.`,
    wa: 'Pedir indicação no WhatsApp',
    mail: 'Pedir por e-mail',
  },
  duvida: {
    titulo: 'Tire sua dúvida sobre um produto',
    texto: 'Conte o modelo do equipamento (nome ou código, se souber) e a sua dúvida.',
    msg: 'Olá! Tenho uma dúvida sobre um produto JWL.\nProduto ou modelo:\nMinha dúvida:',
    assunto: 'Dúvida sobre produto JWL',
    email: company.emails.vendas,
    evento: 'jwl_duvida_produto_clique',
    curto: `Conte o modelo do equipamento (nome ou código, se souber) e a sua dúvida.`,
    extra: html`<p class="flow__aside">Quer saber preço ou disponibilidade? Quem informa é a loja revendedora. <a href="/lojas/" data-track="jwl_encontrar_loja_clique" data-track-origem="contato_duvida">Encontrar loja</a></p>`,
  },
  assistencia: {
    titulo: 'Assistência técnica e garantia',
    texto: 'Informe o modelo do equipamento e descreva o problema. Se tiver a nota fiscal, deixe-a em mãos para o atendimento.',
    msg: ASSIST_MSG,
    assunto: 'Assistência técnica — equipamento JWL',
    email: company.emails.assistencia,
    evento: 'jwl_assistencia_clique',
    curto: `Informe o modelo do equipamento e descreva o problema. Garantia de ${company.warrantyMonths} meses, com conserto na fábrica.`,
    wa: 'Falar com a assistência no WhatsApp',
    mail: 'Enviar e-mail à assistência',
    extra: html`<p class="flow__aside">Garantia de ${company.warrantyMonths} meses e conserto na fábrica. <a href="/assistencia-tecnica/">Veja como funciona a assistência</a></p>`,
  },
  parceria: {
    titulo: 'Parcerias e outros assuntos',
    texto: 'Conte quem você é e qual é o assunto. A equipe JWL encaminha para a área certa.',
    msg: 'Olá! Gostaria de falar com a JWL sobre parceria ou outro assunto.\nNome:\nEmpresa (se houver):\nAssunto:',
    assunto: 'Parceria / outros assuntos — JWL',
    email: company.emails.vendas,
    evento: 'jwl_parceria_clique',
    curto: `Conte quem você é e qual é o assunto. A equipe JWL encaminha para a área certa.`,
  },
};

/** Os dois botões de um assunto; `origem` vai no evento para separar a página Contato do botão flutuante. */
const canais = (c: Canal, origem: string, cls: string, waCls = 'btn--red'): Safe => html`<a class="btn ${waCls} ${cls}" href="${waLink(c.msg)}" rel="noopener" target="_blank" data-track="${c.evento}" data-track-canal="whatsapp" data-track-origem="${origem}">${icon('whatsapp')}${c.wa ?? 'Enviar pelo WhatsApp'}</a>
  <a class="btn btn--ghost ${cls}" href="${mailto(c.email, c.assunto, c.msg)}" data-track="${c.evento}" data-track-canal="email" data-track-origem="${origem}">${icon('mail')}${c.mail ?? 'Enviar por e-mail'}</a>`;

const botoes = (c: Canal): Safe => html`<div class="flow__btns">
  ${canais(c, 'contato', 'btn--lg')}
</div>
<p class="flow__aside">WhatsApp ${company.whatsapp.display} · ${c.email}</p>`;

const painelCanal = (k: OpcaoKey): Safe => {
  const c = CANAIS[k];
  if (k === 'loja') return html`${fluxoLoja()}<p class="flow__sub">Prefere que a JWL indique uma loja para você?</p>${botoes(c)}`;
  return html`<h3 class="flow__t">${c.titulo}</h3><p>${c.texto}</p>${botoes(c)}${c.extra ?? ''}`;
};

// ---------- botão flutuante (todas as páginas) ----------

/**
 * Painel "Como podemos ajudar?" do botão flutuante: as mesmas seis opções da página Contato; cada uma mostra
 * WhatsApp e e-mail com a mensagem do assunto. Sem JavaScript, o botão abre o WhatsApp direto (src/client/core.ts).
 */
export const fabContato = (): Safe => html`<div class="fab" data-fab>
  <div class="fab__panel" id="fab-painel" role="dialog" aria-labelledby="fab-t" data-fab-panel hidden>
    <div class="fab__head">
      <p class="fab__t" id="fab-t" tabindex="-1">Como podemos ajudar?</p>
      <button type="button" class="fab__x" data-fab-close aria-label="Fechar">${icon('close')}</button>
    </div>
    <ul class="fab__opts" data-fab-opts>
      ${OPCOES.map((o) => html`<li><button type="button" class="fab__opt" data-fab-opt="${o.key}" aria-controls="fab-${o.key}">${o.label}${icon('arrow')}</button></li>`)}
    </ul>
    ${OPCOES.map((o) => {
      const c = CANAIS[o.key];
      const loja = o.key === 'loja';
      return html`<div class="fab__flow" id="fab-${o.key}" data-fab-flow="${o.key}" hidden>
      <button type="button" class="fab__back" data-fab-back>${icon('arrow')}Outras opções</button>
      <p class="fab__ft" tabindex="-1">${c.titulo}</p>
      <p class="fab__txt">${c.curto}</p>
      <div class="fab__btns">
        ${loja ? html`<a class="btn btn--red btn--sm" href="/lojas/" data-track="jwl_encontrar_loja_clique" data-track-origem="botao_flutuante">${icon('search')}Encontrar loja</a>` : ''}
        ${canais(c, 'botao_flutuante', 'btn--sm', loja ? 'btn--ghost' : 'btn--red')}
      </div>
    </div>`;
    })}
  </div>
  <a class="wa-float" href="${waLink('Olá! Vim do site da JWL e gostaria de atendimento.')}" rel="noopener" target="_blank" aria-label="Fale com a JWL" data-fab-toggle>${icon('whatsapp')}<span>Fale conosco</span></a>
</div>`;

// ---------- modo formulário (desligado; reative em FORMULARIOS_CONTATO) ----------

const PAINEIS: Record<OpcaoKey, () => Safe> = {
  revenda: fluxoRevenda,
  revendedor: fluxoRevendedor,
  loja: fluxoLoja,
  duvida: fluxoDuvida,
  assistencia: () => painelCanal('assistencia'),
  parceria: fluxoParceria,
};

/** Card "Como podemos ajudar?": seis opções (radio) e o painel de cada uma, que só aparece quando ela é escolhida. */
export const contactHelper = (): Safe => html`<div class="helper" data-helper>
  <h2 class="helper__t" id="ajuda">Como podemos ajudar?</h2>
  <div class="helper__opts" role="radiogroup" aria-labelledby="ajuda">
    ${OPCOES.map((o) => html`<label class="opt"><input class="opt__in" type="radio" name="assunto" value="${o.key}" aria-controls="fluxo-${o.key}"><span class="opt__box"><span class="opt__txt">${o.label}</span><span class="opt__mark" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><path d="m6 12.5 4 4 8-9" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></span></span></label>`)}
  </div>
  <p class="sr" aria-live="polite" data-helper-live></p>
  ${OPCOES.map((o) => html`<div class="flow" id="fluxo-${o.key}" data-flow="${o.key}" hidden>${FORMULARIOS_CONTATO ? PAINEIS[o.key]() : painelCanal(o.key)}</div>`)}
  <noscript><p class="flow__aside">Para ver as opções, ative o JavaScript. Você também pode falar com a JWL pelos canais desta página.</p></noscript>
</div>
${FORMULARIOS_CONTATO ? modelosList() : ''}`;

// ---------- página Assistência técnica ----------

export const assistenciaForm = (): Safe =>
  html`${formulario('assistencia', {
    title: 'Abrir um chamado',
    tag: 'h2',
    submit: 'Enviar mensagem',
    body: html`<div class="form__grid">
    ${nome('assistencia')}
    ${campo('assistencia', 'telefone', { auto: 'tel-national', placeholder: '(11) 99999-9999' })}
    ${emailCampo('assistencia')}
    ${campo('assistencia', 'produto', { list: 'modelos', prefill: true })}
    ${campo('assistencia', 'mensagem', { full: true, rows: 5 })}
  </div>`,
  })}${modelosList()}`;

// ---------- Onde comprar: busca sem resultado ----------

/** Pedido de indicação quando a busca não acha loja: botões (modo atual) ou formulário (FORMULARIOS_CONTATO). */
export const indicacaoLoja = (): Safe => (FORMULARIOS_CONTATO ? indicacaoForm() : indicacaoCanais());

/** `{lugar}` vira a cidade/UF buscada (src/client/locator.ts refaz os links quando a busca não acha loja). */
const INDICA_MSG = 'Olá! Não encontrei uma loja JWL na minha região e gostaria de uma indicação.\nCidade/UF: {lugar}\nProduto procurado:';

const indicacaoCanais = (): Safe => {
  const msg = INDICA_MSG.replace('{lugar}', '');
  const assunto = encodeURIComponent('Indicação de loja JWL');
  const track = { 'data-track': 'jwl_indicacao_loja_clique', 'data-track-origem': 'lojas_sem_resultado', 'data-msg': INDICA_MSG };
  return html`<div class="indica" data-indica hidden>
  <p class="indica__q"><strong>Não achou uma loja na sua região?</strong> A JWL indica uma revenda que atenda você.</p>
  <div class="flow__btns">
    <a class="btn btn--red btn--sm" href="${waLink(msg)}" rel="noopener" target="_blank"${attrs({ ...track, 'data-track-canal': 'whatsapp', 'data-base': `https://wa.me/${company.whatsapp.number}?text=` })}>${icon('whatsapp')}Pedir indicação no WhatsApp</a>
    <a class="btn btn--ghost btn--sm" href="${mailto(company.emails.vendas, 'Indicação de loja JWL', msg)}"${attrs({ ...track, 'data-track-canal': 'email', 'data-base': `mailto:${company.emails.vendas}?subject=${assunto}&body=` })}>${icon('mail')}Pedir por e-mail</a>
  </div>
</div>`;
};

export const indicacaoForm = (): Safe => html`<div class="indica" data-indica hidden>
  <p class="indica__q"><strong>Não achou uma loja na sua região?</strong> A JWL indica uma revenda que atenda você.</p>
  <button type="button" class="btn btn--ghost btn--sm" data-indica-open aria-expanded="false" aria-controls="indica-form">Pedir indicação de loja</button>
  <div id="indica-form" hidden>
    ${formulario('indicacao_loja', {
      title: 'Pedir indicação de loja',
      tag: 'h2',
      cls: 'form--indica',
      submit: 'Pedir indicação',
      body: html`<div class="form__grid">
      ${campo('indicacao_loja', 'cidade', { auto: 'address-level2' })}
      ${campo('indicacao_loja', 'uf', { auto: 'address-level1' })}
      ${whatsapp('indicacao_loja')}
      ${campo('indicacao_loja', 'produto', { opcional: true, list: 'modelos', placeholder: 'Ex.: U-585' })}
    </div>`,
    })}
  </div>
</div>
${modelosList()}`;
