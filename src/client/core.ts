import { $, $$, revealActiveChip, store } from './util.ts';
import { captureAttribution } from './attribution.ts';
import { track } from './analytics.ts';

const GTAG = 'GT-P84MMDT';

type Gtag = (...a: unknown[]) => void;
const KEY = 'jwl-consent';
const TRACK_COOKIES = /^(_ga.*|_gid|_gat.*|_gcl_.*|_fbp|_fbc|_clck|_clsk)$/;

/** Lê a escolha guardada ("yes" ou "no"); vale 12 meses (localStorage, com o cookie próprio como reserva). */
const readChoice = (): 'yes' | 'no' | null => {
  const raw = store.get(KEY) ?? document.cookie.split('; ').find((c) => c.startsWith(`${KEY}=`))?.slice(KEY.length + 1) ?? null;
  const [v, until] = (raw ?? '').split('|');
  if ((v !== 'yes' && v !== 'no') || Number(until) < Date.now()) return null;
  return v;
};

const saveChoice = (v: 'yes' | 'no'): void => {
  const until = Date.now() + 365 * 864e5;
  store.set(KEY, `${v}|${until}`);
  document.cookie = `${KEY}=${v}|${until}; max-age=${365 * 86400}; path=/; SameSite=Lax${location.protocol === 'https:' ? '; Secure' : ''}`;
};

/** Apaga os cookies de medição no domínio atual e no domínio pai. */
const clearTrackingCookies = (): void => {
  const parts = location.hostname.split('.');
  const hosts = [location.hostname, ...parts.slice(1, -1).map((_, i) => parts.slice(i + 1).join('.'))].filter((h) => h.includes('.'));
  for (const c of document.cookie.split('; ')) {
    const name = c.split('=')[0]!;
    if (!TRACK_COOKIES.test(name)) continue;
    const base = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
    document.cookie = base;
    for (const h of hosts) document.cookie = `${base}; domain=${h}`;
  }
};

/** Medição roda desde o primeiro carregamento (consentimento padrão "granted"); quem já recusou entra com tudo "denied". */
const loadAnalytics = (denied: boolean): void => {
  const w = window as unknown as { dataLayer: unknown[]; gtag: Gtag; __gtag?: boolean };
  if (w.__gtag) return;
  w.__gtag = true;
  w.dataLayer = w.dataLayer || [];
  w.gtag = function gtag() {
    // eslint-disable-next-line prefer-rest-params
    w.dataLayer.push(arguments);
  };
  const v = denied ? 'denied' : 'granted';
  w.gtag('consent', 'default', { ad_storage: v, analytics_storage: v, ad_user_data: v, ad_personalization: v });
  w.gtag('js', new Date());
  w.gtag('config', GTAG, { anonymize_ip: true });
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${GTAG}`;
  document.head.append(s);
};

const revokeTracking = (): void => {
  const w = window as unknown as { gtag?: Gtag; fbq?: Gtag; clarity?: Gtag };
  w.gtag?.('consent', 'update', { ad_storage: 'denied', analytics_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
  w.fbq?.('consent', 'revoke');
  w.clarity?.('consent', false);
  clearTrackingCookies();
};

const consent = (): void => {
  const choice = readChoice();
  if (choice !== 'no') loadAnalytics(false);
  const box = $('[data-consent]');
  if (!box) return;
  const fit = (): void => document.documentElement.style.setProperty('--consent-h', box.hidden ? '0px' : `${box.offsetHeight}px`);
  const show = (on: boolean): void => {
    box.hidden = !on;
    document.body.classList.toggle('has-consent', on);
    fit();
  };
  if (!choice) show(true);
  addEventListener('resize', fit, { passive: true });
  $('[data-consent-yes]', box)?.addEventListener('click', () => {
    saveChoice('yes');
    show(false);
  });
  $('[data-consent-no]', box)?.addEventListener('click', () => {
    saveChoice('no');
    revokeTracking();
    show(false);
  });
};

const header = (): void => {
  const hdr = $('[data-hdr]');
  const bar = $<HTMLElement>('[data-progress]');
  const burger = $<HTMLButtonElement>('[data-burger]');
  if (!hdr) return;
  let last = scrollY;
  let ticking = false;
  const onScroll = (): void => {
    const y = scrollY;
    hdr.classList.toggle('is-scrolled', y > 8);
    hdr.classList.toggle('is-hidden', y > last && y > 320 && !document.body.classList.contains('menu-open'));
    last = y;
    if (bar) {
      const max = document.documentElement.scrollHeight - innerHeight;
      bar.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`;
    }
    ticking = false;
  };
  addEventListener('scroll', () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(onScroll);
    }
  }, { passive: true });
  onScroll();
  burger?.addEventListener('click', () => {
    const open = burger.getAttribute('aria-expanded') !== 'true';
    burger.setAttribute('aria-expanded', String(open));
    document.body.classList.toggle('menu-open', open);
  });
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && document.body.classList.contains('menu-open')) {
      burger?.setAttribute('aria-expanded', 'false');
      document.body.classList.remove('menu-open');
      burger?.focus();
    }
  });
};

