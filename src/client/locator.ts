/**
 * Buscador de lojas: CEP (ViaCEP + proximidade), texto livre, localização do aparelho ou estado.
 * Sem chave de API de mapas: as distâncias saem das coordenadas das lojas.
 */
import { $, $$, escapeHtml as e, norm } from './util.ts';

type Row = [slug: string, name: string, address: string, district: string, city: string, uf: string, cep: string, phone: string, digits: string, lat: number, lng: number];
interface Hit {
  r: Row;
  km?: number;
}

const UF: Record<string, string> = {
  AC: 'Acre', AL: 'Alagoas', AP: 'Amapá', AM: 'Amazonas', BA: 'Bahia', CE: 'Ceará', DF: 'Distrito Federal', ES: 'Espírito Santo', GO: 'Goiás', MA: 'Maranhão',
  MT: 'Mato Grosso', MS: 'Mato Grosso do Sul', MG: 'Minas Gerais', PA: 'Pará', PB: 'Paraíba', PR: 'Paraná', PE: 'Pernambuco', PI: 'Piauí', RJ: 'Rio de Janeiro',
  RN: 'Rio Grande do Norte', RS: 'Rio Grande do Sul', RO: 'Rondônia', RR: 'Roraima', SC: 'Santa Catarina', SP: 'São Paulo', SE: 'Sergipe', TO: 'Tocantins',
};

