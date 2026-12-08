import { $, $$, revealActiveChip, store } from './util.ts';
import { captureAttribution } from './attribution.ts';

const GTAG = 'GT-P84MMDT';

const loadAnalytics = (): void => {
  if ((window as unknown as { __gtag?: boolean }).__gtag) return;
  (window as unknown as { __gtag?: boolean }).__gtag = true;
  const w = window as unknown as { dataLayer: unknown[]; gtag: (...a: unknown[]) => void };
  w.dataLayer = w.dataLayer || [];
  w.gtag = function gtag() {
    // eslint-disable-next-line prefer-rest-params
    w.dataLayer.push(arguments);
  };
  w.gtag('js', new Date());
  w.gtag('config', GTAG, { anonymize_ip: true });
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${GTAG}`;
  document.head.append(s);
};

const consent = (): void => {
  const box = $('[data-consent]');
  if (!box) return;
  const choice = store.get('jwl-consent');
  if (choice === 'yes') {
    // carrega depois da primeira interação para não pesar no carregamento
    const go = (): void => loadAnalytics();
    ['pointerdown', 'keydown', 'scroll'].forEach((e) => addEventListener(e, go, { once: true, passive: true }));
    setTimeout(go, 6000);
  } else if (choice !== 'no') {
    setTimeout(() => (box.hidden = false), 1200);
  }
  $('[data-consent-yes]', box)?.addEventListener('click', () => {
    store.set('jwl-consent', 'yes');
    box.hidden = true;
    loadAnalytics();
  });
  $('[data-consent-no]', box)?.addEventListener('click', () => {
    store.set('jwl-consent', 'no');
    box.hidden = true;
  });
  $$('[data-consent-open]').forEach((b) => b.addEventListener('click', () => (box.hidden = false)));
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

export const initCore = (): void => {
  captureAttribution();
  header();
  notice();
  revealActiveChip();
  consent();
  prefill();
  cepForms();
};
