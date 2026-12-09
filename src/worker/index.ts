/**
 * Worker da JWL Brasil. Os arquivos estáticos (dist/) saem direto do Cloudflare; o Worker só roda em:
 *  - POST /api/contato  → valida o formulário do fluxo (motivo) e repassa ao webhook configurado (FORM_WEBHOOK_URL)
 *  - /produtos/?wpf_cat=… → 301 para a página de categoria (links antigos do WordPress)
 *  - /robots.txt          → bloqueia indexação nos domínios de pré-visualização (*.workers.dev)
 */
import { DESTINOS, FLUXOS, formatar, isMotivo, resumir, validar } from '../shared/contato.ts';

interface Env {
  ASSETS: Fetcher;
  /** URL do webhook (n8n, Make, CRM…) que recebe os contatos. Sem ela, a API responde 503 e o site oferece WhatsApp/e-mail. */
  FORM_WEBHOOK_URL?: string;
  /** Segredo opcional enviado no cabeçalho X-JWL-Token. */
  FORM_WEBHOOK_TOKEN?: string;
  CONTACT_RATE?: RateLimit;
}

const json = (status: number, body: unknown): Response =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

const sameHost = (a: string, b: string): boolean => {
  try {
    return new URL(a).host === new URL(b).host;
  } catch {
    return false; // Origin: null ou ilegível
  }
};

const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid', 'fbclid', 'gbraid', 'wbraid'];
const cleanUtm = (v: unknown): Record<string, string> => {
  const out: Record<string, string> = {};
  if (v && typeof v === 'object') for (const k of UTM_KEYS) { const x = (v as Record<string, unknown>)[k]; if (typeof x === 'string' && x.trim()) out[k] = x.trim().slice(0, 200); }
  return out;
};
/** Campo do formulário → coluna da planilha de leads (nome, WhatsApp, e-mail, produto e mensagem já têm coluna própria). */
const COLUNAS: Record<string, string> = {
  empresa: 'Empresa',
  operacao: 'Tipo de operação',
  cidade: 'Cidade',
  uf: 'UF',
  cnpj: 'CNPJ',
  site: 'Site ou Instagram',
  linhas: 'Linhas de interesse',
  assunto: 'Assunto',
  pedido: 'Número do pedido',
};
const str = (v: unknown, max: number): string => (typeof v === 'string' ? v.trim().slice(0, max) : '');

const contact = async (req: Request, env: Env): Promise<Response> => {
  if (req.method !== 'POST') return json(405, { ok: false, error: 'method' });
  const origin = req.headers.get('origin');
  if (origin && !sameHost(origin, req.url)) return json(403, { ok: false, error: 'origin' });
  if (!(req.headers.get('content-type') ?? '').includes('application/json')) return json(415, { ok: false, error: 'type' });
  if (env.CONTACT_RATE) {
    const ip = req.headers.get('cf-connecting-ip') ?? 'anon';
    const { success } = await env.CONTACT_RATE.limit({ key: ip });
    if (!success) return json(429, { ok: false, error: 'rate' });
  }
  let data: Record<string, unknown>;
  try {
    data = (await req.json()) as Record<string, unknown>;
  } catch {
    return json(400, { ok: false, error: 'json' });
  }
  // robôs preenchem o campo escondido
  if (typeof data.empresa_site === 'string' && data.empresa_site.trim()) return json(200, { ok: true });
  if (!isMotivo(data.motivo)) return json(422, { ok: false, error: 'motivo' });
  const motivo = data.motivo;
  // Só os campos do fluxo escolhido entram; o resto do corpo é ignorado.
  const v = validar(motivo, data);
  // Link no texto livre (nome, cidade, mensagem…) é spam: descarta com o mesmo "ok" das outras armadilhas.
  // E-mail, empresa, site, página, landing, referrer e utm ficam de fora de propósito (podem ter URL de verdade).
  if (Object.values(v.erros).includes('link')) {
    console.warn(`[contato] descartado: link no texto (${motivo}, ${req.cf?.country ?? '?'})`);
    return json(200, { ok: true });
  }
  if (!v.ok) return json(422, { ok: false, error: 'campos', campos: v.erros });
  if (!env.FORM_WEBHOOK_URL) return json(503, { ok: false, error: 'nao-configurado' });
  const f = FLUXOS[motivo];
  const d = v.dados;
  const e164 = (d.whatsapp_e164 ?? d.telefone_e164) as string | undefined;
  const resumo = resumir(motivo, d);
  // Campos fora das colunas padrão, com o nome da coluna da planilha (o n8n grava `campos` pelo nome).
  const campos: Record<string, string> = { Motivo: f.identificacao };
  for (const [k, col] of Object.entries(COLUNAS)) {
    const x = d[k];
    if (x) campos[col] = Array.isArray(x) ? x.join(', ') : x;
  }
  const r = await fetch(env.FORM_WEBHOOK_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(env.FORM_WEBHOOK_TOKEN ? { 'x-jwl-token': env.FORM_WEBHOOK_TOKEN } : {}) },
    body: JSON.stringify({
      // Formato que o fluxo do n8n «Sites P12 — Formulários → Planilhas de Leads» já lê para a JWL
      // (colunas NOME, WhatsApp, EMAIL, Tipo, Produto, Mensagem, Cidade (IP)). Não remover sem ajustar o n8n.
      nome: (d.nome as string | undefined) ?? '',
      email: (d.email as string | undefined) ?? '',
      telefone: e164 ?? '',
      tipo: motivo === 'assistencia' ? 'assistencia' : 'contato',
      produto: (d.produto as string | undefined) ?? '',
      mensagem: d.mensagem ? `${resumo}\n\n${d.mensagem}` : resumo,
      cidade: req.cf?.city ?? '',
      pais: req.cf?.country ?? '',
      campos,
      // Formato completo por fluxo
      motivo,
      identificacao: f.identificacao,
      destino: f.destino,
      destino_email: DESTINOS[f.destino],
      resumo,
      texto: formatar(motivo, d),
      dados: d,
      whatsapp_link: e164 ? `https://wa.me/${e164.slice(1)}` : null,
      pagina: str(data.pagina, 200),
      utm: cleanUtm(data.utm),
      landing: str(data.landing, 300),
      referrer: str(data.referrer, 300),
      origem: 'site',
      recebido_em: new Date().toISOString(),
      geo_pais: req.cf?.country ?? null,
      geo_cidade: req.cf?.city ?? null,
    }),
  }).catch(() => null);
  return r?.ok ? json(200, { ok: true }) : json(502, { ok: false, error: 'webhook' });
};

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    if (url.pathname === '/api/contato') return contact(req, env);
    if (url.pathname.startsWith('/api/')) return json(404, { ok: false });

    if (url.pathname === '/robots.txt' && url.hostname.endsWith('.workers.dev')) {
      return new Response('# Pré-visualização: não indexar. O site oficial é https://jwlbrasil.com.br\nUser-agent: *\nDisallow: /\n', {
        headers: { 'content-type': 'text/plain; charset=utf-8', 'x-robots-tag': 'noindex' },
      });
    }

    if (url.pathname === '/produtos/') {
      const cat = url.searchParams.get('wpf_cat');
      if (cat && /^[a-z0-9-]{2,40}$/.test(cat)) return Response.redirect(`${url.origin}/categoria-produto/${cat}/`, 301);
    }
    return env.ASSETS.fetch(req);
  },
} satisfies ExportedHandler<Env>;
