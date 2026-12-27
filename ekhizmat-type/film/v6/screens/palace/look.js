(() => { const { lights, shoot, v } = PALACE; const L = [
  [v(-15, 27.2, 34), v(1, 33.5, 0), 38, {}], [v(-41, 4.2, 33.5), v(8, 13.5, 22), 26, {}], [v(-6, 3.2, 60), v(0, 19, 10), 24, {}], [v(-30, 9, 44), v(0, 17, 12), 30, { roll: .0 }], [v(-9, 25.8, 30), v(-2, 31.5, 8), 50, {}], [v(-20.5, 3.6, 28.8), v(-2, 15, 21), 24, {}]];
  window.filmCount = L.length; window.filmFrame = async (i, W, H, S) => { lights({}); shoot(...L[i]); return paint(W, H, S); }; })();
