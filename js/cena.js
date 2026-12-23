// Simulador do paraquedas CanSat. Copyright (C) 2026 Equipa Lettuse Fly
// SPDX-License-Identifier: GPL-3.0-or-later

// Cena 3D em canvas. Unidades: metros. Origem na base da lata, y para cima, z para longe da câmara.
const rnd = ((s) => () => (
  (s = (Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9) | 0),
  ((s ^ (s >>> 13)) >>> 0) / 4294967296
))(20261223);
const pick = (a) => a[Math.floor(rnd() * a.length)],
  between = (a, b) => a + rnd() * (b - a);
const inIsland = (x, z) => (x / 6200) ** 2 + ((z - 1200) / 4300) ** 2 < 0.9;
const FIELDS = [];
for (let z = -600; z < 5600; z += 190)
  for (let x = -6200; x < 6200; x += 260) {
    const d = ((z / 190) & 1) * 110;
    FIELDS.push([
      x + d + between(-14, 14),
      z,
      250,
      182,
      x < 0 && x > -300 && z < 150 && z > -200
        ? '#7dab4d'
        : pick([
            '#7fae4e',
            '#8fb95a',
            '#6c9d46',
            '#a9b965',
            '#5f9142',
            '#b9bd74',
            '#79a850',
            '#94ad58',
          ]),
    ]);
  }
const scatter = (n, x0, z0, z1, f) => {
  const a = [];
  while (a.length < n) {
    const z = z0 + (z1 - z0) * rnd() ** 2,
      x = between(-1, 1) * (x0 + z * 0.9);
    if (inIsland(x, z)) a.push(f(x, z));
  }
  return a.sort((p, q) => q[1] - p[1]);
};
const TREES = scatter(260, 40, 75, 3200, (x, z) => [
  x,
  z,
  between(4, 8),
  pick(['#3f7136', '#4b7f3d', '#356330']),
]);
const HOUSES = scatter(34, 300, 500, 3400, (x, z) => [x, z, between(9, 16)]);
const TUFTS = scatter(1100, 1.6, -0.25, 24, (x, z) => [
  x,
  z,
  between(0.014, 0.042),
  pick(['#4f8638', '#79ad4f', '#3f7431', '#93bf5c']),
  between(-0.4, 0.4),
]);
const CLOUDS = [...Array(17)]
  .map((_, i) => [
    between(-1.1, 1.1),
    i < 11 ? between(230, 1150) : between(1500, 4300),
    between(900, 4200),
    between(320, 680),
    i % 3,
  ])
  .sort((a, b) => b[2] - a[2]);
