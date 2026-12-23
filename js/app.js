// Simulador do paraquedas CanSat. Copyright (C) 2026 Equipa Lettuse Fly
// SPDX-License-Identifier: GPL-3.0-or-later

// Campos: id, nome, ajuda, unidade, valor inicial, mínimo, máximo, passo
const $ = (i) => document.getElementById(i);
const F = [
  ['diam', 'Diameter', 'Diâmetro', 'mm', 280, 50, 3000, 1],
  ['spill', 'Spill hole diameter', 'Furo no topo', 'mm', 28, 0, 1000, 1],
  ['exc', 'Excentricity', 'Altura ÷ raio', '', 0.7, 0.2, 1, 0.05],
  ['pan', 'Number of panels', 'Número de painéis', '', 8, 4, 24, 1],
  ['seam', 'Seam allowance', 'Margem de costura', 'mm', 10, 0, 50, 1],
  ['mass', 'Massa total', 'Lata com paraquedas', 'g', 350, 50, 2000, 1],
  ['alt', 'Altura da queda', '', 'm', 1000, 1, 5000, 1],
  ['lf', 'Corda ÷ diâmetro', 'Recomendado: 1,5 a 2', '', 1.5, 0.6, 5, 0.1],
  ['cd0', 'Coeficiente do tecido', 'Vazio = calculado pela forma', '', '', 0.3, 1.5, 0.01],
];
$('fields').innerHTML = F.map(
  ([i, n, s, u, v, a, b, st]) =>
    `<label for="${i}"><span>${n}${s ? `<small>${s}</small>` : ''}</span><span class="f"><input id="${i}" type="number" inputmode="decimal" value="${v}" min="${a}" max="${b}" step="${st}"><span>${u}</span></span></label>`,
).join('');
const nf = (x, d = 1) =>
  x.toLocaleString('pt-PT', { minimumFractionDigits: d, maximumFractionDigits: d });
let S = null,
  raf = 0,
  landed = false,
  shown = false;