const notice = (): void => {
  const n = $('[data-notice]');
  if (!n) return;
  // a barra já vem visível no HTML (sem deslocar o layout depois); só some para quem a fechou antes
  if (store.get('jwl-notice-585') === '1') {
    n.hidden = true;
    return;
  }
  $('[data-notice-close]', n)?.addEventListener('click', () => {
    n.hidden = true;
    store.set('jwl-notice-585', '1');
  });
};

/** ?produto=U-585 preenche o campo de produto dos formulários. */
const prefill = (): void => {
  const p = new URLSearchParams(location.search).get('produto');
  if (p) $$<HTMLInputElement>('[data-prefill-product]').forEach((i) => (i.value = p.slice(0, 80)));
};

/** CEP digitado nos formulários de busca vai normalizado para /lojas/?q= */
const cepForms = (): void => {
  $$<HTMLFormElement>('form.cepform').forEach((f) =>
    f.addEventListener('submit', (e) => {
      const q = (f.elements.namedItem('q') as HTMLInputElement | null)?.value.trim();
      if (!q) {
        e.preventDefault();
        location.href = '/lojas/';
      }
    }),
  );
};

/** data-track="evento" + data-track-<param>="valor" em qualquer link do site vira evento no clique. */
const medirLinks = (): void => {
  document.addEventListener('click', (e) => {
    const a = (e.target as Element).closest<HTMLAnchorElement>('a[data-track]');
    if (!a) return;
    const p: Record<string, string> = {};
    for (const [k, v] of Object.entries(a.dataset)) if (k.startsWith('track') && k !== 'track' && v) p[k.slice(5).toLowerCase()] = v;
    track(a.dataset.track!, p, true);
  });
};

/** Botão flutuante: abre o painel "Como podemos ajudar?"; sem JS, o mesmo link abre o WhatsApp direto. */
const fab = (): void => {
  const root = $('[data-fab]');
  const toggle = root && $<HTMLAnchorElement>('[data-fab-toggle]', root);
  const panel = root && $('[data-fab-panel]', root);
  const opts = panel && $('[data-fab-opts]', panel);
  if (!root || !toggle || !panel || !opts) return;
  const flows = $$<HTMLElement>('[data-fab-flow]', panel);
  const title = $('.fab__t', panel)!;
  let escolhida: HTMLElement | null = null;
  toggle.setAttribute('role', 'button');
  toggle.setAttribute('aria-haspopup', 'dialog');
  toggle.setAttribute('aria-controls', panel.id);
  toggle.setAttribute('aria-expanded', 'false');

  const passo = (key?: string): void => {
    opts.hidden = !!key;
    flows.forEach((f) => (f.hidden = f.dataset.fabFlow !== key));
  };
  const aberto = (): boolean => toggle.getAttribute('aria-expanded') === 'true';
  const abrir = (on: boolean, devolverFoco = true): void => {
    if (on === aberto()) return;
    panel.hidden = !on;
    toggle.setAttribute('aria-expanded', String(on));
    if (on) {
      passo();
      title.focus();
    } else if (devolverFoco) toggle.focus();
  };

  toggle.addEventListener('click', (e) => {
    e.preventDefault();
    abrir(!aberto());
  });
  toggle.addEventListener('keydown', (e) => {
    if (e.key === ' ') {
      e.preventDefault();
      abrir(!aberto());
    }
  });
  panel.addEventListener('click', (e) => {
    const t = e.target as Element;
    const opt = t.closest<HTMLButtonElement>('[data-fab-opt]');
    if (opt) {
      escolhida = opt;
      passo(opt.dataset.fabOpt);
      $<HTMLElement>(`[data-fab-flow="${opt.dataset.fabOpt}"] .fab__ft`, panel)?.focus();
    } else if (t.closest('[data-fab-back]')) {
      passo();
      (escolhida ?? title).focus();
    } else if (t.closest('[data-fab-close]')) abrir(false);
    // opção que abre o WhatsApp direto: o link segue normalmente e o painel fecha
    else if (t.closest('a.fab__opt')) abrir(false);
  });
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && aberto()) abrir(false);
  });
  // toque fora do painel fecha sem roubar o foco de onde a pessoa clicou
  document.addEventListener('click', (e) => {
    if (aberto() && !root.contains(e.target as Node)) abrir(false, false);
  });
};

export const initCore = (): void => {
  captureAttribution();
  header();
  notice();
  revealActiveChip();
  consent();
  prefill();
  cepForms();
  medirLinks();
  fab();
};
