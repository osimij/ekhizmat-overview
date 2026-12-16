import * as THREE from 'three';
export { THREE };
export const font = (w, size, st = 100) => `${w} ${size}px NJ`;
export function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); draw(x, w, h); return c; }
export function tex(c, srgb = true, rep) { const t = new THREE.CanvasTexture(c); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 16; t.wrapS = t.wrapT = THREE.RepeatWrapping; if (rep) t.repeat.set(...rep); return t; }
export function setText(x, str, px, py, size, { w = 600, wd = 100, align = 'left', fill = '#fff' } = {}) { x.font = `${w} ${size}px NJ`; x.canvas.style.fontStretch = wd + '%'; x.fontStretch = wd < 80 ? 'condensed' : wd < 95 ? 'semi-condensed' : wd > 118 ? 'expanded' : wd > 106 ? 'semi-expanded' : 'normal'; x.textAlign = align; x.fillStyle = fill; x.fillText(str, px, py); }
// seeded value noise
let seed = 7; export const srand = (s) => { seed = s; }; export const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const P = new Float32Array(65536).map((_, i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); });
export function noise(x, y) { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), h = (a, b) => P[((a & 255) + ((b & 255) << 8)) & 65535]; return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v; }
export function fbm(x, y, o = 5) { let a = 0.5, s = 0, n = 0; for (let k = 0; k < o; k++) { s += a * noise(x, y); n += a; a *= 0.5; x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; } return s / n; }
export function field(w, h, fn) { const d = new Float32Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) d[y * w + x] = fn(x / w, y / h, x, y); return d; }
export function paint(w, h, fn) { return canvas(w, h, (x) => { const im = x.createImageData(w, h); for (let y = 0, k = 0; y < h; y++) for (let i = 0; i < w; i++, k += 4) { const c = fn(i / w, y / h, i, y); im.data[k] = c[0]; im.data[k + 1] = c[1]; im.data[k + 2] = c[2]; im.data[k + 3] = 255; } x.putImageData(im, 0, 0); }); }
export function normalFrom(d, w, h, k) { return paint(w, h, (u, v, x, y) => { const g = (a, b) => d[((b + h) % h) * w + ((a + w) % w)]; const dx = (g(x - 1, y) - g(x + 1, y)) * k, dy = (g(x, y - 1) - g(x, y + 1)) * k, l = Math.hypot(dx, dy, 1); return [(dx / l * 0.5 + 0.5) * 255, (-dy / l * 0.5 + 0.5) * 255, (1 / l * 0.5 + 0.5) * 255]; }); }
// grid surface from a height function, in metres
export function surface(w, h, nx, ny, z, mask) { const g = new THREE.PlaneGeometry(w, h, nx, ny), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, z(p.getX(i), p.getY(i))); g.computeVertexNormals(); return g; }
export function leafShape(s = 1) { // a plane-tree leaf: five pointed lobes
  const sh = new THREE.Shape(), pts = []; const L = [[-2.35, 0.55], [-1.2, 0.85], [0, 1.1], [1.2, 0.85], [2.35, 0.55]];
  L.forEach(([a, r], i) => { pts.push([a - 0.28, r * 0.62], [a - 0.14, r * 0.74], [a, r], [a + 0.14, r * 0.74], [a + 0.28, r * 0.62]); if (i < 4) pts.push([(a + L[i + 1][0]) / 2, 0.36]); }); pts.push([Math.PI, 0.12]);
  pts.forEach(([a, r], i) => { const x = Math.sin(a) * r * s, y = Math.cos(a) * r * s; i ? sh.lineTo(x, y) : sh.moveTo(x, y); }); sh.closePath(); return new THREE.ShapeGeometry(sh);
}
