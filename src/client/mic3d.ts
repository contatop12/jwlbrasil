/**
 * Microfone 3D do topo da home, em WebGL2 puro (sem biblioteca, sem arquivo de modelo).
 * O microfone é uma superfície de revolução: o perfil abaixo vira malha no navegador.
 * Luz de estúdio analítica (softboxes), grade metálica procedural e reação à voz do visitante.
 */
import { $, reducedMotion } from './util.ts';
import { voice } from './signal.ts';

type Pt = [r: number, y: number];

/** Perfil do microfone (raio, altura) de baixo para cima, por material. */
const GRILLE_C = 1.86;
const GRILLE_R = 0.262;
const parts: { m: number; pts: Pt[] }[] = (() => {
  const grille: Pt[] = [];
  const a0 = -Math.acos(0.236 / GRILLE_R);
  for (let i = 0; i <= 56; i++) {
    const a = a0 + (Math.PI / 2 - a0) * (i / 56);
    grille.push([Math.max(0, GRILLE_R * Math.cos(a)), GRILLE_C + GRILLE_R * Math.sin(a)]);
  }
  const body: Pt[] = [];
  for (let i = 0; i <= 40; i++) {
    const t = i / 40;
    const y = 0.17 + t * (1.56 - 0.17);
    // cone suave com alargamento perto da grade
    const r = 0.124 + 0.046 * t + 0.035 * Math.pow(t, 6);
    body.push([r, y]);
  }
  return [
    { m: 4, pts: [[0, 0], [0.06, 0], [0.098, 0.004], [0.114, 0.016], [0.121, 0.04], [0.122, 0.14]] },
    { m: 2, pts: [[0.122, 0.14], [0.126, 0.146], [0.126, 0.164], [0.124, 0.17]] },
    { m: 0, pts: body },
    { m: 1, pts: [[0.205, 1.56], [0.212, 1.566], [0.215, 1.6], [0.212, 1.638], [0.207, 1.645]] },
    { m: 2, pts: [[0.207, 1.645], [0.224, 1.658], [0.233, 1.7], [0.236, 1.746]] },
    { m: 3, pts: grille },
  ];
})();
const HEIGHT = GRILLE_C + GRILLE_R;
const SEG = 120;

