// Simulador do paraquedas CanSat. Copyright (C) 2026 Equipa Lettuse Fly
// SPDX-License-Identifier: GPL-3.0-or-later

// Contorno em sintaxe de caminho SVG
const P = (r, X, Y) =>
  'M' + r.map(([x, y]) => `${X(x).toFixed(3)} ${Y(y).toFixed(3)}`).join('L') + 'Z';
// PDF A4 à escala, com folhas sobrepostas 10 mm quando o painel não cabe
const PW = 190,
  PH = 257,
  OV = 10;
function tiles(g) {
  const n = (s, p) => (s <= p ? 1 : Math.ceil((s - OV) / (p - OV))),
    c = n(g.W, PW),
    r = n(g.H, PH),
    a = [];
  for (let j = 0; j < r; j++) for (let i = 0; i < c; i++) a.push([i, j, c, r]);
  return a;
}
function pdf(o) {
  const g = o.gore,
    K = 72 / 25.4,
    z = (x) => (x * K).toFixed(3),
    ts = tiles(g),
    objs = [];
  const add = (s) => objs.push(s);
  const tw = (ts[0][2] - 1) * (PW - OV) + PW,
    path = (r, ox, oy) =>
      r.map(([x, y], i) => `${z(x + ox)} ${z(y + oy)} ${i ? 'l' : 'm'}`).join('\n') + '\nh S\n';
  add('<</Type/Catalog/Pages 2 0 R>>');
  add(`<</Type/Pages/Count ${ts.length}/Kids[${ts.map((_, i) => `${4 + i * 2} 0 R`).join(' ')}]>>`);
  add('<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>');
  ts.forEach(([i, j, c, r], n) => {
    const ox = 10 + tw / 2 - i * (PW - OV),
      oy = 30 + o.seam - j * (PH - OV),
      tx = (x, y, s, t) =>
        `BT /F1 ${s} Tf ${z(x)} ${z(y)} Td (${t.replace(/[()\\]/g, '\\$&')}) Tj ET\n`;
    let s = `q ${z(9.5)} ${z(29.5)} ${z(PW + 1)} ${z(PH + 1)} re W n 0.8 w\n` + path(g.cut, ox, oy);
    if (o.seam) s += '[5 3] 0 d 0.6 w\n' + path(g.sew, ox, oy) + '[] 0 d\n';
    s += 'Q\n';
    if (c * r > 1) {
      s += '0.4 w\n';
      for (const a of [
        i ? i * (PW - OV) + OV / 2 : null,
        i < c - 1 ? (i + 1) * (PW - OV) + OV / 2 : null,
      ])
        for (const b of [PH * 0.25, PH * 0.75])
          if (a != null) {
            const x = 10 + a - i * (PW - OV),
              y = 30 + b;
            s += `${z(x - 3)} ${z(y)} m ${z(x + 3)} ${z(y)} l S ${z(x)} ${z(y - 3)} m ${z(x)} ${z(y + 3)} l S\n`;
          }
      for (const a of [
        j ? j * (PH - OV) + OV / 2 : null,
        j < r - 1 ? (j + 1) * (PH - OV) + OV / 2 : null,
      ])
        for (const b of [PW * 0.25, PW * 0.75])
          if (a != null) {
            const y = 30 + a - j * (PH - OV),
              x = 10 + b;
            s += `${z(x - 3)} ${z(y)} m ${z(x + 3)} ${z(y)} l S ${z(x)} ${z(y - 3)} m ${z(x)} ${z(y + 3)} l S\n`;
          }
    }
    s +=
      `1 w ${z(10)} ${z(20)} m ${z(110)} ${z(20)} l S ${z(10)} ${z(18)} m ${z(10)} ${z(22)} l S ${z(110)} ${z(18)} m ${z(110)} ${z(22)} l S\n` +
      tx(113, 18.8, 10, '100 mm: confirma com a régua') +
      tx(
        10,
        12,
        9,
        `Cortar ${o.pan}x. Diâmetro ${o.diam} mm, furo ${o.spill} mm, excentricidade ${nf(o.exc, 2)}, costura ${o.seam} mm.${c * r > 1 ? ` Folha ${n + 1} de ${ts.length} (coluna ${i + 1}, linha ${j + 1} a contar de baixo).` : ''}`,
      ) +
      tx(10, 7, 9, 'Linha cheia: cortar. Linha tracejada: coser. Imprimir a 100%.');
    add(
      `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${z(210)} ${z(297)}]/Resources<</Font<</F1 3 0 R>>>>/Contents ${5 + n * 2} 0 R>>`,
    );
    add(`<</Length ${s.length}>>\nstream\n${s}endstream`);
  });
  let d = '%PDF-1.4\n';
  const off = [];
  objs.forEach((s, i) => {
    off.push(d.length);
    d += `${i + 1} 0 obj\n${s}\nendobj\n`;
  });
  const x = d.length;
  d += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${off.map((v) => String(v).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size ${objs.length + 1}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`;
  return Uint8Array.from(d, (c) => c.charCodeAt(0) & 255);
}
function svgFile(o) {
  const g = o.gore,
    W = g.W + 4,
    H = g.H + 4,
    X = (x) => x + W / 2,
    Y = (y) => H - 2 - o.seam - y;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W.toFixed(2)}mm" height="${H.toFixed(2)}mm" viewBox="0 0 ${W.toFixed(2)} ${H.toFixed(2)}"><g fill="none" stroke="#000" stroke-width=".3"><path d="${P(g.cut, X, Y)}"/>${o.seam ? `<path stroke-dasharray="2 1.5" d="${P(g.sew, X, Y)}"/>` : ''}</g></svg>`;
}
