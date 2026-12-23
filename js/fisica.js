// Simulador do paraquedas CanSat. Copyright (C) 2026 Equipa Lettuse Fly
// SPDX-License-Identifier: GPL-3.0-or-later

// Aceleração da gravidade, m/s²
const G = 9.81;
// Coeficiente do tecido (sobre a área de tecido) para tecido/boca = 1 (plano), 4/3 (semi-hemisfério do PDF) e 2 (hemisfério)
// Plano 0,75-0,80 e hemisfério 0,62-0,77: ESA. Semi-hemisfério: +14,5% sobre o plano (Knacke). lo: sem esse ganho
const RHO = 1.225,
  CDT = {
    lo: [0.75, 0.75 - 0.13 / 3, 0.62],
    mid: [0.775, 0.775 * 1.145, 0.695],
    hi: [0.8, 0.8 * 1.145, 0.77],
  };
function mid(k, [a, b, c]) {
  return k < 4 / 3 ? a + (b - a) * (k - 1) * 3 : b + (c - b) * (k - 4 / 3) * 1.5;
}
// Tecido/boca de uma meia elipsoide de altura e x raio (sem furo): 2 no hemisfério
function ratio(e) {
  const x = Math.sqrt(1 - e * e);
  return x < 1e-4 ? 2 : 1 + ((e * e) / x) * Math.atanh(x);
}
// Queda desde o repouso, com a densidade do ar a mudar com a altura (atmosfera padrão). Cada passo usa a solução exata
function fall(vt0, alt) {
  const dens = (h) => Math.pow(1 - 2.25577e-5 * h, 4.2559),
    dt = Math.max(0.01, alt / vt0 / 4000),
    p = [[0, 0, alt]];
  let t = 0,
    v = 0,
    h = alt;
  for (;;) {
    const vt = vt0 / Math.sqrt(dens(h)),
      x = (G * dt) / vt,
      q = v / vt,
      th = Math.tanh(x),
      dh =
        ((vt * vt) / G) *
        (x + Math.log((1 + q) / 2) + Math.log1p(((1 - q) / (1 + q)) * Math.exp(-2 * x))),
      w = (vt * (q + th)) / (1 + q * th);
    if (dh >= h) {
      const f = h / dh;
      t += dt * f;
      v += (w - v) * f;
      p.push([t, v, 0]);
      return { T: t, vf: v, p, dt };
    }
    t += dt;
    v = w;
    h -= dh;
    p.push([t, v, h]);
  }
}
const at = (o, t) => {
  const { p, dt } = o.fall,
    i = Math.min(p.length - 2, Math.floor(t / dt)),
    a = p[i],
    b = p[i + 1],
    f = Math.min(1, (t - a[0]) / (b[0] - a[0]));
  return { v: a[1] + (b[1] - a[1]) * f, h: a[2] + (b[2] - a[2]) * f };
};
