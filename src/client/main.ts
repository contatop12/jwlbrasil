/** Entrada do JS: núcleo em todas as páginas + módulos sob demanda (data-modules no <script>). */
import { initCore } from './core.ts';

const loaders: Record<string, () => Promise<{ default: () => void }>> = {
  wave: () => import('./wave.ts'),
  mic3d: () => import('./mic3d.ts'),
  reveal: () => import('./reveal.ts'),
  filter: () => import('./filter.ts'),
  gallery: () => import('./gallery.ts'),
  video: () => import('./video.ts'),
  locator: () => import('./locator.ts'),
  form: () => import('./form.ts'),
  contato: () => import('./contato.ts'),
  print: () => import('./print.ts'),
};

initCore();
const mods = (document.querySelector<HTMLScriptElement>('script[data-modules]')?.dataset.modules ?? '').split(' ').filter(Boolean);
for (const m of mods) loaders[m]?.().then((mod) => mod.default()).catch((e: unknown) => console.error(`[jwl] módulo ${m}`, e));
