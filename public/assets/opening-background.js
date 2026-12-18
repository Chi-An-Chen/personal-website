import { createPleats } from './opening-glass.js?v=25';

// The shape is seeded by 53 weekly totals in Chi-An's public contribution
// graphic, frozen with the artwork. No live requests or visitor data.
// github.com/Chi-An-Chen/Chi-An-Chen/blob/55c33143eef5f177bf5f8ae725688e94f319ee19/data/contributions.json
const weeks = [6,34,42,30,15,34,115,46,21,10,28,21,10,39,17,108,42,159,75,20,12,77,30,46,67,50,31,0,5,6,0,0,0,3,18,21,13,27,46,67,43,29,42,49,54,41,39,58,29,97,38,45,42];
const threads = weeks.map((value, index) => ({
  weight: value / 159,
  width: Math.sqrt(value / 159),
  r: (index - 26) / 26,
}));
const { sin, cos, PI } = Math;
export const clamp = x => Math.min(1, Math.max(0, x));
export const mix = (a,b,u) => a + (b-a)*u;
export function smooth(t, from = 0, to = 1) {
  const u = clamp((t-from)/(to-from));
  return u*u*(3-2*u);
}

function gradient(c, w, stops) {
  const ink = c.createLinearGradient(0,0,w,0);
  for (const [at,color] of stops) ink.addColorStop(at,color);
  return ink;
}

function pigment(c, w, opening, phase) {
  if (opening) return gradient(c,w,[
    [0,'#2246aa2a'],[.16,'#7185ff'],[.34,'#78d8ff'],[.47,'#b2beff'],
    [.64,'#e3bcff'],[.79,'#ffb8b1'],[.91,'#f7c3a7'],[1,'#87588216'],
  ]);
  const blend = (a,b,alpha=1) => `rgba(${a.map((n,i)=>Math.round(mix(n,b[i],phase))).join(',')},${alpha})`;
  return gradient(c,w,[
    [0,blend([65,103,230],[193,86,51],.05)],
    [.19,blend([83,149,254],[255,151,93])],
    [.43,blend([134,215,255],[255,201,127])],
    [.59,blend([167,182,255],[255,172,144])],
    [.81,blend([162,140,244],[247,127,116])],
    [1,blend([65,121,255],[211,80,53],.09)],
  ]);
}

// Limit the drawing surface to the ribbon's band. The same 53 threads run
// through both scenes. Every vertex shares the centre curve computed here.
export function ribbon(canvas, opening) {
  const c = canvas.getContext('2d');
  let w,h,steps,amp,cap,tight,columns,ink,current;
  function resize() {
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    if (!c || !w || !h) return;
    const density = Math.min(2.5, devicePixelRatio || 1);
    canvas.width = Math.round(w*density);
    canvas.height = Math.round(h*density);
    c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
    c.globalCompositeOperation = 'lighter';
    tight = w <= 600;
    cap = Math.min(h/2-3,opening ? (tight ? 97 : 142) : (tight ? 56 : 76));
    amp = opening ? cap * (tight ? .557 : .662) : tight ? 18 : w <= 800 ? 23 : 30;
    steps = Math.max(112,Math.min(Math.ceil(w/6.7),264));
    columns = new Float32Array((steps+1)*6);
    current = -1;
  }
  function draw(t, px, py, phase, impulse) {
    if (!c || !w || !h) return;
    if (phase !== current) {
      ink = pigment(c,w,opening,phase);
      current = phase;
    }
    c.clearRect(0,0,w,h);
    c.strokeStyle = ink;
    const turn = t*(opening ? .277 : .198);
    for (let j=0; j<=steps; j++) {
      const u = j/steps;
      const slide = Math.exp(-(((u-.5-px*.45)/.133)**2));
      const path = .53*sin(2.4*PI*u+turn-.79) + .24*sin(3.4*PI*u-turn*.65+1.28) + .16*sin(11.5*u+turn*.83);
      const flex = (opening ? .136 : .27)*slide*py + (opening ? .085 : .12)*sin(17*u-turn)*px;
      const crest = impulse*(1.08*sin(9.9*u-phase*3.7)-.38*cos(5.2*u-phase*2.7));
      const twist = 7.55*u-.7+.57*sin(turn+u*PI)+.27*px+phase*1.5;
      const spread = .62+.44*cos(3.6*PI*u+turn-.7)+.25*sin(turn*1.2+6.42*u)+.09*slide;
      const b = amp*spread*(opening ? .9 : .87)*(.95+.43*impulse);
      const k = j*6;
      columns[k] = w*u;
      columns[k+1] = amp*(path+flex+.6*crest);
      columns[k+2] = b*cos(twist);
      columns[k+3] = b*.47*sin(twist*1.49);
      columns[k+4] = b*.046*sin(u*8+turn);
      columns[k+5] = u*10+.27*t;
    }
    for (const {r,weight,width} of threads) {
      c.beginPath();
      for (let k=0;k<columns.length;k+=6) {
        const y = columns[k+1]+columns[k+2]*r+columns[k+3]*r*r+columns[k+4]*(weight-.38)
          +(opening ? 7 : 2.8)*sin(r*3+columns[k+5]);
        // A soft bound retains the natural crest without hitting the text.
        const ratio = y/cap;
        const cube = ratio*ratio*ratio;
        const pos = h*.5+y/Math.pow(1+cube*cube,1/6);
        if (!k) c.moveTo(columns[k],pos);
        else c.lineTo(columns[k],pos);
      }
      c.lineWidth = (tight ? .44 : .64)+(tight ? .57 : .85)*width;
      c.globalAlpha = (opening ? .95 : .43)*(.075+.54*width);
      c.stroke();
    }
  }
  resize();
  return { draw, resize };
}

