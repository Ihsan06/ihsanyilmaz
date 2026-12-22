"use client";
import { useEffect, useRef } from "react";

// Hintergrund der Startseite: abstraktes Wasser – neun Wellenkaemme
// hintereinander, mit Lichtkante und feinen Echolinien, gerechnet auf der
// Grafikkarte (WebGL). Die Farbe folgt der Akzentfarbe der Website.
//
// Zwei Fassungen: der Startbereich und – mit „abschnitt“ – die Projekte:
// gespiegelt, leicht ansteigend, flacher und langsamer, mit mehr feinen Linien.
// Die startet erst, wenn man in ihre Naehe scrollt.
//
// Darunter liegt immer das Standbild (/wellen.jpg, globals.css .hero-photo):
// es steht sofort da und bleibt, wenn WebGL fehlt. Ist im System „Bewegung
// reduzieren“ eingestellt, steht das Wasser still. Gezeichnet wird mit hoechstens 30 Bildern je
// Sekunde und nur, solange der Abschnitt zu sehen und der Tab vorn ist.

const FS = `
precision highp float;
uniform vec2 r; uniform float t; uniform vec3 ak; uniform float v;   // v: 0 Startbereich, 1 Abschnitt
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
// Wellenlinie der Schicht i
float kamm(float x,float i,float z){
  float s=i*1.73; float w=1.-i*.055;
  return .085*sin(x*(1.25+.13*i)*w+s*2.1+z*(.10+.016*i))
       + .045*sin(x*(2.35-.09*i)+s*4.7-z*(.13+.010*i))
       + .018*sin(x*4.6+s*3.3+z*.21);
}
void main(){
  vec2 uv=gl_FragCoord.xy/r; vec2 p=(gl_FragCoord.xy-.5*r)/r.y; float px=1./r.y;
  vec2 q=vec2(mix(p.x,3.4-p.x*.82,v),p.y-p.x*.075*v);      // Abschnitt: gespiegelt und leicht ansteigend
  // Potenzen statt fester Farbanteile: so bleibt jeder Farbton er selbst, nur dunkler.
  vec3 hell=pow(ak,vec3(1.25))*.85; vec3 tief=pow(ak,vec3(1.8)); vec3 glanz=mix(ak,vec3(1.),.42);
  vec3 c=mix(vec3(.030,.050,.070),vec3(.034,.062,.086)+ak*.018,smoothstep(.55,-.05,uv.y-.35));
  c+=hell*.055*exp(-pow((uv.y-.60)*4.2,2.))*(.6+.4*sin(p.x*1.1+t*.04));
  for(float i=0.;i<9.;i++){
    float k=i/8.;                                   // 0 hinten, 1 vorn
    float y=mix(mix(.17,.40,v),-.50,pow(k,1.12))+kamm(q.x,i,t)*mix(.42,1.55,k*k*.8+k*.2)*(1.-.12*v);
    float d=y-q.y;                                  // Abstand unter dem Kamm
    if(d>-.02){
      vec3 oben=vec3(.018,.030,.040)+tief*mix(.202,.318,k);
      vec3 unten=mix(vec3(.018,.025,.028)+tief*.060,vec3(.012,.018,.022)+tief*.049,k);
      vec3 f=mix(oben,unten,pow(clamp(d/mix(.10,.34,k),0.,1.),.62));
      float li=pow(.5+.5*sin(q.x*(1.1+.12*i)-t*.09+i*1.9),2.2);
      f+=glanz*exp(-d/mix(.0022,.0050,k))*mix(.10,.42,k)*(.25+.75*li);
      f+=hell*exp(-d/mix(.018,.050,k))*mix(.10,.26,k)*(.35+.65*li);
      float ab=mix(.0105,.0260,k)*(1.+.35*v); float n=(d+.010*sin(q.x*3.2+i+t*.12)*k)/ab;
      f+=hell*(1.-smoothstep(0.,px*1.15/ab,abs(fract(n+.5)-.5)))*exp(-n*mix(.34,.20,v))*step(.6,n)*mix(.12,.36,k)*(.25+.75*li);
      c=mix(c,f,smoothstep(-px*1.2,px*1.2,d));
    }
  }
  c*=.84+.16*smoothstep(1.2,.2,length((uv-.5)*1.05));
  c+=(hash(gl_FragCoord.xy+t)-.5)*.010;             // gegen Farbstufen
  gl_FragColor=vec4(c,1.);
}`;

// Stufen aus dem Gestalter (start.tempo)
export const TEMPO: Record<string, number> = { still: 0, ruhig: 0.5, normal: 1, lebhaft: 1.9 };

const MAX_PIXEL = 1_800_000;   // mehr sieht man bei weichen Flaechen nicht
const ABSTAND = 1000 / 30;

const BLAU: [number, number, number] = [77 / 255, 163 / 255, 224 / 255];   // die gebaute Akzentfarbe

