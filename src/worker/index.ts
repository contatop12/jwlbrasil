/**
 * Worker da JWL Brasil. Os arquivos estáticos (dist/) saem direto do Cloudflare; o Worker só roda em:
 *  - POST /api/contato  → valida o formulário e repassa ao webhook configurado (FORM_WEBHOOK_URL)
 *  - /produtos/?wpf_cat=… → 301 para a página de categoria (links antigos do WordPress)
 *  - /robots.txt          → bloqueia indexação nos domínios de pré-visualização (*.workers.dev)
 */
import { telefoneBrasileiro, temLink } from './antispam.ts';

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

const FIELDS = ['tipo', 'nome', 'telefone', 'email', 'produto', 'mensagem', 'pagina'] as const;
const LIMITS: Record<(typeof FIELDS)[number], number> = { tipo: 20, nome: 120, telefone: 30, email: 160, produto: 80, mensagem: 2000, pagina: 200 };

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
  const clean: Record<string, string> = {};
  for (const f of FIELDS) clean[f] = String(data[f] ?? '').trim().slice(0, LIMITS[f]);
  if (!clean.nome || !clean.telefone || !clean.mensagem) return json(422, { ok: false, error: 'campos' });
  if (clean.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean.email)) return json(422, { ok: false, error: 'email' });
  if (!telefoneBrasileiro(clean.telefone!)) return json(422, { ok: false, error: 'telefone' });
  // Link no que o visitante digita (nome, produto, mensagem) é spam: descarta com o mesmo "ok" das outras armadilhas.
  // E-mail, página, landing, referrer e utm ficam de fora de propósito (podem ter URL de verdade).
  if (temLink([clean.nome, clean.produto, clean.mensagem].join(' '))) {
    console.warn(`[contato] descartado: link no texto (${req.cf?.country ?? '?'})`);
    return json(200, { ok: true });
  }
  if (!['contato', 'assistencia'].includes(clean.tipo!)) clean.tipo = 'contato';
  if (!env.FORM_WEBHOOK_URL) return json(503, { ok: false, error: 'nao-configurado' });
  const r = await fetch(env.FORM_WEBHOOK_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(env.FORM_WEBHOOK_TOKEN ? { 'x-jwl-token': env.FORM_WEBHOOK_TOKEN } : {}) },
    body: JSON.stringify({ ...clean, utm: cleanUtm(data.utm), landing: str(data.landing, 300), referrer: str(data.referrer, 300), origem: 'site', recebido_em: new Date().toISOString(), pais: req.cf?.country ?? null, cidade: req.cf?.city ?? null }),
  });
  return r.ok ? json(200, { ok: true }) : json(502, { ok: false, error: 'webhook' });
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
