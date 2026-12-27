/* Two linked rings on the folded dowry quilts. */
import { C, P, rr, ring } from '../kit.mjs';
const { coral, butter, plum } = C;
/* a quilt folded once: a thick loop on one side, two open ends on the other */
export const quilt = (s, x, y, w, h, top, lining, right) => {
  const m = X => right ? 2 * (x + w / 2) - X : X, d = rr(x, y, w, h, h * .46);
  s.put(d, top); s.inside(d, () => s.line([['M', m(x + h * .75), y + h / 2], ['L', m(x + w + 8), y + h / 2]], lining, 6));
};
export const goldRing = (s, cx, cy, r) => s.put(ring(cx, cy, r, 15), [butter[2], butter[3]]);

export default s => {
  const A = [93, 66, 51], B = [147, 66, 51];
  goldRing(s, ...A);                                  /* B passes over A above, A over B below */
  s.gapIn(P('M0 0H240V66H0Z'), ring(...B, 15), 5.5);
  s.apart(() => { goldRing(s, ...B); s.gapIn(P('M0 66H240V130H0Z'), ring(...A, 15), 5.5); });
  quilt(s, 30, 125, 180, 45, plum[2], plum[0], 1);
  quilt(s, 18, 176, 204, 48, coral[3], coral[1], 0);
};
