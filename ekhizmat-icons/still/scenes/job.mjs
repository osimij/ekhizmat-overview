/* An empty chair with a pass already hanging on it. */
import { C, P, ell, rr } from '../kit.mjs';
const { sky, cream, coral, iris } = C;
export default s => {
  s.put(rr(110, 168, 20, 34, 4), iris[4], 0);
  s.put(rr(52, 192, 136, 16, 8), iris[4], 0);
  for (const x of [60, 180]) s.put(ell(x, 211, 12), iris[4], 0);
  const back = rr(48, 14, 144, 116, 40); s.put(back, [sky[1], sky[2]]);
  s.put(rr(26, 137, 188, 42, 20), [sky[2], sky[3]]);
  s.inside(back, () => s.line(P('M84 4C87 32 98 58 117 84M156 4C153 32 142 58 123 84'), coral[2], 8));
  const card = rr(81, 78, 78, 84, 17);
  s.gap(card, 6); s.put(card, [cream[0], cream[1]]);
  s.put(ell(120, 107, 12.5), coral[2], 0); s.put(P('M96 143C96 130 105.500 124 120 124C134.500 124 144 130 144 143C144 146 142.500 147.500 139.500 147.500H100.500C97.500 147.500 96 146 96 143Z'), coral[2], 0);
};
