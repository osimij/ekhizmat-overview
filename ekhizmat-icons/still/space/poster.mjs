/* node poster.mjs id[,id] [width] [frames] [folder] → <folder>/<id>.png and <id>-dark.png, 3:4 */
import { chromium } from '../../../node_modules/playwright/index.mjs';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { hex } from '../kit.mjs';
import { SCENES } from './scenes.mjs';
import { PLACES, inks, dusk } from './places.mjs';
const [,, ids = Object.keys(PLACES).join(','), width = 960, frames = 48, folder = 'poster', themes = 'day,dusk'] = process.argv, W = +width, H = Math.round(W * 4 / 3);
const read = f => readFileSync(new URL(f, import.meta.url), 'utf8'), [head, rest] = read('./print.glsl').split('//SCENE'), tools = rest.split('void main(){')[0], body = read('./poster.glsl');
const rgb = c => { const h = hex(c); return [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255); };
mkdirSync(new URL(`./${folder}/`, import.meta.url), { recursive: true });
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-gpu'] }), p = await b.newPage();
await p.setContent('<canvas></canvas>');
for (const id of ids.split(',')) for (const time of themes.split(',')){
  const S = SCENES[id], Z = PLACES[id], things = Z.things, t0 = Date.now(), pad = [...things, ...Array(6).fill(things[0])].slice(0, 6), ground = Z.day.map(inks);
  const pal = time === 'day' ? [...pad, ...ground] : dusk(pad, ground, Z), n2 = 'float n2(vec2 p){ return noise(vec3(p, 3.7)); }\n';
  const src = head + n2 + (Z.swap ? S.glsl.replace(...Z.swap) : S.glsl).replace('vec2 map(vec3 p)', 'vec2 thing(vec3 p)') + Z.glsl + '\nvec2 map(vec3 p){ vec2 a = thing(p), b = place(p); return a.x < b.x ? a : b; }\n' + tools.replace(/float n2\(vec2 p\).*\n/, '') + body;
  const url = await p.evaluate(async ({ src, W, H, frames, u }) => {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const gl = cv.getContext('webgl2', { preserveDrawingBuffer: true }); gl.getExtension('EXT_color_buffer_float'); gl.getExtension('EXT_float_blend');
    const prog = f => { const g = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, '#version 300 es\nvoid main(){ vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1.; gl_Position = vec4(p, 0., 1.); }'], [gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float; precision highp int;\n' + f]]){ const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(g, h); } gl.linkProgram(g); if (!gl.getProgramParameter(g, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(g)); return g; };
    const A = prog(src), B = prog('uniform sampler2D t; uniform float k; out vec4 o; void main(){ o = vec4((texelFetch(t, ivec2(gl_FragCoord.xy), 0) * k).rgb, 1.); }');
    const tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, W, H); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tx, 0); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(A); const U = n => gl.getUniformLocation(A, n); gl.uniform2f(U('res'), W, H); gl.uniform3fv(U('pal'), u.pal); gl.uniform3fv(U('aim'), u.aim); gl.uniform3fv(U('sun'), u.sun); for (const k of ['yaw', 'pitch', 'span', 'lift', 'zoom']) gl.uniform1f(U(k), u[k]);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); const px = new Float32Array(4);
    for (let i = 0; i < frames; i++){ gl.uniform1i(U('frame'), i); gl.drawArrays(gl.TRIANGLES, 0, 3); if (i % 4 === 3) gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, px); }
    gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(B); gl.uniform1f(gl.getUniformLocation(B, 'k'), 1 / frames); gl.drawArrays(gl.TRIANGLES, 0, 3); return cv.toDataURL('image/png');
  }, { src, W, H, frames: +frames, u: { pal: pal.flat().flatMap(rgb), aim: S.aim, sun: S.sun, yaw: S.yaw, pitch: S.pitch, span: S.span, lift: Z.lift, zoom: Z.zoom } });
  writeFileSync(new URL(`./${folder}/${id}${time === 'dusk' ? '-dark' : ''}.png`, import.meta.url), Buffer.from(url.split(',')[1], 'base64'));
  console.log(id, time, ((Date.now() - t0) / 1000).toFixed(1) + 's');
}
await b.close();
