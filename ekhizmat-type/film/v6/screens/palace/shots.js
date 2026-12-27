// Qasri Millat at night: the lights come on. Runs inside the palace lab (stage.html?preset=N&solo).
(() => {
  const lab = stage.lab(), night = lab.night, u = night.u, V = lab.perspective.position.constructor, M4 = lab.perspective.projectionMatrix.constructor;
  const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, ramp = (t, a, b) => cl((t - a) / (b - a)), ss = x => x * x * (3 - 2 * x);
  const bez = (x1, y1, x2, y2) => { const f = (a, b, t) => 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3; return x => { let lo = 0, hi = 1; x = cl(x); for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; f(x1, x2, m) < x ? lo = m : hi = m; } return f(y1, y2, (lo + hi) / 2); }; };
  const v = (x, y, z) => new V(x, y, z), mix3 = (a, b, k) => a.clone().lerp(b, k);
  // Lights: the tuned rig of the site's night, each lamp with its own switch.
  const st = stage.rawState(); st.night.on = true; st.night.cloudLook = 'none'; st.night.stars = 0; st.scene.clouds = false; st.quality.samples = 1; stage.apply(st); night.settle();
  const base = { up: u.nUp.value.map(q => q.w), line: u.nLine.value.map(q => q.w), lamp: u.nLamp.value.map(q => q.w), dome: u.nDomeI.value, win: u.nWinI.value, dark: u.nWinDark.value, flag: u.nFlagI.value, pools: night.n.pools };
  night.lampMeshes.forEach(g => { g.children[1].material = g.children[1].material.clone(); }); const head = night.headMaterial.color.clone();
  // a lamp warming up: a quick strike, a dip, then full
  const warm = x => x <= 0 ? 0 : x < .10 ? .55 * x / .10 : x < .18 ? lerp(.55, .38, (x - .10) / .08) : lerp(.38, 1, 1 - (1 - cl((x - .18) / .45)) ** 2.2);
  function lights(L) {
    u.nLevel.value = 1; night.level = 1;
    night.up.forEach(([p, , , , g], i) => { u.nUp.value[i].w = base.up[i] * (L.up ? L.up(p, g) : 1); });
    base.line.forEach((w, i) => { const q = L.line ? L.line(i) : [1, 999]; u.nLine.value[i].w = w * q[0]; u.nLineRun.value[i] = q[1]; });
    base.lamp.forEach((w, i) => { const p = u.nLamp.value[i], k = L.lamp ? L.lamp(p) : 1; p.w = w * k; const m = night.lampMeshes[i]; if (m) m.children[1].material.color.copy(head).multiplyScalar(Math.max(.02, k)); });
    u.nDomeI.value = base.dome * (L.dome ?? 1); u.nDomeRun.value = L.domeRun ?? 9; u.nFlagI.value = base.flag * (L.flag ?? 1); u.nWinDark.value = L.win == null ? base.dark : lerp(1.001, base.dark, L.win); u.nWinI.value = base.win * (L.winI ?? 1);
  }
  // Camera: a real one, free in space. fov is horizontal, for 36 mm wide film.
  function shoot(pos, target, mm, { roll = 0, sx = 0, sy = 0 } = {}) {
    lab.filmCam = (w, h, jx, jy) => {
      const c = lab.perspective; c.position.copy(pos); c.up.set(Math.sin(roll), Math.cos(roll), 0); c.lookAt(target); c.updateMatrixWorld(true); c.up.set(0, 1, 0);
      const n = 1, f = 900, hw = n * 18 / mm, hh = hw * h / w; let l = -hw + sx * 2 * hw, r = hw + sx * 2 * hw, b = -hh + sy * 2 * hh, t = hh + sy * 2 * hh; const dx = jx * (r - l) / w, dy = jy * (t - b) / h;
      c.projectionMatrix.makePerspective(l + dx, r + dx, t + dy, b + dy, n, f); c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); c.userData.distance = pos.distanceTo(target); c.userData.unit = n; return c;
    };
  }
  const shots = window.PALACE = { lights, shoot, warm, v, mix3, lerp, ramp, ss, bez, cl, list: {} };
  let ex = null;
  window.paint = async (W, H, S, stars = 1) => {
    if (!ex || ex.width !== W || ex.height !== H) { ex?.dispose(); ex = new lab.pipeline.constructor(lab.renderer); ex.setSize(W, H); }
    lab.exporting = 1; lab.interacting = false; ex.reset(); night.n.stars = stars; night.passes.prep.uniforms.filmStars.value = stars ? 60 : 0;
    for (let i = 0; i < S; i++) lab.renderSample(ex, W, H, [0, 0, 0, 0]);
    const RT = lab.pipeline.sceneRT.constructor, out = new RT(W, H, { depthBuffer: false }); ex.present(out, lab.gradeOf(), 0, true); const px = new Uint8Array(W * H * 4); lab.renderer.readRenderTargetPixels(out, 0, 0, W, H, px); out.dispose(); lab.renderer.setRenderTarget(null);
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), im = x.createImageData(W, H); for (let y = 0; y < H; y++) im.data.set(px.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4);
    const l = document.createElement('canvas'); l.width = W; l.height = H; l.getContext('2d').putImageData(im, 0, 0); if (window.BACK) { x.fillStyle = window.BACK; x.fillRect(0, 0, W, H); } x.drawImage(l, 0, 0); return c;
  };
  window.BACK = '#050506';
})();