const km = (a: [number, number], b: [number, number]): number => {
  const r = (x: number): number => (x * Math.PI) / 180;
  const h = Math.sin(r(b[0] - a[0]) / 2) ** 2 + Math.cos(r(a[0])) * Math.cos(r(b[0])) * Math.sin(r(b[1] - a[1]) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
};
const ICON_PHONE = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1l-2.3 2.2Z" fill="currentColor"/></svg>';
const ICON_PIN = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12Z" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="10" r="2.6" fill="currentColor"/></svg>';

export default async (): Promise<void> => {
  const root = $('[data-locator]');
  if (!root) return;
  const form = $<HTMLFormElement>('[data-locator-form]', root)!;
  const q = $<HTMLInputElement>('[data-locator-q]', root)!;
  const ufSel = $<HTMLSelectElement>('[data-locator-uf]', root)!;
  const geoBtn = $<HTMLButtonElement>('[data-locator-geo]', root)!;
  const status = $('[data-locator-status]', root)!;
  const list = $('[data-locator-list]', root)!;
  const map = $<SVGSVGElement>('#mapa-lojas');

  status.textContent = 'Carregando lojas…';
  const rows = (await fetch(root.dataset.src!).then((r) => r.json())) as Row[];
  const dots = map ? $$<SVGCircleElement>('.brmap__dots circle', map) : [];
  const dotOf = new Map<string, SVGCircleElement>();
  rows.filter((r) => r[9] !== 0).forEach((r, i) => dots[i] && dotOf.set(r[0], dots[i]!));
  status.textContent = `${rows.length} lojas. Busque pelo CEP, cidade, nome da loja ou escolha um estado.`;

  // Busca sem loja (nenhum resultado, ou CEP de cidade sem revenda): oferece pedir indicação à JWL,
  // por WhatsApp/e-mail com a cidade já na mensagem (modo atual) ou pelo formulário (FORMULARIOS_CONTATO).
  const indica = $('[data-indica]', root);
  const indicaBox = indica && $('#indica-form', indica);
  const indicaBtn = indica && $<HTMLButtonElement>('[data-indica-open]', indica);
  const offer = (on: boolean, pre: { cidade?: string; uf?: string } = {}): void => {
    if (!indica) return;
    if (!indicaBox) {
      indica.hidden = !on;
      if (!on) return;
      const lugar = [pre.cidade, pre.uf].filter(Boolean).join('/');
      $$<HTMLAnchorElement>('a[data-msg]', indica).forEach((a) => (a.href = a.dataset.base! + encodeURIComponent(a.dataset.msg!.replace('{lugar}', lugar))));
      return;
    }
    // quem já abriu o formulário não perde o que digitou numa nova busca
    if (!on && indicaBox.hidden) return void (indica.hidden = true);
    indica.hidden = false;
    const set = (name: string, v?: string): void => {
      const el = $<HTMLInputElement | HTMLSelectElement>(`[name=${name}]`, indicaBox);
      if (el && v && !el.value) el.value = v;
    };
    set('cidade', pre.cidade);
    set('uf', pre.uf);
  };
  indicaBtn?.addEventListener('click', () => {
    const open = indicaBox!.hidden;
    indicaBox!.hidden = !open;
    indicaBtn.setAttribute('aria-expanded', String(open));
    if (open) $<HTMLInputElement>('input:not([type=hidden]):not([tabindex="-1"]), select', indicaBox!)?.focus();
  });

  const render = (hits: Hit[], msg: string, semLoja?: { cidade?: string; uf?: string }): void => {
    offer(!!semLoja, semLoja);
    status.textContent = msg;
    list.innerHTML = hits
      .slice(0, 60)
      .map(({ r, km: d }) => {
        const maps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${r[1]}, ${r[2]}, ${r[4]} - ${r[5]}`)}`;
        return `<li class="store"><h3 class="store__name"><a href="/lojas/${e(r[0])}/">${e(r[1])}</a>${d !== undefined ? ` <span class="store__km">${d < 1 ? '&lt;1' : Math.round(d)} km</span>` : ''}</h3><address class="store__addr">${e(r[2])}${r[3] ? `, ${e(r[3])}` : ''}<br>${e(r[4])}/${e(r[5])}${r[6] ? ` — CEP ${e(r[6])}` : ''}</address><p class="store__acts">${r[7] ? `<a href="tel:+55${e(r[8])}">${ICON_PHONE}${e(r[7])}</a>` : ''}<a href="${maps}" target="_blank" rel="noopener">${ICON_PIN}Ver rota</a></p></li>`;
      })
      .join('');
    map?.classList.toggle('brmap--results', hits.length > 0);
    dots.forEach((c) => c.classList.remove('hit'));
    hits.slice(0, 60).forEach(({ r }) => dotOf.get(r[0])?.classList.add('hit'));
  };

  const near = (origin: [number, number], n = 12): Hit[] =>
    rows
      .filter((r) => r[9] !== 0)
      .map((r) => ({ r, km: km(origin, [r[9], r[10]]) }))
      .sort((a, b) => a.km - b.km)
      .slice(0, n);

  const byCep = async (cep: string): Promise<void> => {
    status.textContent = 'Procurando o CEP…';
    let city = '';
    let uf = '';
    try {
      const d = (await fetch(`https://viacep.com.br/ws/${cep}/json/`).then((r) => r.json())) as { localidade?: string; uf?: string; erro?: boolean };
      if (!d.erro) {
        city = d.localidade ?? '';
        uf = d.uf ?? '';
      }
    } catch {
      /* sem rede para o ViaCEP: segue só com a proximidade numérica do CEP */
    }
    const n = Number(cep);
    // CEPs são sequenciais por região: as lojas com CEP mais próximo dão uma boa âncora geográfica
    const anchors = rows
      .filter((r) => r[9] !== 0 && r[6] && (!uf || r[5] === uf))
      .sort((a, b) => Math.abs(Number(a[6].replace(/\D/g, '')) - n) - Math.abs(Number(b[6].replace(/\D/g, '')) - n))
      .slice(0, 3);
    const inCity = city ? rows.filter((r) => norm(r[4]) === norm(city) && r[5] === uf) : [];
    const ref = (inCity.filter((r) => r[9] !== 0).length ? inCity.filter((r) => r[9] !== 0) : anchors).slice(0, 6);
    if (!ref.length) return render([], `Não encontramos lojas para o CEP ${cep}. Tente o nome da cidade ou escolha o estado.`, { cidade: city, uf });
    const origin: [number, number] = [ref.reduce((s, r) => s + r[9], 0) / ref.length, ref.reduce((s, r) => s + r[10], 0) / ref.length];
    const hits = near(origin, Math.max(12, inCity.length));
    const where = city ? `${city}/${uf}` : `CEP ${cep}`;
    render(hits, inCity.length ? `${inCity.length} ${inCity.length === 1 ? 'loja' : 'lojas'} em ${where} e as mais próximas, por distância aproximada.` : `Nenhuma loja em ${where}. Estas são as mais próximas.`, inCity.length ? undefined : { cidade: city, uf });
  };

  const byText = (term: string): void => {
    const t = norm(term);
    const ufHit = Object.entries(UF).find(([k, v]) => norm(v) === t || k.toLowerCase() === t)?.[0];
    if (ufHit) return byUf(ufHit);
    const words = t.split(/\s+/);
    const hits = rows.filter((r) => {
      const hay = norm(`${r[1]} ${r[2]} ${r[3]} ${r[4]} ${UF[r[5]] ?? ''} ${r[5]}`);
      return words.every((w) => hay.includes(w));
    });
    hits.sort((a, b) => Number(norm(b[4]) === t) - Number(norm(a[4]) === t) || a[4].localeCompare(b[4]) || a[1].localeCompare(b[1]));
    render(hits.map((r) => ({ r })), hits.length ? `${hits.length} ${hits.length === 1 ? 'loja encontrada' : 'lojas encontradas'} para “${term}”.` : `Nenhuma loja para “${term}”. Tente o CEP, a cidade ou escolha o estado.`, hits.length ? undefined : {});
  };

  const byUf = (uf: string): void => {
    ufSel.value = uf;
    const hits = rows.filter((r) => r[5] === uf).sort((a, b) => a[4].localeCompare(b[4]) || a[1].localeCompare(b[1]));
    render(hits.map((r) => ({ r })), `${hits.length} ${hits.length === 1 ? 'loja' : 'lojas'} em ${UF[uf] ?? uf}.`);
  };

  const run = (value: string): void => {
    const v = value.trim();
    if (!v) return;
    const digits = v.replace(/\D/g, '');
    if (digits.length === 8 && /^[\d\s.-]+$/.test(v)) void byCep(digits);
    else byText(v);
  };

  form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    ufSel.value = '';
    const u = new URL(location.href);
    u.searchParams.set('q', q.value.trim());
    history.replaceState(null, '', u);
    run(q.value);
  });
  ufSel.addEventListener('change', () => (ufSel.value ? byUf(ufSel.value) : render([], `${rows.length} lojas. Busque pelo CEP, cidade ou escolha um estado.`)));
  geoBtn.addEventListener('click', () => {
    if (!navigator.geolocation) return void (status.textContent = 'Seu navegador não informa a localização. Busque pelo CEP.');
    status.textContent = 'Obtendo sua localização…';
    navigator.geolocation.getCurrentPosition(
      (p) => render(near([p.coords.latitude, p.coords.longitude]), 'As 12 lojas mais próximas de você, por distância em linha reta.'),
      () => (status.textContent = 'Não foi possível obter a localização. Busque pelo CEP ou cidade.'),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 },
    );
  });
  // no buscador, clicar num estado do mapa filtra aqui mesmo em vez de abrir a página do estado
  map?.addEventListener('click', (ev) => {
    const a = (ev.target as Element).closest('a');
    const uf = a?.querySelector('[data-uf]')?.getAttribute('data-uf');
    if (a && uf) {
      ev.preventDefault();
      byUf(uf);
      list.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });

  const initial = new URLSearchParams(location.search).get('q');
  if (initial) {
    q.value = initial;
    run(initial);
  }
};
