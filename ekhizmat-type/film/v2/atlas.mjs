// Atlas: silk is tied and dyed as loose threads before weaving, so every thread lands a little off.
// Here the ties are NavJovid's six Tajik letters, mirrored the way the weavers mirror them.
import { createCanvas, Path2D } from '@napi-rs/canvas';
import { glyphPath, gname, advance } from './look.mjs';
const C = { red: '#C3102B', yel: '#F3B21B', grn: '#0C6A4D', ink: '#17100F', ivo: '#F4ECDB', lap: '#20329A', mag: '#D83A82' };
const hs = (n) => { const x = Math.sin(n * 91.7 + 3.1) * 43758.5453; return x - Math.floor(x); }, sn = (x) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return hs(i) * (1 - u) + hs(i + 1) * u; };
export const W = 1920, PH = 2400;
const COLS = [['Ҷ', C.ink, [[104, C.yel], [72, C.grn], [40, C.red]], C.ivo], ['Ӯ', C.red, [[104, C.ivo], [66, C.ink], [34, C.yel]], C.red], ['Қ', C.yel, [[104, C.red], [70, C.ivo], [38, C.lap]], C.yel], ['Ҳ', C.grn, [[104, C.yel], [70, C.red], [38, C.ink]], C.ivo]];
export function flat(step = 99) { // the drawing before it meets the thread
  const c = createCanvas(W, PH), x = c.getContext('2d'), cw = W / 4, rh = 480; x.lineJoin = 'miter'; x.miterLimit = 3;
  for (let k = 0; k < 4; k++) { const [ch, ground, rings, core] = COLS[k]; x.save(); x.beginPath(); x.rect(k * cw, 0, cw, PH); x.clip(); x.fillStyle = ground; x.fillRect(k * cw, 0, cw, PH);
    for (let j = -1; j < 6; j++) { const cy = j * rh + (k % 2 ? rh / 2 : 0) + rh * 0.5; if (((j + 1) * 5 + k * 7 + (j + 1) * k) % 6 >= step) continue;
      for (const m of [1, -1]) for (const pass of [...rings, null]) { const S = 0.36, a = advance(gname(ch), 100, 700) * S; x.save(); x.translate(k * cw + cw / 2, cy + 0.354 * 360); x.scale(m * S, S); x.translate(6, 0); const p = glyphPath(gname(ch), 100, 700); if (pass) { x.strokeStyle = pass[1]; x.lineWidth = pass[0] / S / 1.15; x.stroke(p); } else { x.fillStyle = core; x.fill(p); } x.restore(); } }
    x.restore(); }
  return c;
}
const TH = 4, N = W / TH, off = Array.from({ length: N }, (_, i) => { const b = Math.floor(i / 5); return (hs(b * 7.3) - 0.5) * 46 + (sn(i * 0.11) - 0.5) * 70 + (hs(i * 3.9) - 0.5) * 26; });
let weave; const over = (w, h) => { const c = createCanvas(w, h), x = c.getContext('2d'); for (let i = 0; i < w; i += TH) { x.fillStyle = 'rgba(0,0,0,.20)'; x.fillRect(i + TH - 1, 0, 1, h); x.fillStyle = 'rgba(255,255,255,.085)'; x.fillRect(i + 1, 0, 1, h); } for (let y = 0; y < h; y += 3) { x.fillStyle = `rgba(0,0,0,${0.035 + 0.05 * hs(y)})`; x.fillRect(0, y, w, 1); } return c; };
export const warm = async (load) => { weave ||= await load(over(W, 2400).toBuffer('image/png')); };
export function woven(ctx, src, tie, scroll, h = 1080, shade = 1) { // tie: 0 = drawn, 1 = dyed and slipped
  for (let i = 0; i < N; i++) { const o = off[i] * tie, y = (((scroll + o) % 1920) + 1920) % 1920; for (let k = 0; k < 2; k++) ctx.drawImage(src, i * TH, 240, TH, 1920, i * TH, -y + k * 1920 - 0, TH, 1920); }
  if (shade > 0) { weave ||= over(W, 2400); ctx.globalAlpha = shade; ctx.drawImage(weave, 0, 0, W, h, 0, 0, W, h); ctx.globalAlpha = 1; }
}