const buildMesh = (): { data: Float32Array; index: Uint16Array } => {
  const v: number[] = [];
  const idx: number[] = [];
  for (const part of parts) {
    const p = part.pts;
    const base = v.length / 9;
    let s = 0;
    for (let i = 0; i < p.length; i++) {
      const a = p[Math.max(0, i - 1)]!;
      const b = p[Math.min(p.length - 1, i + 1)]!;
      const dr = b[0] - a[0];
      const dy = b[1] - a[1];
      const l = Math.hypot(dr, dy) || 1;
      const nr = dy / l;
      const ny = -dr / l;
      if (i > 0) s += Math.hypot(p[i]![0] - p[i - 1]![0], p[i]![1] - p[i - 1]![1]);
      for (let j = 0; j <= SEG; j++) {
        const u = j / SEG;
        const th = u * Math.PI * 2;
        const c = Math.cos(th);
        const si = Math.sin(th);
        v.push(p[i]![0] * c, p[i]![1], p[i]![0] * si, nr * c, ny, nr * si, u, s, part.m);
      }
    }
    for (let i = 0; i < p.length - 1; i++) {
      for (let j = 0; j < SEG; j++) {
        const a = base + i * (SEG + 1) + j;
        const b = a + SEG + 1;
        idx.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
  }
  return { data: new Float32Array(v), index: new Uint16Array(idx) };
};

const VS = `#version 300 es
in vec3 aPos;in vec3 aNor;in vec2 aUv;in float aMat;
uniform mat4 uModel;uniform mat4 uVP;
out vec3 vPos;out vec3 vNor;out vec3 vObj;out vec3 vObjN;out vec2 vUv;flat out int vMat;
void main(){vec4 w=uModel*vec4(aPos,1.);vPos=w.xyz;vNor=mat3(uModel)*aNor;vObj=aPos;vObjN=aNor;vUv=aUv;vMat=int(aMat+.5);gl_Position=uVP*w;}`;

const FS = `#version 300 es
precision highp float;
in vec3 vPos;in vec3 vNor;in vec3 vObj;in vec3 vObjN;in vec2 vUv;flat in int vMat;
uniform vec3 uCam;uniform float uLevel;uniform float uGlow;uniform sampler2D uLogo;
out vec4 o;
const vec3 L1=normalize(vec3(-.6,.75,.55)),L2=normalize(vec3(.95,.18,-.3)),L3=normalize(vec3(.15,1.,.1)),L4=normalize(vec3(-.85,-.25,.45));
const vec3 C1=vec3(2.3),C2=vec3(3.1,.5,.36),C3=vec3(1.),C4=vec3(.55,.3,.08);
float lobe(vec3 r,vec3 l,float s,float ro){float w=s+ro;return smoothstep(1.-w,1.-w*.2,dot(r,l))*(s/w);}
vec3 env(vec3 r,float ro){
  vec3 c=vec3(.014,.012,.012)+vec3(.09)*smoothstep(-.1,1.,r.y)+vec3(.06,.012,.008)*max(r.x,0.);
  return c+C1*lobe(r,L1,.12,ro)+C2*lobe(r,L2,.16,ro)+C3*lobe(r,L3,.05,ro)+C4*lobe(r,L4,.3,ro);
}
vec3 dif(vec3 n){return vec3(.035)+C1*.33*max(dot(n,L1),0.)+C2*.22*max(dot(n,L2),0.)+C3*.2*max(dot(n,L3),0.)+C4*.4*max(dot(n,L4),0.);}
float lines(float x,float w){float d=abs(fract(x)-.5);float f=fwidth(x);return smoothstep(.5-w-f,.5-w+f,d);}
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){
  vec3 n=normalize(vNor);vec3 v=normalize(uCam-vPos);
  vec3 r=reflect(-v,n);float nv=clamp(dot(n,v),0.,1.);float fr=pow(1.-nv,5.);
  float F=.04+.96*fr;
  vec3 rim=vec3(1.,.22,.14)*pow(1.-nv,3.)*max(dot(n,L2),0.)*.9;
  vec3 col;
  if(vMat==0){
    vec3 base=vec3(.017,.018,.02);
    float seam=1.-smoothstep(.0015,.004,abs(vObj.y-.5));
    vec3 nn=normalize(n+vec3(0.,seam*.6,0.));
    col=base*dif(nn)+env(reflect(-v,nn),.2)*F+rim*.45;
    col*=1.-seam*.55;
    vec4 L=vec4(0.);
    vec2 t=vec2((.35-vUv.x)/.2,(vObj.y-1.3)/.11);
    if(t.x>0.&&t.x<1.&&t.y>0.&&t.y<1.)L=texture(uLogo,vec2(t.x,(1.-t.y)*.5));
    vec2 t2=vec2((.86-vUv.x)/.22,(vObj.y-.95)/.09);
    if(t2.x>0.&&t2.x<1.&&t2.y>0.&&t2.y<1.)L=texture(uLogo,vec2(t2.x,.5+(1.-t2.y)*.5));
    col=mix(col,L.rgb*(dif(n)*.55+.06)+env(r,.25)*F,L.a);
    vec2 d=vec2((vUv.x-.25)*6.2832*.165,vObj.y-1.06);
    float led=1.-smoothstep(.011,.016,length(d));
    col=mix(col,vec3(.02,.06,.03),led*.6)+led*vec3(.15,1.,.35)*(.25+3.*uLevel);
    vec2 sw=vec2((vUv.x-.25)*6.2832*.152,vObj.y-.8);
    float slot=1.-smoothstep(0.,.003,max(abs(sw.x)-.016,abs(sw.y)-.05));
    float knob=1.-smoothstep(0.,.003,max(abs(sw.x)-.011,abs(sw.y-.022)-.018));
    col=mix(col,vec3(.004),slot*.9);
    col=mix(col,vec3(.75,.76,.8)*env(r,.12)+vec3(.05),knob);
  }else if(vMat==1){
    vec3 base=vec3(.9,.11,.07);
    col=base*env(r,.1)+base*dif(n)*.25;
  }else if(vMat==2){
    vec3 base=vec3(.86,.87,.9);
    col=base*env(r,.05)+base*dif(n)*.1;
  }else if(vMat==3){
    float a=vUv.x*72.+vUv.y*43.,b=vUv.x*72.-vUv.y*43.;
    float w1=max(lines(a,.13),lines(b,.13));
    vec3 q=vObj-vec3(0.,${GRILLE_C.toFixed(3)},0.);
    float w2=max(lines((q.x+q.z)*30.,.13),lines((q.x-q.z)*30.,.13));
    float wire=mix(w1,w2,smoothstep(.7,.92,normalize(vObjN).y));
    vec3 silver=vec3(.82,.83,.86);
    vec3 wc=silver*env(r,.16)+silver*dif(n)*.18;
    vec3 hole=vec3(.012,.011,.011)+silver*dif(n)*.012+vec3(1.,.13,.07)*uGlow*(.45+.55*nv);
    col=mix(hole,wc,wire*.92);
  }else{
    vec3 base=vec3(.55,.045,.03);
    col=base*dif(n)+env(r,.14)*F+rim*.4;
  }
  o=vec4(pow(aces(col*1.05),vec3(1./2.2)),1.);
}`;

/* ---------- matrizes 4x4 (coluna principal) ---------- */
type M = Float32Array;
const mul = (a: M, b: M): M => {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++)
    for (let r = 0; r < 4; r++) {
      let s = 0;
      for (let k = 0; k < 4; k++) s += a[k * 4 + r]! * b[c * 4 + k]!;
      o[c * 4 + r] = s;
    }
  return o;
};
const ident = (): M => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
const tr = (x: number, y: number, z: number): M => {
  const m = ident();
  m[12] = x;
  m[13] = y;
  m[14] = z;
  return m;
};
const sc = (s: number): M => new Float32Array([s, 0, 0, 0, 0, s, 0, 0, 0, 0, s, 0, 0, 0, 0, 1]);
const rx = (a: number): M => {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]);
};
const ry = (a: number): M => {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]);
};
const rz = (a: number): M => {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
};
const persp = (fovy: number, asp: number, n: number, f: number): M => {
  const t = 1 / Math.tan(fovy / 2);
  return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, (2 * f * n) / (n - f), 0]);
};

