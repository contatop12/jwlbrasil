/**
 * Fluxos de contato do site (página Contato, Assistência técnica e indicação de loja em Onde comprar).
 * Fonte única dos campos, opções e regras de validação: o formulário no navegador (src/client/form.ts)
 * e o Worker (src/worker/index.ts) usam as mesmas funções, então o que passa num passa no outro.
 * Sem DOM e sem Node: roda nos dois ambientes.
 */
import { telefoneBrasileiro, temLink } from '../worker/antispam.ts';

export const UFS = ['AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'] as const;
export const OPERACOES = ['Loja física', 'Loja online', 'Loja física e online', 'Distribuidor', 'Outro'] as const;
export const LINHAS = ['Microfones', 'Mesas de som', 'Acessórios', 'Quero conhecer o catálogo'] as const;
export const ASSUNTOS_REVENDEDOR = ['Pedidos', 'Reposição', 'Disponibilidade de produtos', 'Entrega', 'Financeiro', 'Outro'] as const;
/** Assuntos do revendedor atual em que o número do pedido faz sentido. */
export const ASSUNTOS_COM_PEDIDO: readonly string[] = ['Pedidos', 'Entrega'];

/** E-mails publicados no site (os mesmos de src/data/site.ts). O webhook decide a entrega; aqui só identificam o destino. */
export const DESTINOS = {
  comercial: 'vendas@jwlbrasil.com.br',
  contato: 'vendas@jwlbrasil.com.br',
  assistencia: 'assistencia@jwlbrasil.com.br',
} as const;
export type Destino = keyof typeof DESTINOS;

export type Motivo = 'novo_revendedor' | 'revendedor_atual' | 'indicacao_loja' | 'duvida_produto' | 'parceria' | 'assistencia';
type Kind = 'text' | 'textarea' | 'tel' | 'email' | 'uf' | 'cnpj' | 'enum' | 'multi';
type Dados = Record<string, string | string[]>;

export interface Campo {
  name: string;
  label: string;
  kind: Kind;
  max: number;
  required?: boolean;
  options?: readonly string[];
  /** Texto livre digitado pela pessoa: link aqui é tratado como spam. */
  livre?: boolean;
  /** O campo só vale quando a condição é verdadeira (fora dela é descartado). */
  when?: (d: Dados) => boolean;
}

export interface Fluxo {
  /** Identificação que a equipe recebe (e o assunto do e-mail). */
  identificacao: string;
  destino: Destino;
  /** Evento de analytics disparado após envio confirmado. */
  evento: string;
  campos: Campo[];
  /** Exige pelo menos um meio de retorno válido entre WhatsApp e e-mail. */
  retornoMinimo?: boolean;
  /** Partes do resumo de uma linha (depois da identificação). */
  resumo: (d: Dados) => (string | undefined)[];
  /** Confirmação exibida depois que a integração responde com sucesso. */
  sucesso: string;
}

const nome: Campo = { name: 'nome', label: 'Nome', kind: 'text', max: 120, required: true, livre: true };
const whatsapp = (required: boolean): Campo => ({ name: 'whatsapp', label: 'WhatsApp', kind: 'tel', max: 30, required });
const email: Campo = { name: 'email', label: 'E-mail', kind: 'email', max: 160 };
const empresa = (required: boolean): Campo => ({ name: 'empresa', label: 'Empresa', kind: 'text', max: 120, required });
const cidade: Campo = { name: 'cidade', label: 'Cidade', kind: 'text', max: 80, required: true, livre: true };
const uf: Campo = { name: 'uf', label: 'UF', kind: 'uf', max: 2, required: true };
const produto: Campo = { name: 'produto', label: 'Produto ou modelo', kind: 'text', max: 80, livre: true };
const mensagem = (label = 'Mensagem'): Campo => ({ name: 'mensagem', label, kind: 'textarea', max: 2000, required: true, livre: true });
const lugar = (d: Dados): string | undefined => (d.cidade ? `${d.cidade}/${d.uf}` : undefined);

