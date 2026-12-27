/* The car, and nothing else: the shape says it. */
import { C, P, ell, rr, mv } from '../kit.mjs';
const { iris, sky, butter } = C;
export default s => {
  const body = mv(P('M30 164C18 164 11 157 11 145V121C11 107 14 96 20 86L36 57C44 43 56 36 73 36H119C135 36 148 41 158 51L184 77C188 81 192 83 198 84.500C218 89 229 101 229 121V145C229 157 222 164 210 164Z'), 0, 22);
  s.put(body, [iris[1], iris[2]]);
  s.inside(body, () => s.put(rr(208, 126, 40, 22, 11), butter[1], 0));
  s.put(mv(P('M43 83C38 83 36 79 38.500 75L46 62.500C51 54 58 50 68 50H87C92 50 95 53 95 58V75C95 80 92 83 87 83Z'), 0, 22), sky[0]);
  s.put(mv(P('M117 50H119C131 50 140 53.500 148 61L161 74C165 78 163 83 157.500 83H117C112 83 109 80 109 75V58C109 53 112 50 117 50Z'), 0, 22), sky[0]);
  for (const x of [64, 176]){ const w = ell(x, 182, 27); s.gap(w, 6); s.put(w, iris[4]); s.put(ell(x, 182, 10), iris[1], 0); }
};
