// Grain fields: one WebGL context paints every gradient canvas of the deck (blurred field, halftone),
// then a 2D blit. Only the visible slide animates; ?print paints each canvas once.
const VS = `attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`;
const FS = `precision highp float;
uniform vec2 R;uniform float T;uniform float S;uniform int M;uniform float CELL;uniform vec4 PAL;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n(p);p=p*2.03+vec2(17.,9.);a*=.5;}return v;}
vec3 field(vec2 uv){
 vec2 p=uv*vec2(R.x/R.y,1.)*.85+S*7.;
 float t=T*.05;
 vec2 q=vec2(fbm(p+t),fbm(p+vec2(5.2,1.3)-t));
 vec2 r=vec2(fbm(p+2.*q+vec2(1.7,9.2)+t*.7),fbm(p+2.*q+vec2(8.3,2.8)-t*.5));
 float f=fbm(p+2.2*r);
 vec3 deep=vec3(.13,.32,.96), violet=vec3(.56,.17,.98), sky=vec3(.52,.71,.97), pink=vec3(.95,.48,.90), orange=vec3(1.,.48,0.), lav=vec3(.81,.84,.98);
 vec3 c=mix(deep,sky,smoothstep(.3,.75,f));
 c=mix(c,violet,smoothstep(.45,.95,length(q))*.75*PAL.x);
 c=mix(c,pink,smoothstep(.55,.8,r.x)*.85*PAL.y);
 float o=smoothstep(.62,.86,fbm(p*.8+r*1.5+vec2(3.,7.)))*smoothstep(.15,.95,1.-uv.y+PAL.w);
 c=mix(c,orange,o*PAL.z);
 c=mix(c,lav,smoothstep(.8,1.,f)*.5);
 return c;}
void main(){
 vec2 fc=gl_FragCoord.xy; vec2 uv=fc/R;
 if(M==0){gl_FragColor=vec4(field(uv),1.);return;}
 // halftone: dots on white, size and colour from the field, faded by a wave band
 vec2 cell=floor(fc/CELL)*CELL+CELL*.5; vec2 cuv=cell/R;
 vec3 c=field(cuv);
 float band=sin(cuv.x*2.6+1.2+T*.08)*.22+.55;
 float d=abs(cuv.y-band); float k=smoothstep(.42,.0,d)*(1.-smoothstep(0.,.07,cuv.y-band-.33));
 k=clamp(k*1.15-.05,0.,1.)*smoothstep(0.,.25,cuv.x+.05);
 float rad=CELL*.5*sqrt(k);
 float a=1.-smoothstep(rad-.8,rad+.6,length(fc-cell));
 gl_FragColor=vec4(mix(vec3(1.),c,a),1.);}`;

let gl, prog, U = {};
function init() {
  const c = document.createElement('canvas');
  gl = c.getContext('webgl', { preserveDrawingBuffer: true, antialias: false });
  if (!gl) return false;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o; };
  prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog); gl.useProgram(prog);
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const l = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
  for (const k of ['R', 'T', 'S', 'M', 'CELL', 'PAL']) U[k] = gl.getUniformLocation(prog, k);
  return true;
}
function paint(cv, t) {
  const halftone = cv.dataset.fx === 'halftone';
  const W = cv.offsetWidth, H = cv.offsetHeight; if (!W || !H) return;
  const res = halftone ? 1 : +(cv.dataset.res || .22);
  const w = Math.max(2, Math.round(W * res)), h = Math.max(2, Math.round(H * res));
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  gl.canvas.width = w; gl.canvas.height = h; gl.viewport(0, 0, w, h);
  const pal = (cv.dataset.pal || '1,1,1,0').split(',').map(Number);
  gl.uniform2f(U.R, w, h); gl.uniform1f(U.T, t); gl.uniform1f(U.S, +(cv.dataset.seed || 1)); gl.uniform1i(U.M, halftone ? 1 : 0);
  gl.uniform1f(U.CELL, +(cv.dataset.cell || 16)); gl.uniform4f(U.PAL, pal[0], pal[1], pal[2], pal[3]);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  cv.getContext('2d').drawImage(gl.canvas, 0, 0);
}

// grain tile, used by every slide through --grain
function grainTile() {
  const s = 220, c = document.createElement('canvas'); c.width = c.height = s; const x = c.getContext('2d'), d = x.createImageData(s, s);
  for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
  x.putImageData(d, 0, 0); return c.toDataURL('image/png');
}
document.documentElement.style.setProperty('--grain', `url(${grainTile()})`);

const printing = /[?&](print|notes)/.test(location.search);
const ok = init();
const all = () => [...document.querySelectorAll('canvas[data-fx]')];
if (ok && printing) { const go = () => all().forEach(c => paint(c, +(c.dataset.t || 6))); go(); setTimeout(go, 400); }
else if (ok) {
  const t0 = performance.now();
  const loop = now => {
    const s = document.querySelector('.slide.on');
    if (s) s.querySelectorAll('canvas[data-fx]').forEach(c => paint(c, (now - t0) / 1000 + +(c.dataset.t || 6)));
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
if (ok) addEventListener('overview', () => all().forEach(c => paint(c, 6)));