export const FLUXOS: Record<Motivo, Fluxo> = {
  novo_revendedor: {
    identificacao: 'Novo revendedor',
    destino: 'comercial',
    evento: 'jwl_novo_revendedor_enviado',
    campos: [
      nome,
      whatsapp(true),
      { ...empresa(true), label: 'Nome da empresa' },
      { name: 'operacao', label: 'Tipo de operação', kind: 'enum', max: 40, required: true, options: OPERACOES },
      cidade,
      uf,
      email,
      { name: 'cnpj', label: 'CNPJ', kind: 'cnpj', max: 24 },
      { name: 'site', label: 'Site ou Instagram', kind: 'text', max: 200 },
      { name: 'linhas', label: 'Linhas de interesse', kind: 'multi', max: 40, options: LINHAS },
    ],
    resumo: (d) => [d.empresa as string, lugar(d)],
    sucesso: 'Recebemos sua solicitação. A equipe comercial da JWL vai entrar em contato pelo WhatsApp informado.',
  },
  revendedor_atual: {
    identificacao: 'Revendedor atual',
    destino: 'comercial',
    evento: 'jwl_revendedor_atual_enviado',
    campos: [
      nome,
      empresa(true),
      whatsapp(true),
      { name: 'assunto', label: 'Assunto', kind: 'enum', max: 40, required: true, options: ASSUNTOS_REVENDEDOR },
      { name: 'pedido', label: 'Número do pedido', kind: 'text', max: 40, livre: true, when: (d) => ASSUNTOS_COM_PEDIDO.includes(d.assunto as string) },
      mensagem(),
    ],
    resumo: (d) => [d.empresa as string, d.assunto as string],
    sucesso: 'Mensagem enviada ao comercial. A equipe responde pelo WhatsApp informado em horário comercial.',
  },
  indicacao_loja: {
    identificacao: 'Indicação de loja',
    destino: 'contato',
    evento: 'jwl_indicacao_loja_enviada',
    campos: [cidade, uf, whatsapp(true), { ...produto, label: 'Produto procurado' }],
    resumo: (d) => [lugar(d), d.produto as string],
    sucesso: 'Recebemos seu pedido. A JWL vai indicar uma loja pelo WhatsApp informado.',
  },
  duvida_produto: {
    identificacao: 'Dúvida sobre produto',
    destino: 'contato',
    evento: 'jwl_duvida_produto_enviada',
    campos: [nome, produto, mensagem('Sua pergunta'), whatsapp(false), email],
    retornoMinimo: true,
    resumo: (d) => [d.produto as string],
    sucesso: 'Recebemos sua dúvida. A equipe JWL responde pelo WhatsApp ou e-mail informado em horário comercial.',
  },
  parceria: {
    identificacao: 'Parcerias e outros assuntos',
    destino: 'contato',
    evento: 'jwl_parceria_enviada',
    campos: [nome, empresa(false), { name: 'assunto', label: 'Assunto', kind: 'text', max: 120, required: true, livre: true }, mensagem(), whatsapp(false), email],
    retornoMinimo: true,
    resumo: (d) => [d.assunto as string],
    sucesso: 'Mensagem enviada. A equipe JWL responde pelo contato informado em horário comercial.',
  },
  // formulário da página Assistência técnica
  assistencia: {
    identificacao: 'Assistência técnica',
    destino: 'assistencia',
    evento: 'jwl_assistencia_chamado_enviado',
    campos: [nome, { name: 'telefone', label: 'WhatsApp ou telefone', kind: 'tel', max: 30, required: true }, email, { ...produto, label: 'Modelo do produto' }, mensagem('O que está acontecendo com o equipamento?')],
    resumo: (d) => [d.produto as string],
    sucesso: 'Mensagem enviada. A assistência JWL responde em horário comercial pelo telefone ou e-mail informado.',
  },
};

export const isMotivo = (v: unknown): v is Motivo => typeof v === 'string' && Object.hasOwn(FLUXOS, v);

/**
 * Códigos de erro por campo:
 *  obrigatorio · invalido · opcao (fora da lista) · retorno (falta WhatsApp ou e-mail) · link (endereço de site em texto livre)
 */
export type Erro = 'obrigatorio' | 'invalido' | 'opcao' | 'retorno' | 'link';

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Formata um E.164 brasileiro (+5511999999999) como (11) 99999-9999. */
export const formatarTelefone = (e164: string): string => {
  const d = e164.replace(/^\+55/, '');
  const n = d.slice(2);
  return `(${d.slice(0, 2)}) ${n.slice(0, n.length - 4)}-${n.slice(-4)}`;
};

/**
 * CNPJ válido (numérico ou alfanumérico, padrão da Receita a partir de jul/2026), com ou sem máscara.
 * Devolve formatado (00.000.000/0000-00) ou '' se não for válido.
 */
export function cnpjValido(valor: string): string {
  const s = valor.toUpperCase().replace(/[\s./-]/g, '');
  if (!/^[A-Z0-9]{12}\d{2}$/.test(s) || /^(.)\1{13}$/.test(s)) return '';
  const dv = (base: string): number => {
    let soma = 0;
    let peso = 2;
    for (let i = base.length - 1; i >= 0; i--) {
      soma += (base.charCodeAt(i) - 48) * peso;
      peso = peso === 9 ? 2 : peso + 1;
    }
    const r = soma % 11;
    return r < 2 ? 0 : 11 - r;
  };
  const d1 = dv(s.slice(0, 12));
  const d2 = dv(s.slice(0, 12) + d1);
  if (d1 !== Number(s[12]) || d2 !== Number(s[13])) return '';
  return `${s.slice(0, 2)}.${s.slice(2, 5)}.${s.slice(5, 8)}/${s.slice(8, 12)}-${s.slice(12)}`;
}

