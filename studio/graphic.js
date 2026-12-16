import { library, axes, complete, evaluate } from './library.js';
export const esc = (t) =>
  String(t ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const palette = ['#ff927a', '#ffb686', '#ffe08c', '#9ce0d4', '#82d7ad'];
const ink = '#27283e';
const text = (x, y, t, anchor = 'middle', size = 14, weight = 500, color = ink) =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="${size}" font-weight="${weight}" fill="${color}">${esc(t)}</text>`;
const line = (x, y, u, v) => `<path d="M${x} ${y} L${u} ${v}" stroke="#dedeea" stroke-dasharray="4 5"/>`;
const item = (i, r, s) =>
  `<g role="button" tabindex="0" data-edit="${i}" aria-label="${esc(r.a)} bearbeiten"><title>${esc([r.a, r.b, r.c].filter(Boolean).join(' · '))}</title>${s}</g>`;
const short = (t, n = 17) => (t.length > n ? t.slice(0, n - 1) + '…' : t);
const num = (i) => String(i + 1).padStart(2, '0');
function wrap(t, n) {
  const out = [];
  let rest = t.trim().replace(/\s+/g, ' ');
  while (rest.length > n) {
    const cut = rest.lastIndexOf(' ', n);
    const size = cut > 0 ? cut : n;
    out.push(rest.slice(0, size));
    rest = rest.slice(size).trim();
  }
  return [...out, rest];
}
function face(x, y, v) {
  return `<g transform="translate(${x} ${y})"><circle r="23" fill="white"/><circle r="19" fill="${palette[v - 1]}" stroke="${ink}" stroke-width="1.6"/>
 <path d="M-6 -5v3 M6 -5v3 M-7 ${v > 3 ? 4 : 8} Q0 ${v > 3 ? 4 + (v - 3) * 6 : 8 - (3 - v) * 6} 7 ${v > 3 ? 4 : 8}" fill="none" stroke="${ink}" stroke-width="2.4" stroke-linecap="round"/></g>`;
}
export function graphic(id, rows, title, standalone = false) {
  const m = library[id],
    ready = (r) => complete(id, r),
    n = rows.length;
  let w = 800,
    h = 340,
    s = '';
  if (id === 'journey') {
    w = Math.max(w, n * 142 + 60);
    const dx = (w - 60) / n,
      x = (i) => 50 + dx * (i + 0.5),
      y = (i) => 255 - (rows[i].values[0] - 1) * 48;
    for (let k = 1; k <= 5; k++)
      s +=
        line(45, 303 - k * 48, w - 10, 303 - k * 48) +
        text(22, 308 - k * 48, k, 'middle', 13, 500, '#737489');
    let path = '';
    rows.forEach((r, i) => {
      if (!ready(r)) return;
      if (i && ready(rows[i - 1])) {
        const mid = x(i) - dx / 2;
        const d = `M${x(i - 1)} ${y(i - 1)} C${mid} ${y(i - 1)} ${mid} ${y(i)} ${x(i)} ${y(i)}`;
        path += d;
        s += `<path d="${d} V275 H${x(i - 1)} Z" fill="url(#wash)"/>`;
      }
    });
    s += `<path d="${path}" fill="none" stroke="#7059da" stroke-width="3.5"/>`;
    rows.forEach(
      (r, i) =>
        (s += item(
          i,
          r,
          line(x(i), 35, x(i), 276) +
            text(x(i), 22, num(i), 'middle', 13, 600, '#858699') +
            (ready(r) ? face(x(i), y(i), r.values[0]) : text(x(i), 155, 'offen')) +
            text(x(i), 306, short(r.a, 16), 'middle', 16, 600),
        )),
    );
  } else if (m.chart === 'Matrix') {
    h = 425;
    const risk = id === 'premortem';
    ['#daf6e9', '#eee7ff', '#f4f4f8', '#fff0e2'].forEach((fill, i) => {
      const a = 65 + (i % 2) * 360,
        b = 36 + Math.floor(i / 2) * 169;
      s +=
        `<rect x="${a}" y="${b}" width="356" height="165" rx="10" fill="${risk && i === 1 ? '#ffdfd8' : fill}"/>` +
        text(
          a + 12,
          b + 19,
          (risk
            ? ['Absichern', 'Sofort prüfen', 'Beobachten', 'Vorbeugen']
            : ['Zuerst testen', 'Einplanen', 'Bei Gelegenheit', 'Zurückstellen'])[i],
          'start',
          13,
        );
    });
    const groups = new Map();
    rows.forEach((r, i) => {
      if (ready(r)) {
        const key = r.values.join();
        groups.set(key, [...(groups.get(key) || []), num(i)]);
      }
    });
    for (const [key, nums] of groups) {
      const [a, b] = key.split(',').map(Number);
      const x = 126 + (a - 1) * 164,
        y = 338 - (b - 1) * 67;
      const label = nums.length > 3 ? nums.length + ' Einträge' : nums.join(' · ');
      s +=
        `<rect x="${x - 54}" y="${y - 15}" width="108" height="30" fill="#5342b7" rx="15"><title>${nums.join(', ')}</title></rect>` +
        text(x, y + 5, label, 'middle', 14, 600, 'white');
    }
    for (let i = 0; i < 5; i++) s += text(126 + i * 164, 388, i + 1) + text(49, 343 - i * 67, i + 1);
    s +=
      text(448, 413, axes(id)[0] + ' →') +
      '<g transform="rotate(-90 20 200)">' +
      text(20, 200, axes(id)[1] + ' →') +
      '</g>';
    rows.forEach((r, i) => {
      s += item(
        i,
        r,
        text(65, h + 20, num(i) + '   ' + short(r.a, 54), 'start') +
          text(770, h + 20, ready(r) ? r.values.join(' / ') : 'offen', 'end'),
      );
      h += 29;
    });
    h += 10;
  } else if (id === 'roadmap' || id === 'message') {
    const roadmap = id === 'roadmap';
    w = Math.max(800, n * 244 + 20);
    const width = (w - 20) / n;
    const bands = [
      ['#efeaff', '#49399d'],
      ['#e3f6f1', '#146551'],
      ['#fff1d9', '#865115'],
    ];
    let y = roadmap ? 65 : 10;
    if (roadmap) {
      s += line(width / 2, 31, w - width / 2, 31);
      rows.forEach((r, i) => {
        const x = 10 + width * (i + 0.5);
        s +=
          `<circle cx="${x}" cy="31" r="20" fill="#6048ce"/>` +
          text(x, 36, num(i), 'middle', 14, 600, 'white');
      });
    }
    m.labels.forEach((label, j) => {
      const cells = rows.map((r) => wrap(r['abc'[j]] || 'Offen', Math.floor((width - 36) / 10)));
      const height = 60 + 19 * Math.max(...cells.map((c) => c.length));
      const [bg, fg] = bands[j];
      cells.forEach((lines, i) => {
        const x = 10 + width * i;
        s += item(
          i,
          rows[i],
          `<rect x="${x}" y="${y}" width="${width - 10}" height="${height}" rx="12" fill="${bg}"/>` +
            text(x + 15, y + 25, label.toUpperCase(), 'start', 12, 600, fg) +
            lines.map((t, k) => text(x + 15, y + 50 + 19 * k, t, 'start', 15, j ? 400 : 600)).join(''),
        );
      });
      y += height + 8;
    });
    h = y + 4;
  } else if (id === 'kosten') {
    const cost = (r) => r.values[0] + r.values[1] * 12,
      max = Math.max(1, ...rows.filter(ready).map(cost));
    const money = (x) => x.toLocaleString('de-DE', { style: 'currency', currency: 'EUR' });
    h = 88 + 60 * n;
    rows.forEach((r, i) => {
      const y = 30 + 60 * i;
      s += item(
        i,
        r,
        text(15, y, short(r.a, 43), 'start') +
          text(780, y, ready(r) ? money(cost(r)) : 'offen', 'end') +
          (ready(r)
            ? `<rect x="15" y="${y + 9}" width="${(740 * cost(r)) / max}" height="12" rx="6" fill="#7663db"/>`
            : ''),
      );
    });
    const { total } = evaluate(id, rows);
    s +=
      text(15, h - 19, 'Erstes Jahr', 'start', 18, 600) +
      text(780, h - 19, total === null ? 'Gesamtsumme offen' : money(total), 'end', 18, 600);
  } else {
    const raci = id === 'raci';
    const columns = raci ? [...m.labels, 'Einbeziehen', 'Informieren'] : m.labels;
    const colors = ['#eeebff', '#def5eb', '#fff0d6', '#e4efff', '#f4e9fb'];
    const step = raci ? 183 : 253;
    w = 55 + columns.length * step;
    h = 42;
    columns.forEach((l, i) => (s += text(60 + i * step, 24, l, 'start', 15, 600)));
    rows.forEach((r, i) => {
      const y = h;
      const cells = [r.a, r.b, r.c, ...(raci ? [r.consult, r.inform] : [])].map((v) =>
        wrap(v || 'Offen', raci ? 17 : 24),
      );
      const height = 26 + Math.max(2, ...cells.map((c) => c.length)) * 20;
      if (i < n - 1) s += line(25, y + 27, 25, y + height + 40);
      const contents = cells
        .map((lines, j) => {
          const x = 48 + j * step;
          const box = `<rect x="${x}" y="${y}" width="${step - 8}" height="${height}" rx="10" fill="${raci ? colors[j] : j === 0 ? '#efedff' : '#f4f5f8'}"/>`;
          return (
            box + lines.map((t, k) => text(x + 12, y + 27 + k * 20, t, 'start', 14, j ? 400 : 600)).join('')
          );
        })
        .join('');
      s += item(
        i,
        r,
        `<circle cx="25" cy="${y + 26}" r="16" fill="#6654ca"/>` +
          text(25, y + 31, num(i), 'middle', 13, 600, 'white') +
          contents,
      );
      h += height + 12;
    });
  }
  if (standalone) {
    const titleLines = wrap(title, Math.floor(w / 17));
    const top = titleLines.length * 32 + 55;
    const sub = m.title + (id === 'journey' ? ' · 1 = frustrierend, 5 = sehr gut' : '');
    s =
      titleLines.map((t, i) => text(12, 30 + i * 32, t, 'start', 25, 650)).join('') +
      text(12, top - 22, sub, 'start', 16, 600, '#6048ce') +
      `<g transform="translate(0 ${top})">${s}</g>`;
    h += top;
    s = `<rect width="${w}" height="${h}" fill="white"/>` + s;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" class="chart" role="group" aria-label="${esc(title + ' · ' + m.title)}" viewBox="0 0 ${w} ${h}" style="min-width:${w * 0.78}px" font-family="Arial,sans-serif"><defs><linearGradient id="wash" x1="0" y1="0" x2="0" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#aa93ff" stop-opacity=".38"/><stop offset="1" stop-color="#aa93ff" stop-opacity=".04"/></linearGradient></defs>${s}</svg>`;
}
