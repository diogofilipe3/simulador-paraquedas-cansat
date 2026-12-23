// Simulador do paraquedas CanSat. Copyright (C) 2026 Equipa Lettuse Fly
// SPDX-License-Identifier: GPL-3.0-or-later

// A excentricidade (altura a dividir pelo raio) e o arco da elipse seguem o ChuteMaker, de Thomas Schmid (GPL-3.0):
// https://github.com/rckTom/ChuteMaker
// Gomo: meia largura = pi*r/n, comprimento = arco da elipse
function gore(o) {
  const a = o.diam / 2,
    b = a * o.exc,
    tm = Math.acos(o.spill / o.diam),
    N = 120,
    f = (t) => Math.hypot(a * Math.sin(t), b * Math.cos(t));
  const R = [];
  let L = 0;
  for (let i = 0; i <= N; i++) {
    const t = (tm * i) / N;
    if (i) L += ((f((tm * (i - 1)) / N) + 4 * f(t - tm / N / 2) + f(t)) * tm) / N / 6;
    R.push([(Math.PI * a * Math.cos(t)) / o.pan, L]);
  }
  const s = o.seam,
    Q = R.map((p, i) => {
      const u = R[Math.max(0, i - 1)],
        w = R[Math.min(N, i + 1)],
        dx = w[0] - u[0],
        dy = w[1] - u[1],
        l = Math.hypot(dx, dy);
      return [p[0] + (s * dy) / l, p[1] - (s * dx) / l];
    });
  const ext = (p, q, y) => [p[0] + ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1]), y];
  const inn = Q.filter((p) => p[1] > -s && p[1] < L + s);
  const cut = s ? [ext(Q[0], Q[1], -s), ...inn, ext(Q[N - 1], Q[N], L + s)] : R;
  const m = (r) => [...r, ...[...r].reverse().map(([x, y]) => [-x, y])];
  return {
    sew: m(R),
    cut: m(cut),
    L,
    w0: R[0][0] * 2,
    w1: R[N][0] * 2,
    W: Math.max(...cut.map((p) => p[0])) * 2,
    H: L + 2 * s,
  };
}