const PUFF = [0, 1, 2].map(() => {
  const c = document.createElement('canvas');
  c.width = 320;
  c.height = 170;
  const g = c.getContext('2d');
  for (let i = 0; i < 26; i++) {
    const u = between(-1, 1),
      r = (1 - u * u * 0.75) * between(30, 52),
      x = 160 + u * 105,
      y = 112 - (1 - u * u) * between(0, 46),
      q = g.createRadialGradient(x, y - r * 0.2, 0, x, y, r);
    q.addColorStop(0, 'rgba(255,255,255,.8)');
    q.addColorStop(0.55, 'rgba(250,253,255,.42)');
    q.addColorStop(1, 'rgba(240,248,253,0)');
    g.fillStyle = q;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  g.globalCompositeOperation = 'source-atop';
  const q = g.createLinearGradient(0, 40, 0, 165);
  q.addColorStop(0, 'rgba(120,150,180,0)');
  q.addColorStop(1, 'rgba(120,150,180,.5)');
  g.fillStyle = q;
  g.fillRect(0, 0, 320, 170);
  return c;
});
const rgb = (c, k, add = 0) =>
  `rgb(${c.map((v) => Math.max(0, Math.min(255, v * k + add)) | 0).join()})`;
const LIGHT = ((v) => v.map((x) => x / Math.hypot(...v)))([0.55, 0.62, -0.56]);
// Choque: torrões, ervas e pó. hit = segundos desde o embate (-1 no ar)
const BITS = [...Array(54)].map((_, i) => ({
  A: between(0, 6.283),
  v: between(0.15, 1),
  up: between(0.7, 2.5),
  s: between(0.0022, 0.0065),
  c: i % 3 ? pick(['#6d4f31', '#85643f', '#5a4128']) : pick(['#4f8638', '#79ad4f']),
  g: i % 3 === 0,
  r: between(-9, 9),
}));
const DUST = [...Array(16)].map(() => ({
  A: between(0, 6.283),
  v: between(0.25, 0.75),
  s: between(0.05, 0.11),
  up: between(0.03, 0.16),
}));
let lastH = 0,
  hit = -1;
// Lata depois do embate: dois ressaltos e tombo. vf = velocidade de chegada
function pose(u, vf) {
  const v1 = Math.min(1.75, vf * 0.2),
    t1 = (2 * v1) / 9.81,
    v2 = v1 * 0.36,
    t2 = (2 * v2) / 9.81,
    y = u < t1 ? v1 * u - 4.905 * u * u : u < t1 + t2 ? v2 * (u - t1) - 4.905 * (u - t1) ** 2 : 0,
    q = Math.min(1, u / (t1 + t2 + 0.22)),
    e = q * q * (3 - 2 * q),
    k = Math.max(0, u - t1 - t2 - 0.22);
  return {
    y,
    phi: (Math.PI / 2) * (q < 1 ? e : 1 - 0.09 * Math.exp(-7 * k) * Math.abs(Math.sin(15 * k))),
    d: 0.075 * (1 - Math.exp(-2.6 * u)),
  };
}
function scene(h) {
  lastH = h;
  const u = landed ? Math.max(0, hit) : 0,
    fold = Math.max(0, Math.min(1, (u - 0.22) / 1.5));
  const v = $('scene'),
    w = v.clientWidth,
    H = v.clientHeight,
    o = S;
  if (!w || !o) return;
  const dpr = Math.min(2, devicePixelRatio || 1);
  if (v.width !== Math.round(w * dpr) || v.height !== Math.round(H * dpr)) {
    v.width = Math.round(w * dpr);
    v.height = Math.round(H * dpr);
  }
  const c = v.getContext('2d');
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.clearRect(0, 0, w, H);
  if (landed) {
    const m = Math.min(11, S.vf * 1.15) * Math.exp(-6.5 * u);
    c.translate(m * 0.6 * Math.sin(u * 47), m * Math.cos(u * 61));
  }
  c.lineJoin = c.lineCap = 'round';
  const night = getComputedStyle(document.body).backgroundColor.match(/\d+/g)[0] < 128,
    still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const CR = 0.033,
    CH = 0.097,
    a = o.diam / 2000,
    b = a * o.exc,
    dist = o.dist / 1000,
    tall = CH + dist + b,
    cx = w / 2;
  // Escala: tudo em proporção real, a caber entre os números e o botão
  const yb = H - 104,
    k = Math.min((yb - 112) / tall, (w * 0.6) / (2 * a), 1500),
    Hz = H * 0.56,
    f = Math.max(w, H) * 1.15,
    Z = f / k,
    cam = (yb - Hz) / k,
    eye = h + cam;
  const pj = (x, y, z) => {
      const s = f / (z + Z);
      return [cx + x * s, Hz - (y - cam) * s, s];
    },
    gp = (x, z) => pj(x, -h, z);
  const zn = Math.max(((f * eye) / (H - Hz)) * 0.92 - Z, -Z * 0.6);
  // Mar, ilha e campos
  let g = c.createLinearGradient(0, Hz, 0, H);
  g.addColorStop(0, '#a9d3e3');
  g.addColorStop(0.12, '#5fa6c4');
  g.addColorStop(1, '#2f7ea6');
  c.fillStyle = g;
  c.fillRect(-12, Hz, w + 24, H - Hz + 14);
  const poly = (p, s) => {
    c.beginPath();
    p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    if (s) {
      c.fillStyle = s;
      c.fill();
    }
  };
  const coast = [];
  for (let i = 0; i <= 72; i++) {
    const t = (Math.PI * 2 * i) / 72,
      r = 1 + 0.05 * Math.sin(5 * t + 1) + 0.035 * Math.sin(11 * t);
    coast.push(gp(6200 * r * Math.cos(t), Math.max(zn, 1200 + 4300 * r * Math.sin(t))));
  }
  c.save();
  poly(coast, '#86ad55');
  c.strokeStyle = '#efe6c6';
  c.lineWidth = 2;
  c.stroke();
  c.clip();
  for (const [x, z, fw, fd, s] of FIELDS) {
    if (z + fd < zn) continue;
    const z0 = Math.max(z, zn),
      p = gp(x, z0),
      q = gp(x + fw, z0);
    if ((q[0] < 0 && gp(x + fw, z + fd)[0] < 0) || (p[0] > w && gp(x, z + fd)[0] > w)) continue;
    const r = gp(x + fw, z + fd),
      u = gp(x, z + fd);
    if (p[1] - u[1] < 0.4) continue;
    poly([p, q, r, u], s);
  }
  c.restore();
  // Nuvens: ficam para trás à medida que a lata desce. As que estão acima do horizonte passam por trás da serra
  const clouds = (up) => {
    for (const [x, y, z, s, i] of CLOUDS) {
      const [px, py, m] = pj(x * z * 0.75, y - h, z),
        q = s * m;
      if (py < Hz - 20 != !!up || py > H + q || py < -q || px < -q || px > w + q) continue;
      c.globalAlpha = night ? 0.35 : 0.95;
      c.drawImage(PUFF[i], px - q / 2, py - q * 0.3, q, q * 0.53);
      c.globalAlpha = 1;
    }
  };
  clouds(1);
  // Serra ao fundo
  for (const [z, s, hs] of [
    [5100, '#86ab84', [90, 240, 410, 580, 470, 330, 360, 210, 120]],
    [4500, '#6c9a5c', [40, 90, 130, 100, 170, 240, 190, 110, 50]],
  ]) {
    const n = hs.length - 1,
      p = hs.map((y, i) => pj(-4600 + (9200 * i) / n + (z === 4500 ? 900 : -300), y * 0.75 - h, z)),
      e0 = gp(-5300, z),
      e1 = gp(5600, z);
    c.beginPath();
    c.moveTo(e0[0], e0[1]);
    let l = e0;
    for (const q of p) {
      c.quadraticCurveTo(l[0], l[1], (l[0] + q[0]) / 2, (l[1] + q[1]) / 2);
      l = q;
    }
    c.lineTo(l[0], l[1]);
    c.lineTo(e1[0], e1[1]);
    c.closePath();
    const y0 = pj(0, 440 - h, z)[1],
      gr = c.createLinearGradient(0, y0, 0, e0[1]);
    gr.addColorStop(0, s);
    gr.addColorStop(1, '#8db55c');
    c.fillStyle = gr;
    c.fill();
  }
  // Bruma no horizonte
  g = c.createLinearGradient(0, Hz - 60, 0, Hz + 110);
  g.addColorStop(0, 'rgba(226,241,248,0)');
  g.addColorStop(0.36, 'rgba(226,241,248,.75)');
  g.addColorStop(1, 'rgba(226,241,248,0)');
  c.fillStyle = g;
  c.globalAlpha = 0.3 + 0.7 * Math.min(1, h / 200);
  c.fillRect(0, Hz - 60, w, 170);
  c.globalAlpha = 1;
  for (const [x, z, s] of HOUSES) {
    if (z < zn) continue;
    const [px, py, m] = gp(x, z),
      q = s * m;
    if (q < 1.2 || px < -q || px > w + q) continue;
    c.fillStyle = '#fbf8ef';
    c.fillRect(px - q / 2, py - q * 0.45, q, q * 0.45);
    poly(
      [
        [px - q * 0.58, py - q * 0.45],
        [px, py - q * 0.78],
        [px + q * 0.58, py - q * 0.45],
      ],
      '#cf6a3f',
    );
  }
  for (const [x, z, s, col] of TREES) {
    if (z < zn) continue;
    const [px, py, m] = gp(x, z),
      q = s * m;
    if (q < 1.4 || px < -q || px > w + q || py - q > H) continue;
    c.fillStyle = 'rgba(20,45,20,.25)';
    c.beginPath();
    c.ellipse(px - q * 0.18, py, q * 0.5, q * 0.13, 0, 0, 7);
    c.fill();
    if (q > 10) {
      c.fillStyle = '#6b5236';
      c.fillRect(px - q * 0.04, py - q * 0.42, q * 0.08, q * 0.42);
    }
    const bl =
      q < 9
        ? [[0, 0.58, 0.4]]
        : [
            [-0.24, 0.5, 0.25],
            [0.25, 0.5, 0.24],
            [-0.1, 0.74, 0.25],
            [0.13, 0.7, 0.26],
            [0, 0.54, 0.3],
          ];
    c.fillStyle = col;
    for (const [u, t, e] of bl) {
      c.beginPath();
      c.arc(px + u * q, py - t * q, e * q, 0, 7);
      c.fill();
    }
    if (q > 9) {
      c.fillStyle = 'rgba(225,240,140,.17)';
      for (const [u, t, e] of bl.slice(1, 4)) {
        c.beginPath();
        c.arc(px + (u + 0.05) * q, py - (t + 0.06) * q, e * q * 0.66, 0, 7);
        c.fill();
      }
    }
  }
  clouds(0);
  const reach = (dist + b) * 0.62,
    side = Math.min(1, (w * 0.5 - 14) / ((reach + 0.12) * k)),
    turn = Math.acos(side * 0.97),
    ps = landed ? pose(u, o.vf) : { y: 0, phi: 0, d: 0 },
    at0 = [ps.d * Math.cos(turn), ps.d * Math.sin(turn)];
  // Relva perto do chão e sombra
  if (h < 14) {
    for (const [x, z, s, col, l] of TUFTS) {
      const [px, py, m] = gp(x, z - 0.2),
        q = s * m;
      if (q < 0.8 || px < -q || px > w + q || py - q > H || z - 0.2 + Z < 0.2) continue;
      c.strokeStyle = col;
      c.lineWidth = Math.max(0.7, q * 0.09);
      c.beginPath();
      for (const d of [-0.45, -0.1, 0.3]) {
        c.moveTo(px + d * q * 0.35, py);
        c.quadraticCurveTo(px + d * q * 0.5, py - q * 0.6, px + (d + l) * q * 0.7, py - q);
      }
      c.stroke();
    }
    if (landed) {
      const [px, py, m] = gp(0, 0),
        z = CR * 1.7 * Math.min(1, u * 14);
      c.fillStyle = 'rgba(84,60,36,.75)';
      c.beginPath();
      c.ellipse(px, py, z * m, z * m * 0.24, 0, 0, 7);
      c.fill();
    }
    const [px, py, m] = landed ? gp(...at0) : gp(0, 0),
      up = landed ? ps.y : 0,
      sf = Math.sin(ps.phi);
    c.fillStyle = `rgba(15,35,15,${0.42 * (1 - h / 14) * (1 - up * 2)})`;
    c.beginPath();
    c.ellipse(
      px,
      py,
      (CR * 1.45 + sf * CH * 0.32 + h * 0.02 + up * 0.2) * m,
      (CR * 1.45 + h * 0.02 + up * 0.1) * m * 0.26,
      0,
      0,
      7,
    );
    c.fill();
  }
  if (night) {
    c.fillStyle = 'rgba(8,22,44,.5)';
    c.fillRect(-12, -12, w + 24, H + 24);
  }
  // Balanço e rotação; abranda junto ao chão
  const T = still ? 0 : performance.now() / 1000,
    q = h / o.alt,
    amp = landed ? 0 : Math.min(1, q / 0.05) * (q >= 1 ? 0.35 : 1),
    yaw = landed ? S.yaw || 0 : (S.yaw = T * 0.35),
    ax = amp * 0.1 * Math.sin(T * 1.7),
    az = amp * 0.12 * Math.sin(T * 1.25 + 1),
    br = landed ? 0 : 0.018 * Math.sin(T * 6);
  if (!landed && q < 1 && !still) {
    c.strokeStyle = 'rgba(255,255,255,.3)';
    c.lineWidth = 1.2;
    c.beginPath();
    for (let i = 0; i < 9; i++) {
      const u = (i * 0.618) % 1,
        x = u * w,
        y = H - ((T * (0.9 + u * 0.5) + i * 0.37) % 1) * (H + 90),
        l = 30 + 50 * u;
      c.moveTo(x, y);
      c.lineTo(x, y + l);
    }
    c.stroke();
  }
  const py0 = CH + dist,
    rot = ([x, y, z], s = 0) => {
      y -= py0;
      let y1 = y * Math.cos(az) + x * Math.sin(az),
        x1 = x * Math.cos(az) - y * Math.sin(az),
        z1 = z * Math.cos(ax) + y1 * Math.sin(ax);
      y1 = y1 * Math.cos(ax) - z * Math.sin(ax);
      return [x1, y1 + py0, z1];
    };
  // Depois de aterrar, o paraquedas tomba para o lado e esvazia
  const F = fold * fold * (3 - 2 * fold),
    slack = landed ? 1 - Math.exp(-8 * u) : 0;
  const canP = (p) => {
      if (!landed) return rot(p);
      const D = [Math.cos(turn), Math.sin(turn)],
        q = p[0] * D[0] + p[2] * D[1],
        n = -p[0] * D[1] + p[2] * D[0],
        y = p[1] - CH / 2,
        S1 = Math.sin(ps.phi),
        C1 = Math.cos(ps.phi),
        q1 = q * C1 + y * S1 + ps.d;
      return [
        q1 * D[0] - n * D[1],
        -q * S1 + y * C1 + (CH / 2) * Math.abs(C1) + CR * S1 + ps.y,
        q1 * D[1] + n * D[0],
      ];
    },
    tie = canP([0, CH + 0.006, 0]);
  const lay = (p) => {
    const [x, y, z] = rot(p);
    if (!landed) return [x, y, z];
    const t = F * 1.62,
      l = (y - CH) * (1 - 0.12 * F) - dist * 0.3 * slack,
      X = l * Math.sin(t) + x * Math.cos(t) * (1 - 0.1 * F),
      Y = tie[1] * (1 - F * 0.8) + l * Math.cos(t) - x * Math.sin(t),
      low = 0.004 + Math.max(0, Y + a * 0.9 * F) * (1 - 0.72 * F),
      yy = Math.max(0.002, Y + (low - Y) * F);
    return [
      tie[0] + X * Math.cos(turn * F) - z * Math.sin(turn * F),
      yy,
      tie[2] + z * Math.cos(turn * F) * (1 + 0.1 * F) + X * Math.sin(turn * F),
    ];
  };
  const sh = (n, lo = 0.62, hi = 0.5) =>
    lo + hi * Math.max(0, n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]);
  const nrm = (A, B, C) => {
    const u = B.map((x, i) => x - A[i]),
      t = C.map((x, i) => x - A[i]),
      n = [u[1] * t[2] - u[2] * t[1], u[2] * t[0] - u[0] * t[2], u[0] * t[1] - u[1] * t[0]],
      l = Math.hypot(...n) || 1;
    return n.map((x) => x / l);
  };
  const dim = night ? 0.86 : 1,
    P2 = (p) => pj(...p),
    facing = (A, n) => n[0] * A[0] + n[1] * (A[1] - cam) + n[2] * (A[2] + Z) < 0;
  // Tecido: gomos com volume, costuras claras, avesso mais escuro
  const n = o.pan,
    M = n > 14 ? 3 : 6,
    N = 10,
    tm = Math.acos(o.spill / o.diam),
    pt = (i, u, j) => {
      const t = tm * (j ? 0.045 + (0.955 * (j - 1)) / (N - 1) : 0),
        e = Math.sin(Math.PI * u),
        r =
          a * Math.cos(t) * (1 + (0.055 * e - 0.02) * (1 - (j / N) * 0.5)) * (1 + br * (1 - j / N)),
        A = (2 * Math.PI * (i + u)) / n + yaw;
      return lay([
        r * Math.cos(A),
        py0 + b * Math.sin(t) + a * 0.05 * e * (1 - t / tm) ** 3,
        r * Math.sin(A),
      ]);
    };
  const Q = [];
  for (let i = 0; i < n; i++) {
    const C = [];
    for (let m = 0; m <= M; m++) C.push([...Array(N + 1)].map((_, j) => pt(i, m / M, j)));
    for (let m = 0; m < M; m++)
      for (let j = 0; j < N; j++) {
        const A = C[m][j],
          B = C[m + 1][j],
          D = C[m + 1][j + 1],
          E = C[m][j + 1];
        Q.push([A[2] + B[2] + D[2] + E[2], A, B, D, E, i, m, j]);
      }
  }
  Q.sort((p, q) => q[0] - p[0]);
  const cloth = () => {
    for (const [, A, B, D, E, i, m, j] of Q) {
      let nn = nrm(A, E, B);
      const out = facing(A, nn),
        base = j === 0 ? [250, 240, 224] : i % 2 ? [236, 74, 44] : [214, 44, 30];
      if (!out) nn = nn.map((x) => -x);
      const s = out ? sh(nn, 0.66, 0.5) : 0.5 + 0.16 * Math.max(0, nn[1] + 0.6),
        col = rgb(base, s * dim, out ? 6 : 0),
        p = [A, B, D, E].map(P2);
      poly(p, col);
      c.strokeStyle = col;
      c.lineWidth = 0.8;
      c.stroke();
      if (m === 0) {
        c.strokeStyle = out ? `rgba(255,238,220,${0.85 * dim})` : 'rgba(120,20,10,.55)';
        c.lineWidth = Math.max(0.8, k * 0.0018);
        c.beginPath();
        c.moveTo(p[0][0], p[0][1]);
        c.lineTo(p[3][0], p[3][1]);
        c.stroke();
      }
      if (j === N - 1 && o.spill > 0) {
        c.strokeStyle = `rgba(255,238,220,${0.9 * dim})`;
        c.lineWidth = Math.max(0.8, k * 0.0025);
        c.beginPath();
        c.moveTo(p[3][0], p[3][1]);
        c.lineTo(p[2][0], p[2][1]);
        c.stroke();
      }
    }
  };
  const ropes = () => {
    const e = P2(tie);
    for (let i = 0; i < n; i++) {
      const m = pt(i, 0, 0),
        p = P2(m),
        sag = F * k * 0.03 * (1 + (i % 3)),
        bow = slack * (1 - F) * 0.55 * (p[0] - e[0] + (i % 2 ? 6 : -6));
      c.strokeStyle =
        m[2] > 0 ? `rgba(70,82,90,${night ? 0.8 : 0.6})` : night ? '#e8eef0' : '#2b3a42';
      c.lineWidth = Math.max(0.8, k * (m[2] > 0 ? 0.0011 : 0.0016));
      c.beginPath();
      c.moveTo(p[0], p[1]);
      c.quadraticCurveTo(
        (p[0] + e[0]) / 2 + bow,
        Math.min((p[1] + e[1]) / 2 + sag + slack * (1 - F) * k * 0.05, H),
        e[0],
        e[1],
      );
      c.stroke();
    }
  };
  // Lata: manga verde com folhas em relevo, base branca, tampa com aberturas
  const can = () => {
    const W = 72,
      cyl = (A, y, r = CR) => canP([r * Math.cos(A + yaw), y, r * Math.sin(A + yaw)]),
      GREEN = [118, 178, 72],
      WHITE = [246, 245, 238],
      yW = 0.0215;
    const strip = (A0, A1, y0, y1, base, r = CR) => {
      const p = [cyl(A0, y0, r), cyl(A1, y0, r), cyl(A1, y1, r), cyl(A0, y1, r)],
        A = (A0 + A1) / 2,
        o0 = canP([0, y0, 0]),
        m = cyl(A, y0, r),
        nn = m.map((x, i) => (x - o0[i]) / r);
      if (!facing(m, nn)) return;
      const spec = Math.max(0, nn[0] * 0.36 + nn[1] * 0.1 - nn[2] * 0.93) ** 26 * 46,
        col = rgb(base, sh(nn, 0.5, 0.62) * dim, spec * dim);
      const z = p.map(P2);
      poly(z, col);
      c.strokeStyle = col;
      c.lineWidth = 0.8;
      c.stroke();
    };
    for (let i = 0; i < W; i++) {
      const A = (2 * Math.PI * i) / W,
        B = (2 * Math.PI * (i + 1)) / W;
      strip(A, B, 0.0015, yW, WHITE);
      strip(A, B, yW, CH - 0.0012, GREEN);
      strip(A, B, CH - 0.005, CH, [98, 156, 58], CR * 1.012);
      strip(A, B, yW - 0.0006, yW + 0.0006, [88, 120, 64], CR * 1.004);
    }
    const line = (pts, lw, dark, light) => {
      for (const [col, off] of [
        [light, 0.0007],
        [dark, 0],
      ]) {
        c.strokeStyle = col;
        c.lineWidth = lw * k;
        c.beginPath();
        let on = 0;
        for (const [A, y] of pts) {
          const p = cyl(A, y - off, CR * 1.003),
            o0 = canP([0, y, 0]),
            nn = p.map((x, i) => (x - o0[i]) / CR);
          if (facing(p, nn)) {
            const z = P2(p);
            on ? c.lineTo(z[0], z[1]) : c.moveTo(z[0], z[1]);
            on = 1;
          } else on = 0;
        }
        c.stroke();
      }
    };
    const L = 8,
      dA = (2 * Math.PI) / L,
      seg = (A0, y0, A1, y1) =>
        [0, 0.25, 0.5, 0.75, 1].map((t) => [
          A0 + (A1 - A0) * t,
          y0 + (y1 - y0) * t + 0.0016 * Math.sin(Math.PI * t),
        ]);
    for (let i = 0; i < L; i++) {
      const A = i * dA;
      line(
        [
          [A, yW + 0.003],
          [A, 0.05],
          [A, CH - 0.007],
        ],
        0.0011,
        'rgba(48,92,28,.8)',
        'rgba(214,240,170,.55)',
      );
      for (let y = yW + 0.004; y < CH - 0.02; y += 0.0085)
        for (const s of [-1, 1])
          line(
            seg(A, y, A + s * dA * 0.47, y + 0.0105),
            0.0007,
            'rgba(56,102,32,.62)',
            'rgba(214,240,170,.4)',
          );
      for (let y = 0.003; y < yW - 0.008; y += 0.006)
        for (const s of [-1, 1])
          line(
            seg(A, y, A + s * dA * 0.47, y + 0.0065),
            0.0006,
            'rgba(150,150,138,.7)',
            'rgba(255,255,255,.6)',
          );
    }
    for (let i = 0; i < 6; i++) {
      const A = (i * Math.PI) / 3 + 0.3;
      line(
        [-0.16, -0.08, 0, 0.08, 0.16].map((t) => [A + t, CH - 0.0095]),
        0.0024,
        'rgba(24,46,18,.9)',
        'rgba(24,46,18,0)',
      );
    }
    const ring = (r, y) =>
      [...Array(40)].map((_, i) =>
        P2(canP([r * Math.cos((i * Math.PI) / 20), y, r * Math.sin((i * Math.PI) / 20)])),
      );
    const top = canP([0, CH, 0]),
      up = canP([0, CH + 1, 0]).map((x, i) => x - top[i]);
    if (facing(top, up)) {
      poly(ring(CR * 1.012, CH), rgb([140, 198, 88], sh(up, 0.6, 0.5) * dim));
      poly(ring(CR * 0.8, CH), rgb([112, 170, 66], sh(up, 0.6, 0.5) * dim));
      poly(ring(CR * 0.3, CH + 0.002), rgb([150, 206, 98], sh(up, 0.6, 0.5) * dim));
    }

    const bt = canP([0, 0, 0]),
      dn = canP([0, -1, 0]).map((x, i) => x - bt[i]);
    if (facing(bt, dn)) poly(ring(CR, 0), rgb([232, 230, 220], sh(dn, 0.62, 0.4) * dim));
    const e = P2(tie);
    c.strokeStyle = '#c9d0d3';
    c.lineWidth = Math.max(1, k * 0.0018);
    c.beginPath();
    c.arc(e[0], e[1], Math.max(1.5, k * 0.0035), 0, 7);
    c.stroke();
  };
  if (F > 0.3) {
    cloth();
    ropes();
    can();
  } else {
    can();
    ropes();
    cloth();
  }
  if (landed) {
    const E = Math.max(0.35, Math.min(1.35, o.vf / 8.4)),
      blade = (x, z, i) => {
        const [px, py] = gp(x, z),
          q = k * (0.012 + 0.007 * Math.abs(Math.sin(i * 5)));
        c.strokeStyle = ['#4f8638', '#79ad4f', '#3f7431'][i % 3];
        c.lineWidth = Math.max(1, k * 0.0014);
        c.beginPath();
        c.moveTo(px, py + 2);
        c.quadraticCurveTo(px, py - q * 0.6, px + Math.sin(i * 3) * q * 0.4, py - q);
        c.stroke();
      };
    c.globalAlpha = Math.min(1, u * 3);
    for (let i = 0; i < 11; i++)
      blade(
        at0[0] + (i - 5) * 0.0125 + 0.002 * Math.sin(i * 9),
        at0[1] - CR - 0.006 - 0.004 * (i % 2),
        i,
      );
    c.globalAlpha = 1;
    // Onda, pó e torrões do embate
    if (u < 0.45) {
      const q = u / 0.45,
        [px, py, m] = gp(0, 0),
        z = (0.05 + 0.3 * E * q) * m;
      c.strokeStyle = `rgba(255,250,225,${0.6 * (1 - q)})`;
      c.lineWidth = k * 0.006 * (1 - q) + 0.5;
      c.beginPath();
      c.ellipse(px, py, z, z * 0.24, 0, 0, 7);
      c.stroke();
    }
    if (u < 1.7)
      for (const D of DUST) {
        const q = u / 1.7,
          ex = D.v * E * 0.32 * (1 - Math.exp(-4.5 * u)),
          [px, py] = pj(
            ex * Math.cos(D.A),
            0.012 + D.up * E * (1 - Math.exp(-2.5 * u)),
            ex * Math.sin(D.A),
          ),
          z = k * D.s * (0.35 + 1.1 * Math.sqrt(q)),
          gd = c.createRadialGradient(px, py, 0, px, py, z),
          al = 0.55 * E * (1 - q) ** 1.6 * Math.min(1, u * 25);
        gd.addColorStop(0, `rgba(196,172,132,${al})`);
        gd.addColorStop(1, 'rgba(196,172,132,0)');
        c.fillStyle = gd;
        c.fillRect(px - z, py - z, z * 2, z * 2);
      }
    for (const B of BITS) {
      const tl = (2 * B.up * E) / 9.81,
        t = Math.min(u, tl),
        d = 0.03 + B.v * E * t,
        y = B.up * E * t - 4.905 * t * t,
        [px, py] = pj(d * Math.cos(B.A), Math.max(0, y) + 0.002, d * Math.sin(B.A) - 0.02),
        z = B.s * k;
      c.save();
      c.translate(px, py);
      c.rotate(B.r * t);
      c.fillStyle = B.c;
      B.g
        ? c.fillRect(-z * 1.1, -z * 0.16, z * 2.2, z * 0.32)
        : (c.beginPath(), c.ellipse(0, 0, z * 0.62, z * 0.45, 0, 0, 7), c.fill());
      c.restore();
    }
  }
}