/** Logo "JWL" impresso no corpo: textura desenhada num canvas com a fonte do site. */
const logoTexture = (gl: WebGL2RenderingContext): WebGLTexture | null => {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const x = c.getContext('2d');
  if (!x) return null;
  x.fillStyle = '#fff';
  x.font = '900 150px Archivo, Arial, sans-serif';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText('JWL', 256, 112);
  x.fillStyle = '#e02b20';
  x.fillRect(128, 196, 256, 22);
  x.fillStyle = '#d8dade';
  x.font = '700 84px Archivo, Arial, sans-serif';
  x.fillText('JWL BRASIL', 256, 384);
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return t;
};

const compile = (gl: WebGL2RenderingContext, type: number, src: string): WebGLShader | null => {
  const s = gl.createShader(type);
  if (!s) return null;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    console.error('[jwl] shader', gl.getShaderInfoLog(s));
    return null;
  }
  return s;
};

export default (): void => {
  const box = $('[data-mic3d]');
  const canvas = $<HTMLCanvasElement>('canvas', box ?? undefined);
  if (!box || !canvas) return;
  const hero = box.closest('section') ?? box;

  const fallback = (): void => {
    const tpl = $<HTMLTemplateElement>('template', box);
    if (tpl) box.replaceChildren(tpl.content.cloneNode(true));
    box.classList.add('is-fallback');
  };

  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'low-power' });
  if (!gl) return fallback();
  const vs = compile(gl, gl.VERTEX_SHADER, VS);
  const fs = compile(gl, gl.FRAGMENT_SHADER, FS);
  const prog = gl.createProgram();
  if (!vs || !fs || !prog) return fallback();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return fallback();
  gl.useProgram(prog);

  const { data, index } = buildMesh();
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW);
  const attr = (name: string, size: number, off: number): void => {
    const l = gl.getAttribLocation(prog, name);
    if (l < 0) return;
    gl.enableVertexAttribArray(l);
    gl.vertexAttribPointer(l, size, gl.FLOAT, false, 36, off * 4);
  };
  attr('aPos', 3, 0);
  attr('aNor', 3, 3);
  attr('aUv', 2, 6);
  attr('aMat', 1, 8);
  const U = (n: string): WebGLUniformLocation | null => gl.getUniformLocation(prog, n);
  const uModel = U('uModel');
  const uVP = U('uVP');
  const uCam = U('uCam');
  const uLevel = U('uLevel');
  const uGlow = U('uGlow');
  gl.uniform1i(U('uLogo'), 0);
  gl.activeTexture(gl.TEXTURE0);
  let logo = logoTexture(gl);
  // a fonte do site pode chegar depois: redesenha o logo quando estiver pronta
  document.fonts?.ready.then(() => {
    const t = logoTexture(gl);
    if (!t) return;
    if (logo) gl.deleteTexture(logo);
    logo = t;
    kick();
  });
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.CULL_FACE);
  gl.clearColor(0, 0, 0, 0);

  let w = 1;
  let h = 1;
  const resize = (): void => {
    const dpr = Math.min(devicePixelRatio || 1, 1.75);
    w = Math.max(1, canvas.clientWidth);
    h = Math.max(1, canvas.clientHeight);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
  };
  resize();

  const still = reducedMotion();
  // estado da animação
  let spin = still ? 0.35 : 0.9;
  let spinVel = 0;
  let tiltX = 0;
  let tiltZ = 0;
  let tx = 0;
  let tz = 0;
  let glow = 0;
  let born = -1;
  let last = 0;

  hero.addEventListener('pointermove', (e) => {
    const r = hero.getBoundingClientRect();
    tx = ((e.clientY - r.top) / r.height - 0.5) * 0.35;
    tz = ((e.clientX - r.left) / r.width - 0.5) * -0.3;
    kick();
  });
  hero.addEventListener('pointerleave', () => {
    tx = 0;
    tz = 0;
  });
  // arrastar para girar
  let dragX: number | null = null;
  canvas.addEventListener('pointerdown', (e) => {
    dragX = e.clientX;
    canvas.setPointerCapture(e.pointerId);
    canvas.classList.add('is-drag');
  });
  canvas.addEventListener('pointermove', (e) => {
    if (dragX === null) return;
    const dx = e.clientX - dragX;
    dragX = e.clientX;
    spin += dx * 0.012;
    spinVel = dx * 0.6;
    kick();
  });
  const end = (): void => {
    dragX = null;
    canvas.classList.remove('is-drag');
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);

  const draw = (t: number): boolean => {
    const dt = Math.min(0.05, last ? (t - last) / 1000 : 0.016);
    last = t;
    if (born < 0) born = t;
    const age = still ? 1 : Math.min(1, (t - born) / 1400);
    const ease = 1 - Math.pow(1 - age, 3);

    spinVel *= Math.pow(0.04, dt);
    const idle = still ? 0 : 0.32;
    spin += (idle + spinVel) * dt;
    tiltX += (tx - tiltX) * Math.min(1, dt * 4);
    tiltZ += (tz - tiltZ) * Math.min(1, dt * 4);
    glow += ((voice.on ? voice.level : 0) - glow) * Math.min(1, dt * 14);

    const hr = hero.getBoundingClientRect();
    const scroll = Math.min(1, Math.max(0, -hr.top / Math.max(1, hr.height)));
    const float = still ? 0 : Math.sin(t * 0.0009) * 0.05;
    const s = (0.84 + 0.16 * ease) * (1 + glow * 0.035);

    const asp = w / h;
    const fov = (28 * Math.PI) / 180;
    const dist = Math.max(1.32 / Math.tan(fov / 2), 0.95 / Math.tan(fov / 2) / asp);
    const vp = mul(persp(fov, asp, 0.1, 40), tr(0, 0, -dist));
    let m = tr(0, -HEIGHT / 2, 0);
    m = mul(sc(s), m);
    m = mul(ry(spin + (1 - ease) * 2.4 + scroll * 1.2), m);
    m = mul(rz(0.42 + tiltZ + scroll * 0.25), m);
    m = mul(rx(0.12 + tiltX + scroll * 0.35), m);
    m = mul(tr(0, float - scroll * 0.6, 0), m);

    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(uModel, false, m);
    gl.uniformMatrix4fv(uVP, false, vp);
    gl.uniform3f(uCam, 0, 0, dist);
    gl.uniform1f(uLevel, voice.on ? voice.level : 0);
    gl.uniform1f(uGlow, glow);
    gl.bindTexture(gl.TEXTURE_2D, logo);
    gl.drawElements(gl.TRIANGLES, index.length, gl.UNSIGNED_SHORT, 0);
    if (!box.classList.contains('is-ready')) box.classList.add('is-ready');
    // continua animando enquanto houver movimento
    return !still || age < 1 || Math.abs(spinVel) > 0.01 || Math.abs(tx - tiltX) + Math.abs(tz - tiltZ) > 0.002 || voice.on || glow > 0.01;
  };

  let visible = true;
  let raf = 0;
  const frame = (t: number): void => {
    const more = draw(t);
    raf = more && visible && !document.hidden ? requestAnimationFrame(frame) : 0;
    if (!raf) last = 0;
  };
  function kick(): void {
    if (!raf && visible && !document.hidden) raf = requestAnimationFrame(frame);
  }
  new ResizeObserver(() => {
    resize();
    kick();
  }).observe(canvas);
  new IntersectionObserver(([e]) => {
    visible = Boolean(e?.isIntersecting);
    if (visible) kick();
  }).observe(canvas);
  document.addEventListener('visibilitychange', kick);
  addEventListener('scroll', kick, { passive: true });
  // o teste de voz (wave.ts) avisa quando liga e desliga
  addEventListener('jwl:voice', kick);
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    cancelAnimationFrame(raf);
    fallback();
  });
  kick();
};
