/* An open door, the light on, and its key. */
import { C, P, ell, ring } from '../kit.mjs';
const { teal, butter } = C;
export default s => {
  s.put(P('M29.0 222C19.0 222 13.0 216 13.0 206V100C13.0 48 49.0 14 95.0 14C141.0 14 177.0 48 177.0 100V206C177.0 216 171.0 222 161.0 222Z'), teal[1]);
  const o = P('M37.0 222V100C37.0 62 62.0 38 95.0 38C128.0 38 153.0 62 153.0 100V222Z');
  s.put(o, [butter[1], butter[0]]);
  s.inside(o, () => s.put(P('M23.0 20L99.0 34V200L23.0 228Z'), [teal[2], teal[3]]));
  s.put(ell(84, 130, 6), teal[0], 0);
  const top = ell(195, 104, 33), stem = P('M186.0 130H204.0V166H214.0C217.0 166 219.0 168 219.0 171V179C219.0 182 217.0 184 214.0 184H204.0V205C204.0 210.500 200.5 214 195.0 214C189.5 214 186.0 210.500 186.0 205Z');
  s.gap(top, 6); s.gap(stem, 6); s.put(stem, butter[3], 0); s.put(ring(195, 104, 33, 17), [butter[2], butter[3]]);
};