function akzent(el: HTMLElement): [number, number, number] {
  const m = getComputedStyle(el).getPropertyValue("--accent").trim().match(/^#([0-9a-f]{6})$/i);
  if (!m) return BLAU;
  const n = parseInt(m[1], 16);
  return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
}

export default function Wellen({ tempo = 1, aus = false, abschnitt = false }: { tempo?: number; aus?: boolean; abschnitt?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const lauf = useRef(tempo);
  useEffect(() => { lauf.current = tempo; window.dispatchEvent(new Event("aiy:gestaltung")); }, [tempo]);

  useEffect(() => {
    const cv = ref.current;
    if (!cv || aus) return;
    if (!abschnitt) return starten(cv, lauf, false);
    let ende: (() => void) | undefined;
    const nah = new IntersectionObserver(e => {
      if (!e.some(x => x.isIntersecting)) return;
      nah.disconnect(); ende = starten(cv, lauf, true);
    }, { rootMargin: "400px 0px" });
    nah.observe(cv);
    return () => { nah.disconnect(); ende?.(); };
  }, [aus, abschnitt]);

  return <canvas ref={ref} className="hero-wellen" aria-hidden="true" />;
}

function starten(cv: HTMLCanvasElement, lauf: { current: number }, abschnitt: boolean): (() => void) | undefined {
  let ruhe = window.matchMedia("(prefers-reduced-motion: reduce)").matches;   // dann nur ein Bild, keine Bewegung
  const art: WebGLContextAttributes = { alpha: false, antialias: false, powerPreference: "low-power" };
  let g = cv.getContext("webgl", { ...art, failIfMajorPerformanceCaveat: true }) as WebGLRenderingContext;
  if (!g) {
    // Ohne Grafikkarte rechnet der Prozessor: Im Startbereich genuegt das
    // Standbild. Ohne passendes Standbild wird genau ein Bild gezeichnet.
    if (!abschnitt && akzent(cv).join() === BLAU.join()) return;
    ruhe = true;
    g = cv.getContext("webgl", art) as WebGLRenderingContext;
    if (!g) return;
  }

  const schatten = (art: number, quelle: string) => {
    const s = g.createShader(art)!;
    g.shaderSource(s, quelle); g.compileShader(s);
    return s;
  };
  const prog = g.createProgram()!;
  g.attachShader(prog, schatten(g.VERTEX_SHADER, "attribute vec2 a; void main(){ gl_Position=vec4(a,0.,1.); }"));
  g.attachShader(prog, schatten(g.FRAGMENT_SHADER, FS));
  g.bindAttribLocation(prog, 0, "a");
  g.linkProgram(prog);
  if (!g.getProgramParameter(prog, g.LINK_STATUS)) return;   // dann bleibt das Standbild
  g.useProgram(prog);
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
  g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
  g.enableVertexAttribArray(0);
  g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
  const uR = g.getUniformLocation(prog, "r"), uT = g.getUniformLocation(prog, "t"), uA = g.getUniformLocation(prog, "ak");
  g.uniform1f(g.getUniformLocation(prog, "v"), abschnitt ? 1 : 0);

  let grenze = MAX_PIXEL, traege = 0;
  let raf = 0, zuletzt = 0, sichtbar = false, zeit = 75;      // 75 = der Moment des Standbilds
  const messen = () => {
    const b = cv.clientWidth, h = cv.clientHeight;
    if (!b || !h) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(grenze / (b * h)));
    cv.width = Math.round(b * dpr); cv.height = Math.round(h * dpr);
    g.viewport(0, 0, cv.width, cv.height);
    g.uniform2f(uR, cv.width, cv.height);
    g.uniform3f(uA, ...akzent(cv));
    zeichnen();
  };
  const zeichnen = () => { g.uniform1f(uT, zeit); g.drawArrays(g.TRIANGLES, 0, 3); };
  const bild = (jetzt: number) => {
    raf = requestAnimationFrame(bild);
    const dt = jetzt - zuletzt;
    if (dt < ABSTAND) return;
    zuletzt = jetzt;
    // Kommt das Geraet nicht nach: erst groeber rechnen, dann stehen lassen.
    traege = dt > 85 ? traege + 1 : Math.max(0, traege - 1);
    if (traege > 12) {
      traege = 0;
      if (grenze > 500_000) { grenze = 500_000; messen(); }
      else { ruhe = true; schalten(); return; }
    }
    zeit += Math.min(dt, 100) / 1000 * lauf.current;           // nach einer Pause kein Sprung
    zeichnen();
  };
  const schalten = () => {
    const an = sichtbar && !document.hidden && lauf.current > 0 && !ruhe;
    if (an && !raf) { zuletzt = performance.now(); raf = requestAnimationFrame(bild); }
    if (!an && raf) { cancelAnimationFrame(raf); raf = 0; }
  };

  messen();
  cv.classList.add("da");
  const groesse = new ResizeObserver(messen);
  groesse.observe(cv);
  const blick = new IntersectionObserver(e => { sichtbar = e[0].isIntersecting; schalten(); });
  blick.observe(cv);
  const farbe = () => { messen(); schalten(); };
  document.addEventListener("visibilitychange", schalten);
  window.addEventListener("aiy:gestaltung", farbe);             // Farbe im Gestalter geaendert
  return () => {
    cancelAnimationFrame(raf); groesse.disconnect(); blick.disconnect();
    document.removeEventListener("visibilitychange", schalten);
    window.removeEventListener("aiy:gestaltung", farbe);
  };
}
