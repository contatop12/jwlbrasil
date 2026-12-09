/**
 * Formulários (fluxos da página Contato, Assistência técnica e indicação de loja): valida com as mesmas regras do
 * Worker (src/shared/contato.ts), envia só os campos do fluxo para /api/contato e só confirma depois do sucesso.
 * Se o envio falhar, o que foi digitado fica no formulário e há WhatsApp/e-mail com o texto pronto.
 */
import { $, $$ } from './util.ts';
import { getAttribution } from './attribution.ts';
import { track } from './analytics.ts';
import { telefoneBrasileiro } from '../worker/antispam.ts';
import { cnpjValido, DESTINOS, FLUXOS, formatar, formatarTelefone, isMotivo, validar, type Erro, type Motivo, type Resultado } from '../shared/contato.ts';

const WA = '5511998502939';
type Controle = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

const mensagem = (code: Erro, el: Controle): string => {
  const tipo = el instanceof HTMLSelectElement ? 'select' : el.type;
  switch (code) {
    case 'obrigatorio':
      return tipo === 'select' ? 'Escolha uma opção.' : tipo === 'tel' ? 'Informe o número com DDD.' : 'Preencha este campo.';
    case 'invalido':
      if (tipo === 'tel') return 'Confira o número: DDD + telefone, ex.: (11) 99999-9999.';
      if (tipo === 'email') return 'Confira o e-mail, ex.: nome@empresa.com.br.';
      if (el.name === 'cnpj') return 'Confira o CNPJ: 14 caracteres, com ou sem pontuação.';
      return 'Confira este campo.';
    case 'opcao':
      return 'Escolha uma das opções da lista.';
    case 'link':
      return 'Links de site não são aceitos neste campo. Tire o endereço e envie de novo.';
    case 'retorno':
      return 'Informe WhatsApp ou e-mail para receber a resposta.';
  }
};

/** Só os campos do fluxo; campos desativados (condicionais ocultos) não entram. */
const coletar = (form: HTMLFormElement, m: Motivo): Record<string, string | string[]> => {
  const fd = new FormData(form);
  const out: Record<string, string | string[]> = {};
  for (const c of FLUXOS[m].campos) {
    if (c.kind === 'multi') out[c.name] = fd.getAll(c.name).filter((v): v is string => typeof v === 'string');
    else {
      const v = fd.get(c.name);
      if (typeof v === 'string') out[c.name] = v;
    }
  }
  return out;
};

const controles = (form: HTMLFormElement): Controle[] => $$<Controle>('input[name]:not([name=empresa_site]), select[name], textarea[name]', form);

const limparErro = (el: Controle): void => {
  el.removeAttribute('aria-invalid');
  const err = el.closest('.field')?.querySelector('[data-err]');
  if (err) err.textContent = '';
  const group = el.closest('[data-group]');
  if (group) {
    $('[data-err-group]', group)!.textContent = '';
    $$<Controle>('[aria-invalid]', group).forEach((x) => {
      if (!x.closest('.field')?.querySelector('[data-err]')?.textContent) x.removeAttribute('aria-invalid');
    });
  }
};

/** Marca os campos com erro (na ordem da tela) e devolve o primeiro. */
const mostrarErros = (form: HTMLFormElement, erros: Partial<Record<string, Erro>>): Controle | null => {
  let first: Controle | null = null;
  for (const el of controles(form)) {
    const code = erros[el.name];
    if (!code || el.disabled) continue;
    el.setAttribute('aria-invalid', 'true');
    const group = code === 'retorno' ? el.closest('[data-group]') : null;
    const err = group ? $('[data-err-group]', group) : el.closest('.field')?.querySelector('[data-err]');
    if (err) err.textContent = mensagem(code, el);
    first ??= el;
  }
  return first;
};

const focar = (el: Controle | null): void => {
  if (!el) return;
  const d = el.closest('details');
  if (d && !d.open) d.open = true;
  el.focus();
};

/** Parâmetros sem dado pessoal para o analytics. */
const params = (m: Motivo, d: Resultado['dados']): Record<string, string | undefined> => {
  const s = (k: string): string | undefined => (typeof d[k] === 'string' ? (d[k] as string) : undefined);
  if (m === 'novo_revendedor') return { motivo: m, tipo_operacao: s('operacao'), uf: s('uf') };
  if (m === 'revendedor_atual') return { motivo: m, assunto: s('assunto') };
  if (m === 'indicacao_loja') return { motivo: m, uf: s('uf') };
  return { motivo: m };
};

