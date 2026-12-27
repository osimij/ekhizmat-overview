/* node shoot.mjs id[,id] [size] [frames] [palette] [folder] → <folder>/<id>.png and <id>-dark.png */
import { chromium } from '../../../node_modules/playwright/index.mjs';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { hex } from '../kit.mjs';
import { SCENES } from './scenes.mjs';
import { PALETTES } from './palettes.mjs';
const [,, ids = Object.keys(SCENES).join(','), size = 960, frames = 96, look = 'natural', folder = 'out'] = process.argv;
const glsl = readFileSync(new URL(`./${process.env.STAGE || 'stage'}.glsl`, import.meta.url), 'utf8'), rgb = c => { const h = typeof c === 'string' ? c : hex(c); return [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255); };
mkdirSync(new URL(`./${folder}/`, import.meta.url), { recursive: true });
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-gpu'] }), p = await b.newPage();
p.on('console', m => console.log(m.text())); await p.setContent('<canvas></canvas>');
for (const id of ids.split(',')){
  const S = { ...SCENES[id], shade: PALETTES[look][id].shade, colors: PALETTES[look][id].c }, t0 = Date.now();
  for (const theme of ['light', 'dark']){
    const url = await p.evaluate(async ({ src, size, frames, u }) => {
      const cv = document.createElement('canvas'); cv.width = cv.height = size; const gl = cv.getContext('webgl2', { premultipliedAlpha: true, preserveDrawingBuffer: true });
      gl.getExtension('EXT_color_buffer_float'); gl.getExtension('EXT_float_blend');
      const prog = f => { const g = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, '#version 300 es\nvoid main(){ vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1.; gl_Position = vec4(p, 0., 1.); }'], [gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float; precision highp int;\n' + f]]){ const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(g, h); } gl.linkProgram(g); if (!gl.getProgramParameter(g, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(g)); return g; };
      const A = prog(src), B = prog('uniform sampler2D t; uniform float k; out vec4 o; void main(){ vec4 c = texelFetch(t, ivec2(gl_FragCoord.xy), 0) * k; o = vec4(clamp(c.rgb, 0., c.a), c.a); }');
      const tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, size, size); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tx, 0); gl.viewport(0, 0, size, size); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(A); const U = n => gl.getUniformLocation(A, n); gl.uniform2f(U('res'), size, size); gl.uniform3fv(U('pal'), u.pal); gl.uniform3fv(U('aim'), u.aim); gl.uniform3fv(U('sun'), u.sun); gl.uniform3fv(U('shade'), u.shade); for (const k of ['yaw', 'pitch', 'span', 'ks', 'ka', 'grain']) gl.uniform1f(U(k), u[k]);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); const px = new Float32Array(4);
      for (let i = 0; i < frames; i++){ gl.uniform1i(U('frame'), i); gl.drawArrays(gl.TRIANGLES, 0, 3); if (i % 4 === 3) gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, px); }
      gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(B); gl.uniform1f(gl.getUniformLocation(B, 'k'), 1 / frames); gl.drawArrays(gl.TRIANGLES, 0, 3); return cv.toDataURL('image/png');
    }, { src: glsl.replace('//SCENE', S.glsl), size: +size, frames: +frames, u: { pal: S.colors.map(c => theme === 'dark' && c[1][0] < .36 ? c.map(([L, C, h]) => [L + .17, C, h]) : c).flat().flatMap(rgb), aim: S.aim, sun: S.sun, shade: rgb(theme === 'dark' ? '#050507' : S.shade), yaw: S.yaw, pitch: S.pitch, span: S.span, grain: S.grain ?? .27, ks: theme === 'dark' ? .42 : S.ks, ka: theme === 'dark' ? .5 : S.ka } });
    writeFileSync(new URL(`./${folder}/${id}${theme === 'dark' ? '-dark' : ''}.png`, import.meta.url), Buffer.from(url.split(',')[1], 'base64'));
  }
  console.log(id, ((Date.now() - t0) / 1000).toFixed(1) + 's');
}
await b.close();
