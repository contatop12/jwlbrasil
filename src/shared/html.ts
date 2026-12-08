/** Template tag com escape automático: só `Safe` passa sem escapar. */
export class Safe {
  readonly value: string;
  constructor(value: string) {
    this.value = value;
  }
  toString(): string {
    return this.value;
  }
}

const ESC: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (s: unknown): string => String(s ?? '').replace(/[&<>"']/g, (c) => ESC[c]!);

type Part = Safe | string | number | boolean | null | undefined | Part[];

const render = (v: Part): string => {
  if (v === null || v === undefined || v === false || v === true) return '';
  if (Array.isArray(v)) return v.map(render).join('');
  if (v instanceof Safe) return v.value;
  return esc(v);
};

export const html = (strings: TemplateStringsArray, ...values: Part[]): Safe => {
  let out = strings[0] ?? '';
  values.forEach((v, i) => {
    out += render(v) + (strings[i + 1] ?? '');
  });
  return new Safe(out);
};

export const raw = (s: string): Safe => new Safe(s);

/** Atributos opcionais: undefined/false some, true vira atributo vazio. */
export const attrs = (a: Record<string, string | number | boolean | undefined | null>): Safe =>
  new Safe(
    Object.entries(a)
      .filter(([, v]) => v !== undefined && v !== null && v !== false)
      .map(([k, v]) => (v === true ? ` ${k}` : ` ${k}="${esc(v)}"`))
      .join(''),
  );

export const slugify = (s: string): string =>
  s
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/** JSON seguro para <script type="application/ld+json">. */
export const jsonScript = (data: unknown): Safe => raw(JSON.stringify(data).replace(/</g, '\\u003c'));