function read() {
  const o = {};
  for (const [i, n, , u, , a, b] of F) {
    const v = $(i).valueAsNumber;
    if (i === 'cd0' && !$(i).value && !$(i).validity.badInput) {
      o[i] = null;
      continue;
    }
    if (!(v >= a && v <= b))
      return {
        err: `${n}: usa um valor entre ${nf(a, a % 1 ? 1 : 0)} e ${nf(b, b % 1 ? 1 : 0)}${u ? ' ' + u : ''}.`,
      };
    o[i] = v;
  }
  o.pan = Math.round(o.pan);
  if (o.spill >= o.diam * 0.6) return { err: 'O furo tem de ser menor que 60% do diâmetro.' };
  const A = ((Math.PI / 4) * (o.diam ** 2 - o.spill ** 2)) / 1e6;
  const R = o.diam / 2000,
    k = ratio(o.exc),
    free = 1 - (o.spill / o.diam) ** 2;
  o.k = k;
  o.free = free;
  o.boca = Math.PI * R * R * free;
  o.auto = mid(k, CDT.mid);
  $('cd0').placeholder = nf(o.auto, 2);
  const c0 = o.cd0 ?? o.auto;
  o.c0 = c0;
  o.cd = c0 * k;
  const vel = (c, kk = k, f = free) =>
    Math.sqrt((((2 * o.mass) / 1000) * G) / (RHO * c * kk * Math.PI * R * R * f));
  o.vt = vel(c0);
  o.dFuro = o.vt - vel(c0, k, 1);
  o.dExc = o.cd0 ? null : o.vt - vel(mid(2, CDT.mid), 2);
  o.fall = fall(o.vt, o.alt);
  o.T = o.fall.T;
  o.vf = o.fall.vf;
  if (!o.cd0) {
    const a = fall(vel(mid(k, CDT.hi)), o.alt),
      b = fall(vel(mid(k, CDT.lo)), o.alt);
    o.band = { v: [a.vf, b.vf], T: [b.T, a.T] };
  }
  o.gore = gore(o);
  // Corda: fio útil = fator x diâmetro (regra do PDF); os fios juntam-se num ponto, a sqrt(L²-r²) da boca
  o.L = o.lf * o.diam;
  o.Lt = o.L * o.pan;
  o.dist = Math.sqrt(o.L ** 2 - o.diam ** 2 / 4);
  o.N = ((500 / o.pan) * o.L) / o.dist;
  return o;
}
function nums(v, t, h) {
  $('nv').textContent = nf(v, 2) + ' m/s';
  $('nt').textContent = nf(t) + ' s';
  $('nh').textContent = nf(h, h < 100 && h > 0 ? 1 : 0) + ' m';
}
function checks() {
  const o = S,
    b = o.band,
    sg = (x) => (x < 0 ? '\u2212' : '+') + nf(Math.abs(x), 2) + ' m/s';
  const r = [
    [
      o.vf >= 6 && o.vf <= 12,
      `Chega ao chão a ${nf(o.vf, 2)} m/s: ` +
        (o.vf < 6 || o.vf > 12
          ? 'fora dos 6 a 12 m/s permitidos'
          : o.vf < 8 || o.vf > 11
            ? 'permitido, mas fora dos 8 a 11 m/s recomendados'
            : 'dentro do recomendado, 8 a 11 m/s'),
    ],
    [
      o.T <= 130,
      `${nf(o.T, o.T < 20 ? 1 : 0)} s de queda: ` +
        (o.T <= 130 ? 'abaixo' : 'acima') +
        ' do limite de 130 s',
    ],
  ];
  $('checks').innerHTML = r
    .map(([k, t]) => `<span class="${k ? 'ok' : 'bad'}">${t}</span>`)
    .join('');
  $('cdv').textContent = nf(o.cd, 2);
  const rows = [
    ['Tecido ÷ boca, pela excentricidade', nf(o.k, 2)],
    [
      o.cd0 ? 'Coeficiente do tecido, posto por ti' : 'Coeficiente do tecido, para esta forma',
      nf(o.c0, 2),
    ],
    ['Coeficiente sobre a boca', `${nf(o.c0, 2)} × ${nf(o.k, 2)} = ${nf(o.cd, 2)}`],
    ['Área da boca, já sem o furo', nf(o.boca * 1e4, 0) + ' cm²'],
    ['Efeito do furo na velocidade', sg(o.dFuro)],
  ];
  if (!o.cd0) rows.push(['Efeito da excentricidade, face a um hemisfério', sg(o.dExc)]);
  $('cdl').innerHTML = rows.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
  $('cdr').textContent = b
    ? `Margem da estimativa: ${nf(b.v[0])} a ${nf(b.v[1])} m/s e ${nf(b.T[0], o.T < 20 ? 1 : 0)} a ${nf(b.T[1], o.T < 20 ? 1 : 0)} s de queda.`
    : 'Apaga o coeficiente do tecido para voltar ao valor calculado e ver a margem da estimativa.';
}
function rope() {
  const o = S,
    m = (x) => nf(x / 1000, 2) + ' m';
  $('cov').textContent = `${o.pan} fios de ${nf(o.L, 0)} mm`;
  $('col').innerHTML = [
    ['Cada fio, da boca ao ponto de união', `${nf(o.lf, 2)} × ${nf(o.diam, 0)} = ${nf(o.L, 0)} mm`],
    ['Corda total', `${o.pan} × ${nf(o.L, 0)} mm = ${m(o.Lt)}`],
    ['Distância da boca ao ponto de união', nf(o.dist, 0) + ' mm'],
    ['Força em cada fio, para 500 N no total', nf(o.N, 0) + ' N'],
  ]
    .map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`)
    .join('');
  $('cor').textContent =
    'Medidas sem contar com os nós. Os 500 N são o que o regulamento pede à ligação. A conta supõe a força dividida por igual, por isso escolhe corda mais forte: os nós enfraquecem-na e um fio pode puxar mais do que os outros.';
}
function lines() {
  const f = S.lf,
    k = f >= 1.5 && f <= 2;
  return `<span class="${k ? 'ok' : 'bad'}">Corda a ${nf(f, 2)} vezes o diâmetro: ${k ? 'dentro do recomendado, 1,5 a 2' : f < 1.5 ? 'curta, o recomendado é 1,5 a 2' : 'comprida, o recomendado é 1,5 a 2'}</span>`;
}
function reset() {
  cancelAnimationFrame(raf);
  landed = false;
  hit = -1;
  const o = read();
  $('err').textContent = o.err || '';
  $('launch').disabled = !!o.err;
  $('launch').textContent = 'Lançar';
  $('gen').hidden = true;
  $('panels').hidden = true;
  shown = false;
  if (o.err) {
    $('checks').textContent = '';
    $('conta').hidden = true;
    return;
  }
  $('conta').hidden = false;
  S = o;
  nums(0, 0, o.alt);
  checks();
  $('checks').innerHTML +=
    lines() +
    `<span>Choque: ${nf(0.0005 * o.mass * o.vf ** 2)} J, como cair de ${nf(o.vf ** 2 / 2 / G)} m sem paraquedas</span>`;
  rope();
  scene(o.alt);
}
function land() {
  landed = true;
  nums(S.vf, S.T, 0);
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) {
    hit = 9;
    scene(0);
  } else {
    const t0 = performance.now(),
      f = (n) => {
        hit = Math.max(0, n - t0) / 1000;
        scene(0);
        if (hit < 2.6) raf = requestAnimationFrame(f);
      };
    raf = requestAnimationFrame(f);
  }
  $('gen').hidden = false;
  $('launch').textContent = 'Lançar outra vez';
}
function go() {
  cancelAnimationFrame(raf);
  if (!S || $('err').textContent) return;
  landed = false;
  hit = -1;
  $('gen').hidden = true;
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return land();
  const o = S,
    sp = Math.max(1, o.T / 7);
  let t = 0,
    l = 0;
  const f = (n) => {
    const left = o.T - t;
    t += Math.min(0.05, l ? (n - l) / 1000 : 0) * Math.max(1, Math.min(sp, left * 1.7));
    l = n;
    if (t >= o.T) return land();
    const p = at(o, Math.max(0, t));
    nums(p.v, Math.max(0, t), p.h);
    scene(p.h);
    raf = requestAnimationFrame(f);
  };
  raf = requestAnimationFrame(f);
}
function panels() {
  const o = S,
    g = o.gore;
  $('pt').textContent = `${o.pan} painéis iguais de ${nf(g.W, 0)} × ${nf(g.H, 0)} mm`;
  $('ps').textContent = o.seam
    ? `Medidas de corte, já com ${nf(o.seam, 0)} mm de costura em todos os lados.`
    : 'Medidas de corte, sem margem de costura.';
  const nP = tiles(g).length;
  $('how').innerHTML = [
    `Imprime a 100%, sem ajustar à página${nP > 1 ? `, e cola as ${nP} folhas pelas cruzes` : ''}.`,
    'Confirma com uma régua que a barra mede 100 mm.',
    `Corta ${o.pan} painéis pela linha cheia.`,
    o.seam ? 'Cose pela linha tracejada.' : 'Junta os painéis pela borda.',
    `Prende um fio em cada uma das ${o.pan} costuras, com ${nf(o.L, 0)} mm livres.`,
  ]
    .map((t) => `<li>${t}</li>`)
    .join('');
  draw();
}
function draw() {
  const v = $('gore'),
    w = v.clientWidth,
    h = v.clientHeight,
    o = S;
  if (!w || !o) return;
  const g = o.gore,
    k = Math.min((w - 190) / g.W, (h - 90) / g.H),
    X = (x) => w / 2 + x * k,
    Y = (y) => h - 46 - (y + o.seam) * k;
  v.setAttribute('viewBox', `0 0 ${w} ${h}`);
  const T = (x, y, t, an = 'middle') => `<text x="${x}" y="${y}" text-anchor="${an}">${t}</text>`,
    lx = X(g.W / 2) + 14;
  v.innerHTML = `<g font-family="Overpass,sans-serif" font-size="14" font-weight="600" fill="#13242e"><path d="${P(g.cut, X, Y)}" fill="#fbe3de" stroke="#13242e" stroke-width="2"/>${o.seam ? `<path d="${P(g.sew, X, Y)}" fill="#d93a24" fill-opacity=".85" stroke="#13242e" stroke-dasharray="6 4"/>` : ''}
 <path d="M${lx} ${Y(0)}V${Y(g.L)}M${lx - 4} ${Y(0)}h8M${lx - 4} ${Y(g.L)}h8M${X(-g.w0 / 2)} ${h - 34}H${X(g.w0 / 2)}M${X(-g.w0 / 2)} ${h - 38}v8M${X(g.w0 / 2)} ${h - 38}v8" stroke="#13242e" fill="none"/>${T(lx + 8, (Y(0) + Y(g.L)) / 2, nf(g.L) + ' mm', 'start')}${T(w / 2, h - 14, nf(g.w0) + ' mm')}${T(w / 2, Y(g.L + o.seam) - 10, 'topo: ' + nf(g.w1) + ' mm')}</g>`;
}
function save(ext, make, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([make(S)], { type }));
  a.download = `painel_${S.diam}mm_${S.pan}x.${ext}`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  $('msg').textContent = 'Molde descarregado.';
}
$('pdf').onclick = () => save('pdf', pdf, 'application/pdf');
$('svg').onclick = () => save('svg', svgFile, 'image/svg+xml');
$('form').addEventListener('submit', (e) => {
  e.preventDefault();
  go();
});
$('form').addEventListener('input', reset);
$('gen').onclick = () => {
  shown = true;
  $('panels').hidden = false;
  panels();
  $('panels').scrollIntoView({
    behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth',
  });
  $('panels').focus({ preventScroll: true });
};
const ro = new ResizeObserver(() => {
  if (S) scene(lastH);
  if (shown) draw();
});
ro.observe($('scene'));
ro.observe($('gore'));
reset();
