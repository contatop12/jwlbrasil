/**
 * Eventos de conversão/navegação para a tag do Google (gtag, carregada em core.ts).
 * Nunca mande dados pessoais (nome, telefone, e-mail, empresa, CNPJ, texto livre): só categorias fixas.
 * Quem recusou a medição ("Não quero" no aviso de cookies) não gera evento nenhum.
 */
import { store } from './util.ts';

type Gtag = (...a: unknown[]) => void;

export const track = (name: string, params: Record<string, string | undefined> = {}, navegando = false): void => {
  const g = (window as unknown as { gtag?: Gtag }).gtag;
  if (typeof g !== 'function' || (store.get('jwl-consent') ?? '').startsWith('no')) return;
  const p: Record<string, string> = {};
  for (const [k, v] of Object.entries(params)) if (v) p[k] = v;
  // ao sair da página (link, busca), o beacon garante a entrega do evento
  g('event', name, navegando ? { ...p, transport_type: 'beacon' } : p);
};
