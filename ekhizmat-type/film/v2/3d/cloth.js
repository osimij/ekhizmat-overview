import { THREE, canvas, tex, fbm, noise, surface, paint, field, normalFrom } from './lib.js';
import { PhysicalSpotLight, PhysicalCamera, GradientEquirectTexture, ShapedAreaLight } from 'three-gpu-pathtracer';
export const load = (u) => new Promise((k, n) => { const i = new Image(); i.onload = () => k(i); i.onerror = n; i.src = u; });
const sm = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * t * (t * (t * 6 - 15) + 10); };
// silk: long soft folds that break into smaller ones
export const folds = (x, y, t) => { const w = x + 0.22 * y + 0.16 * (fbm(x * 1.1 + 5, y * 0.8 + t * 0.12, 3) - 0.5), a = Math.sin(w * 6.1 + t * 0.55 + 1.2 * noise(x * 1.3 + 9, y * 0.9)), b = Math.sin(w * 11.3 - t * 0.4 + 2.1), c = fbm(x * 2.4 + 3, y * 1.5 - t * 0.1, 3) - 0.5; const r = 1 - Math.abs(a); return 0.105 * (1 - r ** 1.6 * 1.25) + 0.026 * b + 0.10 * c; };
export function weave(n = 256) { const h = field(n, n, (u, v, x, y) => { const tx = x % 4, ty = y % 4, over = ((x >> 2) + (y >> 2) * 3) % 5 === 0; return (over ? 0.55 : 1) * Math.sin(Math.PI * (tx + 0.5) / 4) * 0.8 + (over ? Math.sin(Math.PI * (ty + 0.5) / 4) * 0.5 : 0); }); return tex(normalFrom(h, n, n, 1.1), false); }
export async function silk(rx, ry) { const t = tex(await load('/build/atlas.png')); t.repeat.set(rx, ry); const n = weave(); n.repeat.set(rx * 1920 / 256, ry * 1920 / 256); return new THREE.MeshPhysicalMaterial({ map: t, normalMap: n, normalScale: new THREE.Vector2(0.35, 0.35), roughness: 0.42, sheen: 0.6, sheenRoughness: 0.35, sheenColor: new THREE.Color('#ffe9d0'), side: THREE.DoubleSide }); }
export async function build({ W, H }) {
  const scene = new THREE.Scene(), env = new GradientEquirectTexture(256); env.topColor.set('#e9edf5'); env.bottomColor.set('#5b4a40'); env.update(); scene.environment = env; scene.background = new THREE.Color('#0b0a0a');
  const mat = await silk(3, 2), fw = 1.6, PW = fw * 3, PH = fw * 2, NX = 720, NY = 480, g = new THREE.PlaneGeometry(PW, PH, NX, NY), p = g.attributes.position, base = p.array.slice(); const m = new THREE.Mesh(g, mat); scene.add(m);
  // tile top edge sits on the frame's top edge at t = 0, so the cut from 2D is invisible
  mat.map.offset.set(0, 0); const fh = fw * 9 / 16; m.position.set(0, fh / 2 - PH / 2 + fw * 0.5 - fw * 0.5, 0); mat.map.offset.y = 0; m.position.y = fh / 2 - (PH / 2) + fw * (Math.ceil(0.5)); 
  const key = new ShapedAreaLight('#fff1dc', 34, 0.7, 2.6); key.position.set(-2.6, 0.9, 1.15); key.lookAt(0.1, 0, 0); scene.add(key); const rim = new ShapedAreaLight('#cfe0ff', 9, 0.5, 2.2); rim.position.set(2.7, -0.5, 1.5); rim.lookAt(0, 0, 0); scene.add(rim);
  const camera = new PhysicalCamera(30, W / H, 0.05, 50); camera.fStop = 4.5; const D = fh / 2 / Math.tan(15 * Math.PI / 180);
  return { scene, camera, bounces: 5, exposure: 0.95, tone: THREE.ACESFilmicToneMapping, update(t) {
    const a = sm(t / 1.25), b = sm(t / 2.6); for (let i = 0; i < p.count; i++) p.setZ(i, a * folds(base[i * 3], base[i * 3 + 1], t) ); p.needsUpdate = true; g.computeVertexNormals(); scene.environmentIntensity = 1.5 - 1.15 * a; key.intensity = 34 * (0.12 + 0.88 * a); rim.intensity = 9 * a;
    camera.position.set(0.16 * b, -0.62 * b, D * (1 - 0.16 * b)); camera.up.set(0.05 * b, 1, 0).normalize(); camera.lookAt(0.05 * b, 0.03 * b, 0); camera.focusDistance = camera.position.length(); camera.updateProjectionMatrix(); } };
}
