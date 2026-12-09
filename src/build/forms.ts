/**
 * Formulários do site, montados a partir dos fluxos de src/shared/contato.ts (rótulos, obrigatórios, opções e
 * limites vêm de lá, para o HTML, o navegador e o Worker não divergirem). O envio fica com src/client/form.ts.
 */
import { company, waLink } from '../data/site.ts';
import { attrs, html, type Safe } from '../shared/html.ts';
import { FLUXOS, LINHAS, UFS, type Motivo } from '../shared/contato.ts';
import { products } from './catalog.ts';
import { icon } from './layout.ts';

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

const fluxoAssistencia = (): Safe => html`<h3 class="flow__t">Assistência técnica e garantia</h3>
<p>Informe o modelo do equipamento e descreva o problema. Se tiver a nota fiscal, deixe-a em mãos para o atendimento.</p>
<div class="flow__btns">
  <a class="btn btn--red btn--lg" href="${waLink(ASSIST_MSG)}" rel="noopener" target="_blank" data-track="jwl_assistencia_clique" data-track-canal="whatsapp">${icon('whatsapp')}Falar com a assistência no WhatsApp</a>
  <a class="btn btn--ghost btn--lg" href="mailto:${company.emails.assistencia}?subject=${encodeURIComponent('Assistência técnica — equipamento JWL')}&body=${encodeURIComponent(ASSIST_MSG)}" data-track="jwl_assistencia_clique" data-track-canal="email">${icon('mail')}Enviar e-mail à assistência</a>
</div>
<p class="flow__aside">Garantia de ${company.warrantyMonths} meses e conserto na fábrica. <a href="/assistencia-tecnica/">Veja como funciona a assistência</a></p>`;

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

const PAINEIS: Record<(typeof OPCOES)[number]['key'], () => Safe> = {
  revenda: fluxoRevenda,
  revendedor: fluxoRevendedor,
  loja: fluxoLoja,
  duvida: fluxoDuvida,
  assistencia: fluxoAssistencia,
  parceria: fluxoParceria,
};

/** Card "Como podemos ajudar?": seis opções (radio) e o painel de cada uma, que só aparece quando ela é escolhida. */
export const contactHelper = (): Safe => html`<div class="helper" data-helper>
  <h2 class="helper__t" id="ajuda">Como podemos ajudar?</h2>
  <div class="helper__opts" role="radiogroup" aria-labelledby="ajuda">
    ${OPCOES.map((o) => html`<label class="opt"><input class="opt__in" type="radio" name="assunto" value="${o.key}" aria-controls="fluxo-${o.key}"><span class="opt__box"><span class="opt__txt">${o.label}</span><span class="opt__mark" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><path d="m6 12.5 4 4 8-9" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></span></span></label>`)}
  </div>
  <p class="sr" aria-live="polite" data-helper-live></p>
  ${OPCOES.map((o) => html`<div class="flow" id="fluxo-${o.key}" data-flow="${o.key}" hidden>${PAINEIS[o.key]()}</div>`)}
  <noscript><p class="flow__aside">Para enviar pelo site, ative o JavaScript. Você também pode falar com a JWL pelos canais ao lado.</p></noscript>
</div>
${modelosList()}`;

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
