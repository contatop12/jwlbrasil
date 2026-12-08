/**
 * Onda sonora do topo da home. Em repouso, um sinal sintético que responde ao ponteiro;
 * com "Teste com a sua voz", desenha a forma de onda real do microfone (Web Audio, nada sai do navegador).
 */
import { $, reducedMotion } from './util.ts';
import { setVoice, voice } from './signal.ts';

export default (): void => {
  const canvas = $<HTMLCanvasElement>('[data-wave]');
  const wrap = $('[data-wave-wrap]');
  const btn = $<HTMLButtonElement>('[data-voice]');
  const label = $('[data-voice-label]');
  const note = $('[data-voice-note]');
  if (!canvas || !wrap) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let w = 0;
  let h = 0;
  let dpr = 1;
  const resize = (): void => {
    dpr = Math.min(2, devicePixelRatio || 1);
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  // redimensionar o canvas apaga o desenho: sem loop ativo (movimento reduzido), repinta a onda estática
  new ResizeObserver(() => {
    resize();
    if (!raf && !analyser) drawSynthetic(1200);
  }).observe(canvas);

  // ponteiro: a onda "acorda" perto de onde o cursor passa
  let px = -1;
  let energy = 0;
  wrap.closest('section')?.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    px = (e.clientX - r.left) / r.width;
    energy = Math.min(1, energy + 0.08);
  });

  let analyser: AnalyserNode | null = null;
  let stream: MediaStream | null = null;
  let audioCtx: AudioContext | null = null;
  let buf: Uint8Array<ArrayBuffer> | null = null;
  let level = 0;

  const drawSynthetic = (t: number): void => {
    const mid = h * 0.55;
    energy *= 0.985;
    const layers = [
      { a: 0.2, f: 1.6, s: 0.0009, c: 'rgba(255,255,255,.16)', lw: 1 },
      { a: 0.32, f: 2.4, s: 0.0013, c: 'rgba(255,255,255,.28)', lw: 1.2 },
      { a: 0.46, f: 3.1, s: 0.0017, c: '#E02B20', lw: 2.2 },
    ];
    for (const L of layers) {
      ctx.beginPath();
      for (let x = 0; x <= w; x += 3) {
        const u = x / w;
        const env = Math.sin(Math.PI * u) ** 1.4;
        const near = px >= 0 ? Math.exp(-((u - px) ** 2) / 0.012) * energy : 0;
        const amp = h * L.a * env * (0.35 + 0.65 * near + 0.18 * Math.sin(t * 0.0006 + u * 9));
        const y = mid + amp * Math.sin(u * Math.PI * 2 * L.f * 3 + t * L.s * 2) * Math.cos(u * 17 + t * L.s);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = L.c;
      ctx.lineWidth = L.lw;
      ctx.stroke();
    }
  };

  const drawVoice = (): void => {
    if (!analyser || !buf) return;
    analyser.getByteTimeDomainData(buf);
    const mid = h * 0.55;
    let sum = 0;
    ctx.beginPath();
    const n = buf.length;
    for (let i = 0; i < n; i++) {
      const v = (buf[i]! - 128) / 128;
      sum += v * v;
      const x = (i / (n - 1)) * w;
      const env = Math.sin((Math.PI * i) / (n - 1)) ** 0.6;
      const y = mid + v * h * 1.6 * env;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    const rms = Math.sqrt(sum / n);
    level = Math.max(rms * 4, level * 0.92);
    voice.level = Math.min(1, level);
    ctx.strokeStyle = '#E02B20';
    ctx.lineWidth = 2.4;
    ctx.shadowColor = 'rgba(224,43,32,.6)';
    ctx.shadowBlur = 12;
    ctx.stroke();
    ctx.shadowBlur = 0;
    // medidor de nível (estilo VU) no canto
    const segs = 18;
    const lit = Math.round(Math.min(1, level) * segs);
    for (let i = 0; i < segs; i++) {
      ctx.fillStyle = i < lit ? (i > segs - 3 ? '#E02B20' : i > segs - 7 ? '#FFB000' : '#2FBF5B') : 'rgba(255,255,255,.12)';
      ctx.fillRect(w - 24 - (segs - i) * 9, 14, 6, 10);
    }
  };

  let visible = true;
  let raf = 0;
  const frame = (t: number): void => {
    ctx.clearRect(0, 0, w, h);
    if (analyser) drawVoice();
    else drawSynthetic(t);
    // com o teste de voz ligado o laço continua mesmo fora da tela: o microfone 3D depende do nível
    raf = (visible || analyser) && !document.hidden ? requestAnimationFrame(frame) : 0;
  };
  const start = (): void => {
    if (!raf) raf = requestAnimationFrame(frame);
  };

  if (reducedMotion()) {
    drawSynthetic(1200);
  } else {
    new IntersectionObserver(([e]) => {
      visible = Boolean(e?.isIntersecting);
      if (visible) start();
    }).observe(canvas);
    document.addEventListener('visibilitychange', () => !document.hidden && visible && start());
    start();
  }

  const stop = (): void => {
    stream?.getTracks().forEach((tr) => tr.stop());
    audioCtx?.close().catch(() => undefined);
    stream = null;
    audioCtx = null;
    analyser = null;
    setVoice(false);
    btn?.setAttribute('aria-pressed', 'false');
    if (label) label.textContent = 'Teste com a sua voz';
    if (reducedMotion()) {
      ctx.clearRect(0, 0, w, h);
      drawSynthetic(1200);
    }
  };

  btn?.addEventListener('click', async () => {
    if (analyser) return stop();
    if (!navigator.mediaDevices?.getUserMedia) {
      if (note) note.textContent = 'Seu navegador não permite usar o microfone nesta página.';
      return;
    }
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      audioCtx = new AudioContext();
      const src = audioCtx.createMediaStreamSource(stream);
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 2048;
      buf = new Uint8Array(analyser.fftSize);
      src.connect(analyser);
      setVoice(true);
      btn.setAttribute('aria-pressed', 'true');
      if (label) label.textContent = 'Parar o teste';
      if (note) note.textContent = 'Fale, cante ou bata palmas. O áudio fica só no seu aparelho.';
      start();
      if (reducedMotion()) {
        const loop = (): void => {
          if (!analyser) return;
          ctx.clearRect(0, 0, w, h);
          drawVoice();
          requestAnimationFrame(loop);
        };
        loop();
      }
    } catch {
      if (note) note.textContent = 'Sem acesso ao microfone. Libere a permissão no navegador para fazer o teste.';
      stop();
    }
  });
  addEventListener('pagehide', stop);
};