const falha = (status: HTMLElement, m: Motivo, d: Resultado['dados'], http: number): void => {
  const text = formatar(m, d);
  const to = DESTINOS[FLUXOS[m].destino];
  const subject = encodeURIComponent(`${FLUXOS[m].identificacao} — contato pelo site`);
  const head = http === 429 ? 'Muitas tentativas seguidas. Aguarde um minuto e tente de novo.' : 'Não foi possível enviar pelo site agora.';
  status.className = 'form__status is-error';
  status.innerHTML = `<strong>${head}</strong> O que você digitou continua no formulário: tente novamente ou envie pelo <a href="https://wa.me/${WA}?text=${encodeURIComponent(text)}" target="_blank" rel="noopener">WhatsApp</a> ou por <a href="mailto:${to}?subject=${subject}&amp;body=${encodeURIComponent(text)}">e-mail</a>, com o texto já preenchido.`;
};

/** Campo que só aparece para certos valores de outro (ex.: número do pedido para "Pedidos" e "Entrega"). */
const condicionais = (form: HTMLFormElement): void => {
  $$('[data-when]', form).forEach((wrap) => {
    const [ctl, vals] = wrap.dataset.when!.split(':') as [string, string];
    const src = form.elements.namedItem(ctl) as HTMLSelectElement | null;
    if (!src) return;
    const sync = (): void => {
      const on = vals.split('|').includes(src.value);
      wrap.hidden = !on;
      $$<Controle>('input, select, textarea', wrap).forEach((i) => (i.disabled = !on));
    };
    src.addEventListener('change', sync);
    form.addEventListener('reset', () => setTimeout(sync));
    sync();
  });
};

const iniciar = (form: HTMLFormElement): void => {
  const m = form.dataset.form;
  if (!isMotivo(m)) return;
  const status = $('[data-form-status]', form)!;
  const btn = $<HTMLButtonElement>('[data-form-submit]', form)!;
  const label = btn.textContent;
  let enviando = false;

  condicionais(form);
  // corrigir o erro some com o aviso; telefone e CNPJ válidos ganham a máscara ao sair do campo
  const limpar = (e: Event): void => {
    const t = e.target as Controle;
    if (t.matches?.('[aria-invalid]') || t.closest?.('[data-group]')) limparErro(t);
  };
  form.addEventListener('input', limpar);
  form.addEventListener('change', limpar);
  form.addEventListener('focusout', (e) => {
    const t = e.target;
    if (!(t instanceof HTMLInputElement)) return;
    if (t.type === 'tel') {
      const e164 = telefoneBrasileiro(t.value);
      if (e164) t.value = formatarTelefone(e164);
    } else if (t.name === 'cnpj' && t.value) {
      t.value = cnpjValido(t.value) || t.value;
    }
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (enviando) return;
    status.className = 'form__status';
    status.textContent = '';
    controles(form).forEach(limparErro);
    const entrada = coletar(form, m);
    const v = validar(m, entrada);
    if (!v.ok) {
      const first = mostrarErros(form, v.erros);
      status.className = 'form__status is-error';
      status.textContent = 'Confira os campos destacados.';
      focar(first);
      return;
    }
    enviando = true;
    btn.disabled = true;
    btn.textContent = 'Enviando…';
    form.setAttribute('aria-busy', 'true');
    let http = 0;
    try {
      const hp = (form.elements.namedItem('empresa_site') as HTMLInputElement | null)?.value ?? '';
      const r = await fetch('/api/contato', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ motivo: m, ...entrada, empresa_site: hp, pagina: location.pathname, ...getAttribution() }),
      });
      http = r.status;
      const res = (await r.json().catch(() => null)) as { ok?: boolean; campos?: Partial<Record<string, Erro>> } | null;
      if (r.ok && res?.ok) {
        form.reset();
        status.className = 'form__status is-ok';
        status.textContent = FLUXOS[m].sucesso;
        track(FLUXOS[m].evento, params(m, v.dados));
        return;
      }
      if (r.status === 422 && res?.campos) {
        const first = mostrarErros(form, res.campos);
        status.className = 'form__status is-error';
        status.textContent = 'Confira os campos destacados.';
        focar(first);
        return;
      }
      falha(status, m, v.dados, http);
    } catch {
      falha(status, m, v.dados, http);
    } finally {
      enviando = false;
      btn.disabled = false;
      btn.textContent = label;
      form.removeAttribute('aria-busy');
    }
  });
};

export default (): void => {
  $$<HTMLFormElement>('form[data-form]').forEach(iniciar);
};
