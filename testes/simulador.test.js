// Corre com: node --test testes/*.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const codigo = ['fisica', 'gomo', 'molde']
  .map((n) => fs.readFileSync(path.join(__dirname, '..', 'js', `${n}.js`), 'utf8'))
  .join('\n');
const nf = (x, d = 1) => x.toFixed(d);
const { G, RHO, CDT, mid, ratio, fall, gore, tiles, pdf, svgFile } = vm.runInNewContext(
  `${codigo}\n;({ G, RHO, CDT, mid, ratio, fall, gore, tiles, pdf, svgFile })`,
  { nf },
);
const perto = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} devia estar a ${tol} de ${b}`);
const base = { diam: 280, spill: 28, exc: 0.7, pan: 8, seam: 10 };

function velocidade({ diam, spill, exc }, massa) {
  const k = ratio(exc);
  const boca = (Math.PI * (diam / 2000) ** 2) * (1 - (spill / diam) ** 2);
  return Math.sqrt((2 * massa * G) / (RHO * mid(k, CDT.mid) * k * boca));
}

test('a área de tecido vai do disco plano ao hemisfério', () => {
  perto(ratio(1), 2, 1e-6);
  perto(ratio(0.001), 1, 1e-3);
});

test('os coeficientes coincidem com as fontes nas formas conhecidas', () => {
  perto(mid(1, CDT.mid), 0.775, 1e-9);
  perto(mid(4 / 3, CDT.mid), 0.775 * 1.145, 1e-9);
  perto(mid(2, CDT.mid), 0.695, 1e-9);
});

test('280 mm e 350 g dão cerca de 8,4 m/s e 117 s de 1000 m', () => {
  const q = fall(velocidade(base, 0.35), 1000);
  perto(q.vf, 8.41, 0.02);
  perto(q.T, 117, 1);
});

test('mais furo desce mais depressa', () => {
  assert.ok(velocidade({ ...base, spill: 56 }, 0.35) > velocidade(base, 0.35));
});

test('o painel de 280 mm tem as medidas esperadas', () => {
  const g = gore(base);
  perto(g.w0, (Math.PI * 280) / 8, 1e-6);
  perto(g.L, 174.4, 0.1);
  perto(g.W, 130, 0.5);
  perto(g.H, 194.4, 0.1);
});

test('um hemisfério sem furo tem um quarto de circunferência de comprimento', () => {
  perto(gore({ ...base, exc: 1, spill: 0 }).L, (Math.PI * 280) / 4, 0.01);
});

test('o molde sai em PDF e SVG, e reparte-se por folhas quando não cabe', () => {
  const o = { ...base, gore: gore(base) };
  assert.equal(tiles(o.gore).length, 1);
  assert.equal(String.fromCharCode(...pdf(o).slice(0, 5)), '%PDF-');
  assert.match(svgFile(o), /^<svg /);
  assert.ok(tiles(gore({ ...base, diam: 900 })).length > 1);
});