export function hemPath(w,h,progress,x,t) {
  const lift = smooth(progress,.025,.93);
  const swell = Math.min(w<600?63:95,h*.11)*sin(lift*PI);
  const edge = [];
  for (let i=0;i<=72;i++) {
    const u = i/72;
    const bend = .38*cos(5.4*u-.66+x*.95) - .49*sin(u*PI) + .13*sin(11*u+t*.19) + .08*cos(28*u);
    edge.push([u*w, h*(1.007-1.15*lift)+swell*bend]);
  }
  return edge;
}

export function curtainArt(opening) {
  const canvas = opening.querySelector('.curtain-pleats');
  const edge = document.querySelector('.curtain-edge');
  const stroke = edge.getContext('2d');
  const folds = opening.querySelector('.opening-background');
  const threads = ribbon(opening.querySelector('.curtain-wave'),true);
  let w,h,ink,glass;
  function fallback() {
    canvas.hidden = true;
    folds.classList.add('fallback');
    glass = null;
  }
  function resize() {
    w = opening.clientWidth;
    h = opening.clientHeight;
    if (!w || !h) return;
    if (glass) {
      const d = Math.min(devicePixelRatio, 1.5, Math.sqrt(2_300_000/(w*h)));
      canvas.width = Math.round(w*d);
      canvas.height = Math.round(h*d);
    }
    threads.resize();
    if (!stroke) return;
    edge.width = w;
    edge.height = h;
    ink = gradient(stroke,w,[[0,'#4994ff48'],[.26,'#94daffed'],[.53,'#dddefe'],[.7,'#e3a6dfb3'],[1,'#ffbd8475']]);
  }
  function start() {
    try { glass = createPleats(canvas); } catch { glass = null; }
    if (!glass) fallback();
    else { canvas.hidden = false; folds.classList.remove('fallback'); }
    resize();
  }
  canvas.addEventListener('webglcontextlost', e=>{ e.preventDefault(); fallback(); });
  canvas.addEventListener('webglcontextrestored', ()=>{ if (opening.clientWidth) start(); });
  function draw(t,x,y,progress,impulse) {
    glass?.paint(t,x,y,w<=600);
    if (progress < .44) threads.draw(t,x,y,0,impulse);
    if (progress <= 0) return;
    const edgePoints = hemPath(w,h,progress,x,t);
    const path = edgePoints.map(([x,y])=>`${x.toFixed(1)}px ${Math.max(0,y).toFixed(1)}px`);
    opening.style.clipPath = `polygon(0 0,${path.join(',')},100% 0)`;
    if (!stroke) return;
    stroke.clearRect(0,0,w,h);
    stroke.beginPath();
    edgePoints.forEach(([x,y],i)=>i ? stroke.lineTo(x,y) : stroke.moveTo(x,y));
    stroke.strokeStyle = ink;
    stroke.lineWidth = 1.8;
    stroke.globalAlpha = sin(PI*smooth(progress,.025,.93));
    stroke.shadowColor = '#83a2f8';
    stroke.shadowBlur = 15;
    stroke.stroke();
  }
  function dispose() {
    glass?.dispose();
    glass = null;
    opening.style.removeProperty('clip-path');
    canvas.width = canvas.height = 1;
    edge.width = edge.height = 1;
  }
  return {start,resize,draw,dispose};
}
