// The same silk, close enough to see the thread: a slow glide along one fold
import { build as silk } from './cloth.js';
const mix = (a, b, t) => a + (b - a) * t;
export async function build(o) {
  const s = await silk(o), move = s.update, cam = s.camera; cam.fStop = 2.2;
  s.update = (t) => { move(2.5 + t * 1.15); const u = t / 1.5; cam.position.set(mix(-0.40, -0.22, u), mix(-0.62, -0.55, u), mix(0.62, 0.56, u)); cam.up.set(0.28, 1, 0).normalize(); cam.lookAt(mix(0.02, 0.16, u), mix(-0.02, 0.05, u), 0.03); cam.focusDistance = cam.position.length() * 1.02; cam.updateProjectionMatrix(); };
  return s;
}
