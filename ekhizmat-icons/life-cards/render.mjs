/* Draws the cards.  node render.mjs [id,id | all] [--draft] [--card | --page]
   → out/<id>.png and out/<id>-dark.png, 3360 x 4480: the card, the thing in its place;
     page/<id>.png and page/<id>-dark.png: the thing alone on the card's flat colour, for the head of the guide page.
     These are large and hard-edged on purpose: pack.py traces them into the SVG files the site uses.
   --draft: the card only, small, rough and by day, for looking while you draw.  --card, --page: only that one. */
import { chromium } from '../../node_modules/playwright/index.mjs';
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { hex, ground, dusk, BARE, bare } from './kit.mjs';
const args = process.argv.slice(2), draft = args.includes('--draft'), both = !draft || args.includes('--dark'), want = args.find(a => !a.startsWith('--')) || 'all';
const here = f => new URL(f, import.meta.url), ids = want === 'all' ? readdirSync(here('./cards')).filter(f => f.endsWith('.mjs')).map(f => f.slice(0, -4)) : want.split(',');
const [W, frames] = draft ? [480, 12] : [3360, 1], H = W * 4 / 3, [shapes, printer] = readFileSync(here('./kit.glsl'), 'utf8').split('//CARD');
const rgb = c => { const h = hex(c); return [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255); }, len = v => Math.hypot(...v);
const SUN = [-.95, 1, .5];
const parts = draft ? ['draft'] : ['out', 'page'].filter(p => p === 'page' ? !args.includes('--card') : !args.includes('--page'));
for (const p of parts) mkdirSync(here(`./${p}/`), { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-gpu'] }), page = await browser.newPage(); let bad = 0;
await page.setContent('<canvas></canvas>');
for (const id of ids){
  const { default: K } = await import(here(`./cards/${id}.mjs`)), names = Object.keys(K.inks), t0 = Date.now(), has = f => new RegExp(`\\b${f}\\s*\\(\\s*vec3 p, vec3 n`).test(K.glsl);
  if (names.length > 6) throw new Error(`${id}: ${names.length} inks, six at most`);
  const things = [...Object.values(K.inks), ...Array(6).fill(K.inks[names[0]])].slice(0, 6), land = ground(K.ground), glow = K.glow ? names.indexOf(K.glow) : -1;
  for (const part of parts){
  const src = shapes + `const int GLOW = ${Math.max(glow, 0)};\n` + names.map((k, i) => `const float ${k} = ${i}.;\n`).join('') + K.glsl.replace('vec2 map(vec3 p)', 'vec2 thing(vec3 p)')
    + (has('relief') ? '' : '\nfloat relief(vec3 p, vec3 n, float id){ return 0.; }') + (has('paint') ? '' : '\nfloat paint(vec3 p, vec3 n, float id){ return id; }') + (has('lamp') ? '' : '\nfloat lamp(vec3 p, vec3 n){ return 0.; }')
    + (part === 'page' ? BARE : K.place).glsl + '\nvec2 map(vec3 p){ vec2 a = thing(p), b = place(p); return a.x < b.x ? a : b; }\n' + printer;
  for (const night of both ? [false, true] : [false]){
    let pal = night ? dusk(things, land, glow) : [...things, ...land]; if (part === 'page') pal = bare(pal);
    const url = await page.evaluate(async ({ src, W, H, frames, u }) => {
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const gl = cv.getContext('webgl2', { preserveDrawingBuffer: true }); gl.getExtension('EXT_color_buffer_float'); gl.getExtension('EXT_float_blend');
      const prog = f => { const g = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, '#version 300 es\nvoid main(){ vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1.; gl_Position = vec4(p, 0., 1.); }'], [gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float; precision highp int;\n' + f]]){ const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h);
        if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)){ const log = gl.getShaderInfoLog(h), n = +(log.match(/0:(\d+)/) || [])[1]; return 'x' + log.trim() + (n ? '\n   > ' + s.split('\n')[n - 1].trim().slice(0, 400) : ''); } gl.attachShader(g, h); } gl.linkProgram(g); return gl.getProgramParameter(g, gl.LINK_STATUS) ? g : 'x' + gl.getProgramInfoLog(g); };
      const A = prog(src), B = prog('uniform sampler2D t; uniform float k; out vec4 o; void main(){ o = vec4((texelFetch(t, ivec2(gl_FragCoord.xy), 0) * k).rgb, 1.); }'); if (typeof A === 'string') return A;
      const tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, W, H); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tx, 0); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(A); const U = n => gl.getUniformLocation(A, n); gl.uniform2f(U('res'), W, H); gl.uniform3fv(U('pal'), u.pal); gl.uniform3fv(U('aim'), u.aim); gl.uniform3fv(U('sun'), u.sun); for (const k of ['yaw', 'pitch', 'span', 'lift', 'jitter']) gl.uniform1f(U(k), u[k]);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); const px = new Float32Array(4);
      for (let i = 0; i < frames; i++){ gl.uniform1i(U('frame'), i); gl.drawArrays(gl.TRIANGLES, 0, 3); if (i % 4 === 3) gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, px); }
      gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(B); gl.uniform1f(gl.getUniformLocation(B, 'k'), 1 / frames); gl.drawArrays(gl.TRIANGLES, 0, 3); const url = cv.toDataURL('image/png'); gl.getExtension('WEBGL_lose_context')?.loseContext(); return url;
    }, { src, W, H, frames, u: { pal: pal.flat().flatMap(rgb), aim: K.aim || [0, 1, 0], sun: SUN.map(v => v / len(SUN)), yaw: K.yaw ?? 30, pitch: K.pitch ?? 24, span: K.span || 4.2, lift: K.lift ?? .38, jitter: draft ? 1 : 0 } });
    if (url[0] === 'x'){ console.error(`${id}: ${url.slice(1)}`); bad++; break; }
    writeFileSync(here(`./${part}/${id}${night ? '-dark' : ''}.png`), Buffer.from(url.split(',')[1], 'base64'));
  } }
  console.log(id, ((Date.now() - t0) / 1000).toFixed(1) + 's');
}
await browser.close(); process.exit(bad ? 1 : 0);