export interface Resultado {
  ok: boolean;
  /** Só os campos do fluxo, normalizados (telefone e CNPJ formatados, UF em maiúsculas). Telefones válidos ganham `<campo>_e164`. */
  dados: Record<string, string | string[]>;
  erros: Record<string, Erro>;
}

/** Espaços normalizados: uma linha só, ou (textarea) quebras preservadas, no máximo uma linha em branco seguida. */
const limpar = (v: unknown, multilinha: boolean): string => {
  if (typeof v !== 'string') return '';
  const s = v.slice(0, 5000);
  return (multilinha ? s.replace(/\r\n?/g, '\n').replace(/[^\S\n]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n{3,}/g, '\n\n') : s.replace(/\s+/g, ' ')).trim();
};

/** Valida e normaliza os dados de um fluxo. Campos que não pertencem ao fluxo são ignorados. */
export function validar(motivo: Motivo, entrada: Record<string, unknown>): Resultado {
  const f = FLUXOS[motivo];
  const dados: Resultado['dados'] = {};
  const erros: Resultado['erros'] = {};
  // primeiro os valores crus (as condições `when` olham para eles)
  const crus: Dados = {};
  for (const c of f.campos) {
    const v = entrada[c.name];
    crus[c.name] = c.kind === 'multi' ? (Array.isArray(v) ? v : [v]).filter((x): x is string => typeof x === 'string') : limpar(v, c.kind === 'textarea');
  }
  for (const c of f.campos) {
    if (c.when && !c.when(crus)) continue;
    const v = crus[c.name]!;
    if (c.kind === 'multi') {
      const lista = (v as string[]).filter((x) => c.options!.includes(x));
      if (lista.length) dados[c.name] = [...new Set(lista)];
      continue;
    }
    const s = v as string;
    if (!s) {
      if (c.required) erros[c.name] = 'obrigatorio';
      continue;
    }
    // texto livre além do limite é cortado (o navegador já limita com maxlength); os demais tipos são validados inteiros
    dados[c.name] = c.kind === 'text' || c.kind === 'textarea' ? s.slice(0, c.max) : s;
    switch (c.kind) {
      case 'tel': {
        const e164 = telefoneBrasileiro(s);
        if (!e164) erros[c.name] = 'invalido';
        else {
          dados[c.name] = formatarTelefone(e164);
          dados[`${c.name}_e164`] = e164;
        }
        break;
      }
      case 'email':
        if (!EMAIL_RE.test(s) || s.length > c.max) erros[c.name] = 'invalido';
        else dados[c.name] = s.toLowerCase();
        break;
      case 'cnpj': {
        const ok = cnpjValido(s);
        if (!ok) erros[c.name] = 'invalido';
        else dados[c.name] = ok;
        break;
      }
      case 'uf': {
        const u = s.toUpperCase();
        if (!(UFS as readonly string[]).includes(u)) erros[c.name] = 'opcao';
        else dados[c.name] = u;
        break;
      }
      case 'enum':
        if (!c.options!.includes(s)) erros[c.name] = 'opcao';
        break;
      default:
        if (c.livre && temLink(dados[c.name] as string)) erros[c.name] = 'link';
    }
  }
  if (f.retornoMinimo && !dados.whatsapp && !dados.email && !erros.whatsapp && !erros.email) {
    erros.whatsapp = 'retorno';
    erros.email = 'retorno';
  }
  for (const k of Object.keys(erros)) {
    delete dados[k];
    delete dados[`${k}_e164`];
  }
  return { ok: Object.keys(erros).length === 0, dados, erros };
}

/** Linha de resumo para a equipe (assunto do e-mail / título no CRM). */
export const resumir = (motivo: Motivo, d: Resultado['dados']): string =>
  [FLUXOS[motivo].identificacao, ...FLUXOS[motivo].resumo(d).filter(Boolean)].join(' — ');

/** Texto legível com os campos preenchidos, na ordem do formulário. */
export const formatar = (motivo: Motivo, d: Resultado['dados']): string =>
  [
    `[${FLUXOS[motivo].identificacao}]`,
    ...FLUXOS[motivo].campos.filter((c) => d[c.name] !== undefined && d[c.name] !== '').map((c) => {
      const v = d[c.name]!;
      return `${c.label}: ${Array.isArray(v) ? v.join(', ') : v}`;
    }),
  ].join('\n');
