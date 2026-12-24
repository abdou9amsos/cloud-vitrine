/* On phones each table row becomes a list, so every cell carries the name of its column. */
new MutationObserver(() => {
  for (const cell of document.querySelectorAll('.stack td:not([data-l])')) {
    let column = 0;
    for (let other = cell.previousElementSibling; other; other = other.previousElementSibling) column += other.colSpan;
    cell.dataset.l = cell.closest('table').rows[0].cells[column]?.textContent || '';
  }
}).observe(document, { childList: true, subtree: true });

const $ = (id) => document.getElementById(id),
  clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)),
  lerp = (a, b, k) => a + (b - a) * k;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const put = (id, s) => {
  const e = $(id);
  if (e.textContent !== String(s)) e.textContent = s;
};

/* ---------- drawing kit: every stage uses these shapes ---------- */
const C = {
  panel: '#163274',
  panel2: '#20448f',
  line: '#4a6cbb',
  soft: '#b9caf2',
  white: '#fff',
  body: '#f1f5ff',
  shade: '#c4d2f2',
  deep: '#0a1839',
  slot: '#2c478c',
  blue: '#4f8bf5',
  sky: '#a9c6ff',
  hot: '#ff3d83',
  ink: '#0b1f4b',
};
const TAU = Math.PI * 2,
  io = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2),
  pop = (k) => 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2);
let g; // the canvas context being painted
const rr = (x, y, w, h, r) => {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
};
const dot = (x, y, r, c) => {
  g.fillStyle = c;
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.fill();
};
const line = (p, c, w, dash) => {
  g.save();
  g.strokeStyle = c;
  g.lineWidth = w;
  g.lineCap = g.lineJoin = 'round';
  if (dash) g.setLineDash(dash);
  g.beginPath();
  p.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])));
  g.stroke();
  g.restore();
};
const box = (x, y, s, a, fn) => {
  if (a <= 0 || s <= 0) return;
  g.save();
  g.globalAlpha *= clamp(a);
  g.translate(x, y);
  g.scale(s, s);
  fn();
  g.restore();
};
const text = (s, x, y, o = {}) => {
  g.save();
  g.globalAlpha *= o.a ?? 1;
  g.font = `${o.w ?? 600} ${Math.max(13, o.size ?? 16)}px "${o.f ?? 'Red Hat Text'}",sans-serif`;
  g.fillStyle = o.c ?? C.white;
  g.textAlign = o.al ?? 'center';
  g.fillText(s, x, y);
  g.restore();
};
const wide = (s, size, w = 600) => {
  g.save();
  g.font = `${w} ${Math.max(13, size)}px "Red Hat Text",sans-serif`;
  const n = g.measureText(s).width;
  g.restore();
  return n;
};
const pill = (s, x, y, o = {}) => {
  const z = Math.max(13, o.size ?? 15);
  g.save();
  g.globalAlpha *= o.a ?? 1;
  g.font = `700 ${z}px "${o.f ?? 'Red Hat Text'}",sans-serif`;
  const w = g.measureText(s).width + z * 1.3,
    h = z * 1.8;
  g.fillStyle = o.bg ?? C.white;
  rr(x - w / 2, y - h / 2, w, h, h / 2);
  g.fill();
  g.fillStyle = o.c ?? C.ink;
  g.textAlign = 'center';
  g.fillText(s, x, y + z * 0.35);
  g.restore();
};

// a rack server; u = rows of drives (its size), load 0..1, 210 units wide
function server(x, y, s, o = {}) {
  const { u = 1, on = 1, load = 0.35, dead = 0, ghost = 0, a = 1 } = o,
    w = 210,
    rh = 46,
    h = 34 + rh * u,
    X = -w / 2,
    Y = -h / 2;
  box(x, y, s, a, () => {
    if (ghost) {
      g.setLineDash([14, 11]);
      g.lineWidth = 5;
      g.strokeStyle = C.sky;
      rr(X, Y, w, h, 16);
      g.stroke();
      return;
    }
    g.fillStyle = 'rgba(3,10,30,.45)';
    rr(X + 8, Y + 11, w, h, 16);
    g.fill();
    g.fillStyle = on ? C.body : '#93a2cb';
    rr(X, Y, w, h, 16);
    g.fill();
    g.save();
    rr(X, Y, w, h, 16);
    g.clip();
    g.fillStyle = on ? C.shade : '#7b8bb8';
    g.fillRect(X, Y + h - 22, w, 22);
    g.restore();
    for (let i = 0; i < u; i++) {
      const ry = Y + 12 + i * rh;
      g.fillStyle = C.deep;
      rr(X + 12, ry, w - 24, rh - 8, 8);
      g.fill();
      for (let k = 0; k < 5; k++) {
        g.fillStyle = C.slot;
        rr(X + 22 + k * 25, ry + 8, 18, rh - 24, 3);
        g.fill();
      }
      dot(X + w - 32, ry + (rh - 8) / 2, 8, dead ? C.hot : on ? C.blue : '#4b5b88');
    }
    g.fillStyle = '#93a7da';
    rr(X + 14, Y + h - 16, w - 28, 10, 5);
    g.fill();
    if (on && !dead && load > 0) {
      g.fillStyle = load > 0.7 ? C.hot : '#1f5fd0';
      rr(X + 14, Y + h - 16, Math.max(10, (w - 28) * clamp(load)), 10, 5);
      g.fill();
    }
    if (dead) {
      g.fillStyle = 'rgba(11,31,75,.55)';
      rr(X, Y, w, h, 16);
      g.fill();
      line(
        [
          [-26, -26],
          [26, 26],
        ],
        C.hot,
        14,
      );
      line(
        [
          [26, -26],
          [-26, 26],
        ],
        C.hot,
        14,
      );
    }
  });
}
function person(x, y, s, c = C.white, a = 1) {
  box(x, y, s, a, () => {
    dot(0, -34, 15, c);
    g.beginPath();
    g.moveTo(-27, 24);
    g.bezierCurveTo(-27, -22, 27, -22, 27, 24);
    g.closePath();
    g.fill();
  });
}
function shopFront(x, y, s, open, word) {
  box(x, y, s, 1, () => {
    const w = 320,
      h = 230;
    g.fillStyle = 'rgba(3,10,30,.45)';
    rr(-w / 2 + 10, -h / 2 + 16, w, h, 6);
    g.fill();
    g.fillStyle = C.body;
    rr(-w / 2, -h / 2, w, h, 6);
    g.fill();
    g.fillStyle = C.shade;
    g.fillRect(-w / 2, h / 2 - 20, w, 20);
    g.fillStyle = open ? '#bcd3ff' : '#5c6d9c';
    rr(-w / 2 + 24, -22, 150, 98, 5);
    g.fill();
    g.fillStyle = C.panel2;
    rr(w / 2 - 116, -22, 84, 137, 5);
    g.fill();
    g.fillStyle = open ? '#bcd3ff' : '#5c6d9c';
    rr(w / 2 - 104, -10, 60, 64, 4);
    g.fill();
    dot(w / 2 - 46, 68, 5, C.body);
    for (let i = 0; i < 8; i++) {
      const aw = (w + 36) / 8,
        ax = -w / 2 - 18 + i * aw;
      g.fillStyle = i % 2 ? C.body : C.blue;
      g.beginPath();
      g.moveTo(ax, -h / 2 - 34);
      g.lineTo(ax + aw, -h / 2 - 34);
      g.lineTo(ax + aw, -h / 2 + 34);
      g.arc(ax + aw / 2, -h / 2 + 34, aw / 2, 0, Math.PI);
      g.closePath();
      g.fill();
    }
  });
  pill(word, x - 61 * s, y + 27 * s, { bg: open ? '#1f5fd0' : '#e0115f', c: C.white, size: 26 * s });
}
function disk(x, y, s, o = {}) {
  box(x, y, s, o.a ?? 1, () => {
    const w = 150,
      h = 140,
      e = 26,
      off = o.empty;
    g.fillStyle = off ? '#41558f' : '#2f6fe6';
    g.beginPath();
    g.moveTo(-w / 2, -h / 2);
    g.lineTo(-w / 2, h / 2);
    g.ellipse(0, h / 2, w / 2, e, 0, Math.PI, 0, true);
    g.lineTo(w / 2, -h / 2);
    g.closePath();
    g.fill();
    g.strokeStyle = 'rgba(255,255,255,.35)';
    g.lineWidth = 5;
    for (const yy of [-20, 28]) {
      g.beginPath();
      g.ellipse(0, yy, w / 2 - 2, e, 0, Math.PI * 0.98, 0.02, true);
      g.stroke();
    }
    g.fillStyle = off ? '#5e73ae' : '#8fb5ff';
    g.beginPath();
    g.ellipse(0, -h / 2, w / 2, e, 0, 0, TAU);
    g.fill();
  });
}
function folder(x, y, s) {
  box(x, y, s, 1, () => {
    g.fillStyle = '#8fb5ff';
    rr(-92, -72, 90, 44, 12);
    g.fill();
    g.fillStyle = '#2f6fe6';
    rr(-92, -50, 184, 120, 12);
    g.fill();
    g.fillStyle = 'rgba(255,255,255,.35)';
    rr(-70, -22, 140, 8, 4);
    g.fill();
    rr(-70, 4, 140, 8, 4);
    g.fill();
    rr(-70, 30, 90, 8, 4);
    g.fill();
  });
}
function image(x, y, s, a = 1, rot = 0) {
  box(x, y, s, a, () => {
    g.rotate(rot);
    g.fillStyle = 'rgba(3,10,30,.45)';
    rr(-112, -132, 240, 296, 14);
    g.fill();
    g.fillStyle = C.white;
    rr(-120, -146, 240, 296, 14);
    g.fill();
    g.fillStyle = '#1f5fd0';
    rr(-104, -130, 208, 176, 6);
    g.fill();
    g.strokeStyle = '#fff';
    g.lineWidth = 6;
    rr(-74, -82, 148, 78, 10);
    g.stroke();
    for (let i = 0; i < 4; i++) {
      rr(-60 + i * 24, -66, 14, 34, 2);
      g.lineWidth = 3;
      g.stroke();
    }
    dot(54, -49, 7, '#fff');
    g.fillStyle = C.ink;
    g.font = '800 62px "Red Hat Display",sans-serif';
    g.textAlign = 'center';
    g.fillText('AMI', 0, 118);
  });
}
function balancer(x, y, s) {
  box(x, y, s, 1, () => {
    dot(6, 10, 84, 'rgba(3,10,30,.45)');
    dot(0, 0, 84, C.white);
    line(
      [
        [-48, 0],
        [-8, 0],
      ],
      C.ink,
      11,
    );
    for (const v of [-34, 0, 34]) {
      line(
        [
          [-8, 0],
          [14, v],
          [38, v],
        ],
        C.ink,
        11,
      );
      g.fillStyle = C.ink;
      g.beginPath();
      g.moveTo(34, v - 14);
      g.lineTo(60, v);
      g.lineTo(34, v + 14);
      g.closePath();
      g.fill();
    }
  });
}
function shield(x, y, s) {
  box(x, y, s, 1, () => {
    g.fillStyle = C.white;
    g.beginPath();
    g.moveTo(0, -62);
    g.lineTo(50, -44);
    g.lineTo(50, 4);
    g.quadraticCurveTo(46, 44, 0, 66);
    g.quadraticCurveTo(-46, 44, -50, 4);
    g.lineTo(-50, -44);
    g.closePath();
    g.fill();
    line(
      [
        [-20, 0],
        [-5, 16],
        [22, -16],
      ],
      C.ink,
      11,
    );
  });
}
function zone(x, y, w, h, label, dark, size = 16) {
  g.fillStyle = C.panel;
  rr(x, y, w, h, 14);
  g.fill();
  text(label, x + 12, y + size + 8, { al: 'left', size, c: C.soft });
}
function darken(x, y, w, h, k, size = 16, label = 'Zone A') {
  if (k <= 0) return;
  g.save();
  g.globalAlpha *= k;
  g.fillStyle = 'rgba(6,13,34,.82)';
  rr(x, y, w, h, 14);
  g.fill();
  text(label, x + 12, y + size + 8, { al: 'left', size, c: C.soft });
  text('no power', x + w - 12, y + size + 8, { al: 'right', size, c: C.hot, w: 700 });
  g.restore();
}
// point at distance d along a polyline, or null past its end
const walk = (p, d) => {
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i],
      b = p[i + 1],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (d <= l) return [lerp(a[0], b[0], l ? d / l : 0), lerp(a[1], b[1], l ? d / l : 0)];
    d -= l;
  }
  return null;
};
const len = (p) => p.slice(1).reduce((n, q, i) => n + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0);
// evenly spaced dots moving along a line, age = seconds since they started
function flow(p, age, o = {}) {
  const { v = 120, gap = 34, c = C.sky, r = 4, wire = C.line, shift = 0, a = 1 } = o;
  g.save();
  g.globalAlpha *= a;
  if (wire) line(p, wire, 2);
  if (age > 0) {
    const L = len(p);
    if (still) age = 1e3;
    for (let d = v * age - shift - Math.max(0, Math.ceil((v * age - shift - L) / gap)) * gap; d >= 0; d -= gap) {
      const q = walk(p, d);
      if (q) dot(q[0], q[1], r, c);
    }
  }
  g.restore();
}
// dots that hit a closed door and fall back
function knock(x0, x1, y, t, c, r = 4) {
  for (let i = 0; i < 3; i++) {
    const p = still ? (i + 1) / 4 : (t * 0.42 + i / 3) % 1,
      k = clamp((p - 0.7) / 0.3);
    g.save();
    g.globalAlpha *= 1 - k;
    dot(p < 0.7 ? lerp(x0, x1, p / 0.7) : x1 - 26 * k, y + 22 * k * k, r, c);
    g.restore();
  }
}

/* ---------- stages: sized to their box, painted only while on screen ---------- */
const stages = [];
const paint = (s, dt) => {
  g = s.ctx;
  s.t += dt;
  g.setTransform(s.d, 0, 0, s.d, 0, 0);
  g.globalAlpha = 1;
  g.clearRect(0, 0, s.w, s.h);
  s.draw(s.w, s.h, s.t, dt);
};
function stage(id, height, draw) {
  const cv = $(id),
    s = { ctx: cv.getContext('2d'), draw, w: 0, h: 0, d: 1, t: 0, on: true };
  const roStage = new ResizeObserver(() => {
    const w = cv.parentElement.clientWidth;
    if (!w || w === s.w) return;
    s.w = w;
    s.h = Math.round(height(w));
    s.d = Math.min(2, window.devicePixelRatio || 1);
    cv.width = s.w * s.d;
    cv.height = s.h * s.d;
    cv.style.height = s.h + 'px';
    s.resized?.();
    paint(s, 0);
  });
  roStage.observe(cv.parentElement);
  const ioStage = new IntersectionObserver(
    (e) => {
      s.on = e.at(-1).isIntersecting;
    },
    { rootMargin: '80px' },
  );
  ioStage.observe(cv);
  stages.push(s);
  return s;
}
let before = 0;
const tick = (now) => {
  const dt = Math.min(still ? 0.4 : 0.05, (now - before) / 1000);
  before = now;
  for (const s of stages) if (s.on && s.w) paint(s, dt);
};
if (still) setInterval(() => tick(performance.now()), 350);
else {
  const loop = (n) => {
    tick(n);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

/* ---------- the shop on the first screen ---------- */
{
  const COMFORT = 100,
    FULL = 250,
    MIN = 2,
    MAX = 8; // visitors a second for one server at 40% CPU, and at 100%
  const m = {
    v: 300,
    auto: true,
    power: [true, true],
    t: 0,
    act: 0,
    turn: 0,
    spawn: 0,
    dots: [],
    srv: [],
    full: false,
  };
  const add = (z, slot, state) => m.srv.push({ z, slot, state, since: m.t }),
    alive = () => m.srv.filter((s) => s.state === 'run' || s.state === 'boot'),
    run = () => m.srv.filter((s) => s.state === 'run');
  add(0, 0, 'run');
  add(1, 0, 'run');
  add(0, 1, 'run');
  const geo = (w) => {
    const k = clamp(w / 640, 0.6, 1.1),
      p = Math.round(13 * k),
      top = 178 * k,
      row = 56 * k,
      zh = 36 * k + 4 * row + 6 * k,
      zw = (w - 5 * p) / 2,
      zx = (z) => 2 * p + z * (zw + p);
    return {
      k,
      p,
      top,
      zh,
      zw,
      zx,
      px: w / 2,
      py: 40 * k,
      lx: w / 2,
      ly: 104 * k,
      bus: top - p - 13 * k,
      h: top + zh + 2 * p + 12,
      trunk: (z) => zx(z) + zw / 2,
      at: (z, i) => [zx(z) + zw / 2 + (i % 2 ? 1 : -1) * zw * 0.265, top + 36 * k + row * (Math.floor(i / 2) + 0.5)],
      s: Math.min((zw * 0.4) / 210, 0.52 * k),
    };
  };
  function live(dt) {
    m.t += dt;
    const T = m.t;
    for (const s of [...m.srv]) {
      const age = T - s.since;
      if (s.state === 'boot' && age > 2.4) {
        s.state = 'run';
        s.since = T;
      }
      if ((s.state === 'dead' && m.auto && age > 2) || (s.state === 'stop' && age > 0.6))
        m.srv.splice(m.srv.indexOf(s), 1);
    }
    if (m.auto && T > m.act) {
      const a = alive(),
        want = clamp(Math.ceil(m.v / COMFORT), MIN, MAX),
        n = (z) => a.filter((s) => s.z === z).length,
        start = (z) => {
          const used = m.srv.filter((s) => s.z === z).map((s) => s.slot);
          let i = 0;
          while (used.includes(i)) i++;
          if (i < 8) {
            add(z, i, 'boot');
            m.act = T + 0.5;
          }
        };
      if (a.length < want) {
        const z = [0, 1].filter((z) => m.power[z]).sort((p, q) => n(p) - n(q))[0];
        if (z !== undefined) start(z);
      } else if (!a.some((s) => s.state === 'boot')) {
        if (a.length > want) {
          const z = n(0) >= n(1) && n(0) ? 0 : 1,
            s = a.filter((s) => s.z === z).sort((p, q) => q.slot - p.slot)[0];
          s.state = 'stop';
          s.since = T;
          m.act = T + 0.8;
        } else if (m.power[0] && m.power[1] && Math.abs(n(0) - n(1)) > 1) start(n(0) < n(1) ? 0 : 1);
      }
    }
  } // evens out the zones again
  const s = stage(
    'shopStage',
    (w) => geo(w).h,
    (W, H, t, dt) => {
      live(dt);
      const q = geo(W),
        k = q.k,
        up = run(),
        cpu = up.length ? m.v / (up.length * FULL) : 0,
        lost = Math.max(0, m.v - up.length * FULL);
      if (m.auto) {
        g.save();
        g.setLineDash([10, 8]);
        g.lineDashOffset = still ? 0 : -t * 12;
        g.strokeStyle = C.sky;
        g.lineWidth = 2;
        rr(q.p, q.top - q.p, W - 2 * q.p, q.zh + 2 * q.p, 18);
        g.stroke();
        g.restore();
      }
      const fs = 17 * k;
      [0, 1].forEach((z) => zone(q.zx(z), q.top, q.zw, q.zh, z ? 'Zone B' : 'Zone A', 0, fs));
      line(
        [
          [q.px, q.py + 20 * k],
          [q.lx, q.ly],
        ],
        C.line,
        2,
      );
      [0, 1].forEach((z) => {
        const mine = m.srv.filter((s) => s.z === z && (s.state === 'run' || s.state === 'boot'));
        if (!mine.length) return;
        line(
          [
            [q.lx, q.ly],
            [q.lx, q.bus],
            [q.trunk(z), q.bus],
            [q.trunk(z), Math.max(...mine.map((s) => q.at(z, s.slot)[1]))],
          ],
          C.line,
          2,
        );
        mine.forEach((s) => {
          const [x, y] = q.at(z, s.slot),
            tr = q.trunk(z);
          line(
            [
              [tr, y],
              [x + (tr > x ? 1 : -1) * 106 * q.s, y],
            ],
            C.line,
            2,
          );
        });
      });
      if (!still) {
        m.spawn += ((dt * m.v) / 1000) * 24;
        while (m.spawn > 1) {
          m.spawn--;
          m.dots.push({
            p: [
              [q.px, q.py + 20 * k],
              [q.lx, q.ly],
            ],
            d: 0,
            c: C.sky,
            at: null,
            way: 'in',
          });
        }
        for (const d of [...m.dots]) {
          d.d += dt * (d.way === 'in' ? 150 : 260) * k;
          let pos = walk(d.p, d.d);
          if (!pos && d.way === 'in') {
            d.d = 0;
            if (!up.length || Math.random() < lost / m.v) {
              const side = Math.random() < 0.5 ? -1 : 1;
              d.way = 'out';
              d.c = C.hot;
              d.p = [
                [q.lx + side * 32 * k, q.ly],
                [q.lx + side * (90 + Math.random() * 60) * k, q.ly - (10 + Math.random() * 50) * k],
              ];
            } else {
              const to = up[m.turn++ % up.length],
                [x, y] = q.at(to.z, to.slot),
                tr = q.trunk(to.z);
              d.way = 'to';
              d.at = to;
              d.p = [
                [q.lx, q.ly + 30 * k],
                [q.lx, q.bus],
                [tr, q.bus],
                [tr, y],
                [x + (tr > x ? 1 : -1) * 100 * q.s, y],
              ];
            }
            pos = d.p[0];
          }
          if (!pos) {
            m.dots.splice(m.dots.indexOf(d), 1);
            continue;
          }
          if (d.way === 'to' && d.at.state === 'dead') d.c = C.hot;
          g.globalAlpha = d.way === 'out' ? 1 - d.d / len(d.p) : 1;
          dot(pos[0], pos[1], 4 * Math.max(0.8, k), d.c);
          g.globalAlpha = 1;
        }
      }
      const n = m.v ? 1 + Math.round((m.v / 1000) * 10) : 0;
      for (let i = 0; i < n; i++)
        person(q.px + (i - (n - 1) / 2) * 38 * k, q.py, 0.6 * k, i % 3 === 1 ? C.sky : C.white);
      balancer(q.lx, q.ly, 0.38 * k);
      for (const v of m.srv) {
        const [x, y] = q.at(v.z, v.slot),
          age = m.t - v.since;
        if (v.state === 'boot') {
          server(x, y, q.s, { ghost: 1 });
          server(x, y, q.s, { a: clamp(age / 2.4) * 0.7, on: 0 });
        } else
          server(x, y, q.s * (v.state === 'stop' ? 1 - clamp(age / 0.6) : 1), {
            load: cpu,
            dead: v.state === 'dead' ? 1 : 0,
          });
      }
      if (!m.power[0]) darken(q.zx(0), q.top, q.zw, q.zh, 1, fs);
      if (m.auto) pill('Auto Scaling group', W / 2, q.top + q.zh + q.p, { bg: C.sky, size: 14 * k });
      put('hRun', up.length);
      put('hCpu', up.length ? Math.min(100, Math.round(cpu * 100)) + '%' : 'none');
      put('hLost', lost ? lost.toLocaleString('en') + '/s' : '0');
      $('hLost').style.color = lost ? '#ff8db6' : '';
      if (!!lost !== m.full) {
        m.full = !!lost;
        if (lost)
          say(
            m.auto && m.v <= MAX * FULL
              ? 'Too many visitors for the servers that are ready. New ones are starting.'
              : 'Too many visitors for the servers that are left, and nobody adds more.',
          );
        else say(`Everyone is served again: ${up.length} servers at ${Math.round(cpu * 100)}% CPU.`);
      }
    },
  );
  s.resized = () => {
    m.dots = [];
  };
  const say = (x) => put('hLog', x);
  $('hV').addEventListener('input', (e) => {
    const v = +e.target.value,
      n = run().length;
    say(
      !m.auto
        ? v > n * FULL
          ? `Auto Scaling is off. ${n === 1 ? '1 server serves' : n + ' servers serve'} at most ${n * FULL} visitors a second, and nobody adds more.`
          : 'Auto Scaling is off, so the same servers must cope with whatever comes.'
        : v > m.v
          ? 'More visitors. The servers pass 40% CPU, so Auto Scaling starts more of them.'
          : 'Fewer visitors. Auto Scaling stops the servers you no longer need, and you stop paying for them.',
    );
    m.v = v;
    put('hVo', v.toLocaleString('en'));
  });
  $('hBreak').addEventListener('click', () => {
    const a = run();
    if (!a.length) {
      say('No server is running right now.');
      return;
    }
    const s = a[Math.floor(Math.random() * a.length)];
    s.state = 'dead';
    s.since = m.t;
    say(
      m.auto
        ? 'Server down. The load balancer stops sending it visitors, and Auto Scaling starts a replacement.'
        : 'Server down. The load balancer skips it, but nobody replaces it.',
    );
  });
  $('hZone').addEventListener('click', (e) => {
    m.power[0] = !m.power[0];
    e.target.textContent = m.power[0] ? 'Cut power in Zone A' : 'Restore Zone A';
    e.target.classList.toggle('hot', m.power[0]);
    if (!m.power[0]) {
      for (const s of alive())
        if (s.z === 0) {
          s.state = 'dead';
          s.since = m.t;
        }
      say(
        m.auto
          ? 'Zone A is dark. Zone B keeps the shop open while Auto Scaling rebuilds the missing servers there.'
          : 'Zone A is dark. Zone B is alone, and nobody adds servers.',
      );
    } else
      say(
        m.auto
          ? 'Power is back. Auto Scaling spreads the servers over both zones again.'
          : 'Power is back, but the lost servers stay lost while Auto Scaling is off.',
      );
  });
  $('hAuto').addEventListener('change', (e) => {
    m.auto = e.target.checked;
    say(
      m.auto
        ? 'Auto Scaling is on. It aims for 40% CPU, with at least 2 servers and at most 8.'
        : 'Auto Scaling is off. The number of servers is frozen. Now try more visitors.',
    );
  });
}

/* ---------- film chapters ---------- */
{
  const v = $('v'),
    ch = [
      [0, 'The shop'],
      [13.6, 'Instance'],
      [44.1, 'Instance types'],
      [61.6, 'Pricing'],
      [84.6, 'AMI'],
      [103.1, 'Scaling'],
      [120.5, 'Load balancer'],
      [146.7, 'Auto Scaling'],
      [163.8, 'The whole chain'],
    ];
  $('chap').innerHTML = ch
    .map(
      ([t, n], i) =>
        `<li><button data-i="${i}"><time>${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}</time>${n}</button></li>`,
    )
    .join('');
  $('chap').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b) jump(ch[b.dataset.i][0] + 0.05);
  });
  // the browser's control bar is slow to draw the first time and would freeze the shop above, so it waits for the film to start
  const bar = () => {
    v.controls = true;
    $('vPlay').hidden = true;
  };
  v.controls = false;
  $('vPlay').hidden = false;
  v.addEventListener('play', bar, { once: true });
  let film;
  const play = (t) => {
    if (t !== undefined) v.currentTime = t;
    v.play().catch(bar);
  };
  $('vPlay').addEventListener('click', () => {
    play();
    v.focus({ preventScroll: true });
  });
  v.addEventListener('click', () => {
    if (!v.controls) play();
  });
  // where the host can't send part of a file the film can't jump, so fetch it whole, once
  async function jump(t) {
    play(t);
    if (v.readyState < 1) await new Promise((ok) => v.addEventListener('loadedmetadata', ok, { once: true }));
    if (v.seekable.length && v.seekable.end(v.seekable.length - 1) > t) return;
    try {
      v.pause();
      film ??= whole();
      v.src = await film;
      play(t);
    } catch {
      film = null;
      put('vMsg', 'The film could not load completely. Press play to watch it from the start.');
    }
  }
  async function whole() {
    const r = await fetch(v.src),
      all = +r.headers.get('content-length') || 18e6,
      parts = [],
      rd = r.body.getReader();
    let n = 0;
    if (!r.ok) throw 0;
    for (;;) {
      const { done, value } = await rd.read();
      if (done) break;
      parts.push(value);
      n += value.length;
      put('vMsg', `Loading the film, ${Math.min(99, Math.round((n / all) * 100))}%`);
    }
    put('vMsg', '');
    return URL.createObjectURL(new Blob(parts, { type: 'video/mp4' }));
  }
  for (const e of ['timeupdate', 'seeking'])
    v.addEventListener(e, () => {
      const now = ch.findLastIndex((c) => v.currentTime >= c[0]);
      $('chap')
        .querySelectorAll('button')
        .forEach((b, i) => (i === now ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')));
    });
}

/* ---------- chapter: instance ---------- */
{
  const m = { on: true, at: -9, wiped: false, open80: 0, open22: 0 },
    items = [
      [
        'Instance store',
        'store d’instances',
        'A disk inside the physical machine. Very fast, and wiped when the instance stops.',
      ],
      ['EBS volume', '', 'A network disk, normally for one instance, in one zone.'],
      ['EFS', '', 'A shared folder. Many Linux servers, in several zones, open the same files.'],
      ['S3', '', 'Files kept outside any server and reached over the web. Good for photos and backups.'],
    ];
  const cards = () => {
    $('stores').innerHTML = items
      .map(([n, fr, d], i) => {
        const lost = i === 0 && m.wiped;
        return `<div><h3>${n}${fr ? ` <span class="soft" lang="fr">${fr}</span>` : ''}</h3><p>${d}</p><p class="state${lost ? ' lost' : ''}">${lost ? 'Data lost' : m.on && !m.wiped ? 'Data safe for now' : 'Data still there'}</p></div>`;
      })
      .join('');
  };
  cards();
  const st = stage(
    'anatomy',
    (w) => clamp(w * 0.42, 230, 390),
    (W, H, t) => {
      const k = clamp(W / 860, 0.46, 1.15),
        cx = W * 0.45,
        cy = H * 0.5,
        bw = 300 * k,
        bh = Math.min(H - 74, 290 * k),
        L = cx - bw / 2,
        R = cx + bw / 2,
        T = cy - bh / 2 + 13,
        B = cy + bh / 2 + 13,
        sy = T + 76 * k,
        y80 = sy - 18 * k,
        y22 = sy + 24 * k,
        s = k * 1.02,
        x1 = cx - 105 * s,
        p80 = $('p80').checked,
        p22 = $('p22').checked,
        ex = W - 78 * k - 14,
        fs = 17 * k;
      line(
        [
          [R, sy],
          [ex, H * 0.27],
        ],
        C.line,
        2,
      );
      line(
        [
          [R, sy + 20 * k],
          [ex, H * 0.7],
        ],
        C.line,
        2,
      );
      if (m.on) {
        flow(
          [
            [R, sy],
            [ex - 40 * k, H * 0.27 + (sy - H * 0.27) * ((40 * k) / (ex - R))],
          ],
          t,
          { wire: 0, v: 60 * k + 20, gap: 30 },
        );
        flow(
          [
            [R, sy + 20 * k],
            [ex - 50 * k, lerp(H * 0.7, sy + 20 * k, (50 * k) / (ex - R))],
          ],
          t,
          { wire: 0, v: 60 * k + 20, gap: 30 },
        );
      }
      g.save();
      g.strokeStyle = C.white;
      g.lineWidth = 5 * Math.max(0.7, k);
      g.lineCap = 'round';
      const o = 13 * k,
        r = 18 * k;
      g.beginPath();
      g.moveTo(L, y80 - o);
      g.lineTo(L, T + r);
      g.arcTo(L, T, L + r, T, r);
      g.lineTo(R - r, T);
      g.arcTo(R, T, R, T + r, r);
      g.lineTo(R, B - r);
      g.arcTo(R, B, R - r, B, r);
      g.lineTo(L + r, B);
      g.arcTo(L, B, L, B - r, r);
      g.lineTo(L, y22 + o);
      g.moveTo(L, y80 + o);
      g.lineTo(L, y22 - o);
      g.stroke();
      g.restore();
      [
        [p80, y80, C.sky, m.open80],
        [p22, y22, C.hot, m.open22],
      ].forEach(([open, y, c, since]) => {
        if (open)
          flow(
            [
              [4, y],
              [x1, y],
            ],
            m.on ? t - since + (since ? 0 : 9) : 0,
            { c, wire: 0, v: 110 * k + 30, gap: 38 },
          );
        else {
          line(
            [
              [L, y - o],
              [L, y + o],
            ],
            C.hot,
            6 * Math.max(0.7, k),
          );
          knock(4, L - 8, y, t + (c === C.hot ? 0.4 : 0), c);
        }
      });
      server(cx, sy, s, { on: m.on ? 1 : 0, load: 0.35 });
      const ds = 0.34 * k,
        tw = wide('instance store', fs * 0.95),
        dx = cx - (150 * ds + 12 * k + tw) / 2;
      disk(dx + 75 * ds, B - 54 * k, ds, { empty: m.wiped });
      text(m.wiped ? 'wiped' : 'instance store', dx + 150 * ds + 12 * k, B - 48 * k, {
        al: 'left',
        size: fs * 0.95,
        c: m.wiped ? C.hot : C.white,
        w: m.wiped ? 700 : 600,
      });
      disk(ex, H * 0.25, 0.46 * k);
      text(W < 560 ? 'EBS' : 'EBS volume', ex, H * 0.25 + 66 * k, { size: fs });
      folder(ex, H * 0.7, 0.44 * k);
      text(W < 560 ? 'EFS' : 'EFS folder', ex, H * 0.7 + 56 * k, { size: fs });
      text(W < 560 ? '80' : 'port 80', W < 560 ? 10 : 20, y80 - 12 * k - 4, { al: 'left', size: fs, c: C.soft });
      text(W < 560 ? '22' : 'port 22', W < 560 ? 10 : 20, y22 + 20 * k + 12, { al: 'left', size: fs, c: C.soft });
      text('security group', cx, T - 8 * k - 3, { size: fs, c: C.soft });
    },
  );
  const say = () => {
    const a = $('p80').checked,
      b = $('p22').checked;
    put(
      'aLog',
      !m.on
        ? 'Stopped. You no longer pay for the machine, only for its EBS disk. The instance store is empty.'
        : a && b
          ? 'Both doors are open. Port 22 lets anyone on the internet try to log in, so allow only your own address.'
          : a
            ? 'Shoppers come in through port 80. The security group refuses port 22.'
            : b
              ? 'Nobody can reach the shop: port 80 is closed.'
              : 'Both doors are closed. The server runs, but nobody can reach it.',
    );
  };
  $('p80').addEventListener('change', () => {
    m.open80 = st.t;
    say();
  });
  $('p22').addEventListener('change', () => {
    m.open22 = st.t;
    say();
  });
  $('aStop').addEventListener('click', () => {
    m.on = !m.on;
    if (!m.on) m.wiped = true;
    $('aStop').textContent = m.on ? 'Stop the instance' : 'Start it again';
    cards();
    say();
    if (m.on)
      put('aLog', 'Running again. The EBS disk came back with its data, and the instance store came back empty.');
  });
  $('udCopy').addEventListener('click', async (e) => {
    try {
      await navigator.clipboard.writeText($('ud').textContent);
      e.target.textContent = 'Copied';
    } catch {
      const r = document.createRange();
      r.selectNodeContents($('ud'));
      getSelection().removeAllRanges();
      getSelection().addRange(r);
      e.target.textContent = 'Selected';
    }
    setTimeout(() => {
      e.target.textContent = 'Copy';
    }, 1800);
  });
}

/* ---------- chapter: types ---------- */
{
  const T = [
    // name, family letters, generation, options, size, vCPU, GB, disk, family meaning, good for
    [
      't2.micro',
      't',
      '2',
      '',
      'micro',
      1,
      1,
      'EBS disk',
      'General purpose, burstable: small loads with short peaks',
      'Small sites and tests',
    ],
    [
      'c5d.4xlarge',
      'c',
      '5',
      'd',
      '4xlarge',
      16,
      32,
      '400 GB local disk',
      'Compute optimized',
      'Batch jobs, video encoding, HPC, machine learning, game servers',
    ],
    ['m5.2xlarge', 'm', '5', '', '2xlarge', 8, 32, 'EBS disk', 'General purpose', 'Web servers, code repositories'],
    [
      'i3.large',
      'i',
      '3',
      '',
      'large',
      2,
      15.25,
      '475 GB local disk',
      'Storage optimized',
      'OLTP, NoSQL, data warehouses, distributed file systems',
    ],
    [
      'r5.16xlarge',
      'r',
      '5',
      '',
      '16xlarge',
      64,
      512,
      'EBS disk',
      'Memory optimized',
      'Databases, shared caches, live analytics',
    ],
    [
      'z1d.large',
      'z',
      '1',
      'd',
      'large',
      2,
      16,
      '75 GB local disk',
      'Memory optimized, very fast processor',
      'Databases licensed per core',
    ],
    [
      'x1e.xlarge',
      'x',
      '1',
      'e',
      'xlarge',
      4,
      122,
      '120 GB local disk',
      'Memory optimized, very high capacity',
      'Very large databases held in memory',
    ],
  ];
  const gen = { 1: 'First generation', 2: 'Second generation', 3: 'Third generation', 5: 'Fifth generation' },
    opt = { d: 'Option: a disk inside the machine', e: 'Option: extra memory' };
  let now = 2;
  const show = () => {
    const [n, f, ge, o, s, c, r, d, fam] = T[now];
    $('dName').innerHTML =
      `<span class="k1">${f}</span><span class="k2">${ge}</span>${o ? `<span class="k3">${o}</span>` : ''}<i>.</i><span class="k4">${s}</span>`;
    $('dKeys').innerHTML = [
      ['k1', f, fam],
      ['k2', ge, gen[ge]],
      ...(o ? [['k3', o, opt[o]]] : []),
      ['k4', s, `Size: ${c} vCPU, ${r} GB of memory, ${d}`],
    ]
      .map(([k, a, b]) => `<div><b class="${k}">${a}</b>${b}</div>`)
      .join('');
    $('dRows').innerHTML = T.map((t, i) => {
      const v = t[6] / t[5];
      return `<button class="row" data-i="${i}" id="type${i}" aria-pressed="${i === now}"><span class="mono">${t[0]}</span><span class="bar"><i style="--v:${v / 30.5}"></i><span>${+v.toFixed(1)} GB<span class="per"> per vCPU</span></span></span><span>${t[9]}</span></button>`;
    }).join('');
  };
  show();
  $('dRows').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    now = +b.dataset.i;
    show();
    $('type' + now).focus({ preventScroll: true });
  });
}

/* ---------- chapter: pricing ---------- */
{
  const P = 0.1,
    ALL = 730,
    usd = (x) => '$' + x.toFixed(2),
    plan = [
      ['On-Demand', 'only the hours you use', (h) => h * P],
      ['Reserved or Savings Plan', 'up to 72% off, every hour billed', () => ALL * P * 0.28],
      ['Convertible Reserved', 'up to 66% off, every hour billed', () => ALL * P * 0.34],
      ['Spot', 'up to 90% off, can be interrupted', (h) => h * P * 0.1],
      ['Capacity Reservation', 'no discount, billed even when empty', () => ALL * P],
    ];
  const show = () => {
    const h = +$('payH').value,
      od = h * P,
      ri = ALL * P * 0.28;
    put('payHo', h);
    put(
      'paySay',
      h === 0
        ? `The server never runs. On-Demand costs nothing, and the commitment still costs ${usd(ri)}.`
        : od > ri
          ? `At ${h} hours, the commitment wins: ${usd(ri)} against ${usd(od)}. It wins whenever the server runs more than 204 hours, 28% of the month.`
          : `At ${h} hours, On-Demand wins: ${usd(od)} against ${usd(ri)}. A commitment is billed even while the server is off.`,
    );
    $('payRows').innerHTML = plan
      .map(([n, d, f], i) => {
        const c = f(h);
        return `<div class="price"><b>${n}<small>${d}</small></b><span class="bar${i === 1 ? ' on' : ''}"><i style="--v:${c / (ALL * P)}"></i>${usd(c)}</span></div>`;
      })
      .join('');
  };
  show();
  $('payH').addEventListener('input', show);
  $('hotel').innerHTML = [
    [
      'On-Demand',
      'À la demande',
      'You walk in and pay tonight’s full price.',
      'Short, unpredictable, no commitment',
      'None',
    ],
    [
      'Reserved Instances',
      'Instances réservées',
      'You book the same kind of room for one or three years, and pay all, part or none of it in advance. With a convertible booking you may change rooms.',
      'Steady use, 1 or 3 years, type known in advance',
      'Up to 72%, convertible 66%',
    ],
    [
      'Savings Plans',
      '',
      'You promise to spend a fixed amount every hour for one or three years, and choose the room later.',
      'Commit to dollars per hour, stay flexible',
      'Up to 72%',
    ],
    [
      'Spot Instances',
      'Instances ponctuelles',
      'You take an empty room for almost nothing, and leave with two minutes’ notice when the hotel needs it.',
      'Can be interrupted, lowest price',
      'Up to 90%',
    ],
    [
      'Dedicated Hosts',
      'Hôtes dédiés',
      'You rent the whole building and decide who sleeps where.',
      'Licences per socket or core, compliance',
      'Highest price, up to 70% off if reserved',
    ],
    [
      'Dedicated Instances',
      'Instances dédiées',
      'No strangers on your floor, only other guests of yours. The hotel picks the room.',
      'Hardware not shared with other customers',
      'None by itself',
    ],
    [
      'Capacity Reservations',
      'Réservations de capacité',
      'You pay to keep a room free, even on nights you stay away.',
      'Guaranteed capacity in one zone, no term',
      'None by itself',
    ],
  ]
    .map(
      ([n, fr, a, b, c]) =>
        `<tr><td>${n}${fr ? `<small lang="fr">${fr}</small>` : ''}</td><td>${a}</td><td>${b}</td><td>${c}</td></tr>`,
    )
    .join('');
}

/* ---------- chapter: AMI ---------- */
{
  const m = { n: 0, at: 0 },
    txt = [
      'Server 1 is installed and set up the way you want it.',
      'EC2 restarts the server for a moment so the copy is clean, takes snapshots of its disks, and saves the image.',
      'Every server launched from the image is identical, and ready sooner because the software is already inside.',
      'The image is copied to a second Region, and the same servers start there.',
    ],
    btn = ['Create the image', 'Launch copies from it', 'Copy it to another Region', 'Done'];
  const st = stage(
    'amiStage',
    (w) => (w < 600 ? 400 : clamp(w * 0.36, 290, 400)),
    (W, H, t) => {
      const nar = W < 600,
        A = nar ? [8, 8, W - 16, H * 0.56 - 12] : [14, 14, W * 0.62 - 20, H - 28],
        Z = nar ? [8, H * 0.56 + 4, W - 16, H * 0.44 - 12] : [W * 0.62 + 6, 14, W * 0.38 - 20, H - 28],
        age = t - m.at,
        a = (n, d = 0, l = 0.8) => (m.n > n ? 1 : m.n === n ? io(clamp((still ? 9 : age - d) / l)) : 0);
      zone(...A, 'Region 1');
      zone(...Z, 'Region 2');
      const X = (f) => A[0] + A[2] * f,
        y = A[1] + A[3] * 0.55,
        s1 = Math.min((A[2] * 0.25) / 210, 0.85),
        si = Math.min((A[2] * 0.19) / 240, (A[3] * 0.62) / 296),
        sc = Math.min((A[2] * 0.155) / 210, (A[3] * 0.3) / 90);
      server(X(0.16), y, s1, { on: m.n === 1 && age < 2.2 && !still ? 0 : 1 });
      text('server 1', X(0.16), y + 58 * s1 + 20, { size: 15 });
      if (m.n === 1 && age < 1.7 && !still) {
        const k = clamp((age - 0.2) / 1.4),
          lx = X(0.16) + lerp(-120, 120, k) * s1;
        line(
          [
            [lx, y - 64 * s1],
            [lx, y + 64 * s1],
          ],
          C.white,
          4,
        );
      }
      const k1 = a(1, 1.4);
      if (k1 > 0) image(lerp(X(0.16), X(0.47), k1), y, si * lerp(0.5, 1, k1), k1, lerp(-0.15, 0, k1));
      else server(X(0.47), y, s1 * 0.8, { ghost: 1, a: 0.6 });
      for (let i = 0; i < 4; i++) {
        const k = a(2, 0.15 + i * 0.25);
        if (k > 0)
          server(
            lerp(X(0.47), X(0.72 + (i % 2) * 0.185), k),
            lerp(y, y + (i < 2 ? -1 : 1) * A[3] * 0.17, k),
            sc * lerp(0.4, 1, k),
            { a: k * 1.5 },
          );
      }
      const k3 = a(3, 0, 1),
        zx = Z[0] + Z[2] * 0.26,
        zy = Z[1] + Z[3] * 0.56,
        sz = Math.min((Z[2] * 0.3) / 240, (Z[3] * 0.62) / 296);
      if (k3 > 0) {
        image(lerp(X(0.47), zx, k3), lerp(y, zy, k3) - Math.sin(k3 * Math.PI) * 40, lerp(si, sz, k3), 1);
        for (let i = 0; i < 2; i++) {
          const k = a(3, 1.1 + i * 0.3);
          if (k > 0)
            server(
              lerp(zx, Z[0] + Z[2] * 0.72, k),
              lerp(zy, zy + (i ? 1 : -1) * Z[3] * 0.17, k),
              Math.min((Z[2] * 0.34) / 210, sc * 1.15) * lerp(0.4, 1, k),
              { a: k * 1.5 },
            );
        }
      }
    },
  );
  const show = () => {
    m.at = st.t;
    put('iLog', txt[m.n]);
    $('iNext').textContent = btn[m.n];
    $('iNext').disabled = m.n === 3;
    $('iReset').disabled = m.n === 0;
  };
  $('iNext').addEventListener('click', () => {
    m.n = Math.min(3, m.n + 1);
    show();
  });
  $('iReset').addEventListener('click', () => {
    m.n = 0;
    show();
    $('iNext').focus();
  });
}

/* ---------- chapter: scaling, two shops side by side ---------- */
{
  const m = { crowd: 0, cut: false, up: -9, off: -9, t: 0 };
  const scene = (wide) => (W, H, t, dt) => {
    if (wide) m.t += dt;
    const T = m.t,
      p = 10,
      zx = W * 0.41,
      zw = W - zx - p,
      zh = (H - 3 * p) / 2,
      since = T - m.up,
      restart = !wide && since < 2.2 && m.crowd > 0,
      open = wide || !(m.cut || restart),
      sx = W * 0.19,
      sy = H * 0.4,
      ss = Math.min((W * 0.3) / 340, (H * 0.5) / 300),
      fs = clamp(W / 36, 13, 17),
      bus = zx - 14;
    zone(zx, p, zw, zh, 'Zone A', 0, fs);
    zone(zx, 2 * p + zh, zw, zh, 'Zone B', 0, fs);
    const put = (z, n, sc, u, o) => {
      const top = z ? 2 * p + zh : p,
        rail = top + fs + 18,
        y = top + zh - ((34 + 46 * u) * sc) / 2 - 12;
      for (let i = 0; i < n; i++) {
        const x = zx + (zw * (i + 0.5)) / 3 + (n === 1 && u > 0 && !wide ? zw / 3 : 0),
          k = wide && m.crowd > 0 && i === m.crowd ? io(clamp(since / 0.6)) : 1,
          live = !(m.cut && z === 0) && !restart;
        if (live)
          flow(
            [
              [sx + 176 * ss, sy + 30 * ss],
              [bus, sy + 30 * ss],
              [bus, rail],
              [x, rail],
              [x, y - ((34 + 46 * u) * sc) / 2],
            ],
            T - (i === m.crowd ? Math.max(m.up, 0) : 0) + (m.crowd && i === m.crowd ? 0 : 9),
            { v: 100, gap: 30, r: 3.5 },
          );
        server(x, y, sc * pop(k), { u, on: o.on, load: o.load, a: k });
      }
    };
    if (wide) {
      const sc = Math.min(((zw / 3) * 0.86) / 210, (zh - fs - 34) / 92),
        l = m.cut ? 0.68 : 0.36;
      put(0, 1 + m.crowd, sc, 1, { on: 1, load: 0.36 });
      put(1, 1 + m.crowd, sc, 1, { on: 1, load: l });
    } else {
      const u = 1 + m.crowd,
        sc = Math.min((zw * 0.5) / 210, (zh - fs - 34) / (34 + 46 * u), 0.62);
      put(0, 1, sc, u, { on: restart ? 0 : 1, load: 0.45 });
      text('nothing here', zx + zw / 2, 2 * p + zh * 1.6, { size: fs, c: C.soft, w: 500 });
    }
    if (m.cut) darken(zx, p, zw, zh, still ? 1 : clamp((T - m.off) / 0.3), fs);
    shopFront(sx, sy, ss, open, open ? 'Open' : restart ? 'Wait' : 'Closed');
    const n = 3 + m.crowd * 2;
    for (let i = 0; i < n; i++)
      person(
        W * 0.05 + i * Math.min(24, (W * 0.3) / n) + 4,
        H - 24 + (still ? 0 : Math.sin(T * 3 + i * 1.7) * 1.5),
        0.42 * clamp(W / 420, 0.75, 1),
        i % 2 ? C.sky : C.white,
        open ? 1 : 0.4,
      );
  };
  stage('tall', (w) => clamp(w * 0.52, 230, 330), scene(false));
  stage('wide', (w) => clamp(w * 0.52, 230, 330), scene(true));
  const size = ['t2.micro', 't2.large', 't2.2xlarge'],
    say = () => {
      put(
        'tLog',
        m.cut
          ? 'The only server was in Zone A. The shop is closed.'
          : m.crowd
            ? `It stopped, changed to a ${size[m.crowd]}, and started again.${m.crowd === 2 ? ' There is no larger t2.' : ''}`
            : 'One t2.micro serves everyone.',
      );
      put(
        'wLog',
        m.cut
          ? 'Zone B carries on alone. The servers work harder, and the shop stays open.'
          : m.crowd
            ? `${2 + 2 * m.crowd} t2.micro share the work. Nothing had to stop.`
            : 'Two t2.micro share the work, one in each zone.',
      );
      $('sMore').disabled = m.crowd === 2 || m.cut;
      $('sCut').disabled = m.cut;
    };
  $('sMore').addEventListener('click', () => {
    m.crowd = Math.min(2, m.crowd + 1);
    m.up = m.t;
    say();
  });
  $('sCut').addEventListener('click', () => {
    m.cut = true;
    m.off = m.t;
    say();
  });
  $('sReset').addEventListener('click', () => {
    Object.assign(m, { crowd: 0, cut: false, up: -9 });
    say();
  });
}

/* ---------- chapter: load balancers ---------- */
{
  const h = (w) => clamp(w * 0.5, 170, 210);
  stage('alb', h, (W, H, t) => {
    const y = H / 2,
      x = W * 0.32,
      e = W - 46;
    flow(
      [
        [0, y],
        [x - 30, y],
      ],
      t + 9,
      { c: C.white, gap: 52 },
    );
    flow(
      [
        [0, y],
        [x - 30, y],
      ],
      t + 9,
      { c: C.sky, gap: 52, shift: 26, wire: 0 },
    );
    [
      ['/cart', H * 0.24, C.white, 0],
      ['/images', H * 0.76, C.sky, 0.3],
    ].forEach(([n, yy, c, o]) => {
      flow(
        [
          [x + 30, y],
          [x + 52, yy],
          [e - 30, yy],
        ],
        t + 9 + o,
        { c, gap: 52 },
      );
      server(e, yy, 0.3, { load: 0.4 });
      pill(n, x + (e - x) * 0.5, yy, { bg: c, f: 'Red Hat Mono', size: 14 });
    });
    balancer(x, y, 0.38);
  });
  stage('nlb', h, (W, H, t) => {
    const y = H / 2,
      x = W * 0.42,
      e = W - 46;
    [0.36, 0.5, 0.64].forEach((f, i) =>
      flow(
        [
          [0, H * f],
          [x - 60, H * f],
        ],
        t + 9 + i * 0.07,
        { v: 620, gap: 46, c: i === 1 ? C.white : C.sky },
      ),
    );
    [H * 0.24, H * 0.76].forEach((yy, i) => {
      flow(
        [
          [x + 60, y],
          [x + 84, yy],
          [e - 30, yy],
        ],
        t + 9 + i * 0.05,
        { v: 620, gap: 46 },
      );
      server(e, yy, 0.3, { load: 0.5 });
    });
    pill('203.0.113.7', x, y, { f: 'Red Hat Mono', size: 15 });
    text('fixed IP address', x, y + 38, { size: 14, c: C.soft });
  });
  stage('gwlb', h, (W, H, t) => {
    const y = H * 0.7,
      x = W * 0.27,
      fy = H * 0.27,
      mx = W * 0.5,
      x2 = W * 0.73,
      e = W - 46,
      p = [
        [0, y],
        [x, y],
        [x, fy],
        [mx, fy],
        [x2, fy],
        [x2, y],
        [e - 30, y],
      ];
    line(p, C.line, 2);
    const L = len(p),
      stop = len(p.slice(0, 4)),
      n = Math.floor(L / 40);
    for (let i = 0; i <= n; i++) {
      const d = still ? i * 40 : (t * 110 + i * 40) % (n * 40 + 40),
        id = i % 4 === 0,
        q = walk(p, d);
      if (q && !(id && d > stop - 26)) dot(q[0], q[1], 4, id ? C.hot : C.sky);
    }
    balancer(x, y, 0.36);
    shield(mx, fy, 0.5);
    text('firewall', mx, fy + 50, { size: 14, c: C.soft });
    server(e, y, 0.3, { load: 0.35 });
  });
}

/* ---------- chapter: Auto Scaling, one simulated Friday in 5-minute steps ---------- */
{
  const traffic = (h, rush) =>
    70 +
    175 * Math.exp(-(((h - 11) / 2.6) ** 2)) +
    330 / (1 + Math.exp(-(h - 18) * 11)) / (1 + Math.exp((h - 20.6) * 4)) +
    (rush ? 230 / (1 + Math.exp(-(h - 14.5) * 16)) / (1 + Math.exp((h - 15.4) * 9)) : 0);
  // one server takes 100 visitors a second at 100% CPU, and needs two steps (10 minutes) to start
  function runDay(policy, { min, max, rush }) {
    const run = [],
      need = [],
      cpu = [];
    let paid = 0,
      up = clamp(policy === 'manual' ? 4 : 2, min, max),
      boot = [],
      wait = 0,
      low = 0;
    for (let i = 0; i < 288; i++) {
      const h = i / 12,
        v = traffic(h, rush);
      up += boot.filter((b) => b === i).length;
      boot = boot.filter((b) => b > i);
      const c = v / (up * 100),
        now = up + boot.length;
      let want = now;
      if (policy === 'manual') want = 4;
      if (policy === 'simple' && i >= wait) {
        if (c > 0.7) {
          want = now + 2;
          wait = i + 4;
        } else if (c < 0.3) {
          want = now - 1;
          wait = i + 3;
        }
      }
      if (policy === 'step') {
        if (c > 0.7) want = Math.max(now, up + (c > 1.1 ? 4 : c > 0.9 ? 3 : c > 0.8 ? 2 : 1));
        else if (c < 0.3 && i >= wait) {
          want = now - (c < 0.2 ? 2 : 1);
          wait = i + 2;
        }
      }
      if (policy === 'target') {
        want = Math.ceil(v / 40);
        low = want < now ? low + 1 : 0;
        if (want < now && low < 3) want = now;
      }
      if (policy === 'scheduled') want = h < 8 ? 2 : h < 14 ? 5 : h < 17 ? 3 : h < 21.5 ? 8 : 2;
      if (policy === 'predictive')
        want = Math.ceil(Math.max(...[2, 4, 6].map((k) => traffic(Math.min(24, h + k / 12), false))) / 52);
      want = clamp(want, min, max);
      for (let k = now; k < want; k++) boot.push(i + 2);
      for (let k = now; k > want; k--) boot.length ? boot.pop() : up--;
      run.push(up);
      paid += up + boot.length;
      cpu.push(v / (up * 100));
      need.push(v / 70);
    }
    return { run, need, cpu, slow: cpu.filter((c) => c > 0.7).length * 5, hours: Math.round(paid / 12) };
  }
  const pol = [
    ['manual', 'Manual', 'manuelle', 'You type a number (here 4) and it stays there.'],
    ['simple', 'Simple', 'dynamique', 'CPU above 70%: add 2 servers, then wait.'],
    ['step', 'Step', 'dynamique', 'The higher the CPU, the more servers it adds.'],
    ['target', 'Target tracking', 'dynamique', 'Keep CPU at 40%, like a thermostat.'],
    ['scheduled', 'Scheduled', 'programmée', 'You know the timetable: 8 servers at 17:00.'],
    ['predictive', 'Predictive', 'prédictive', 'Machine learning studies past days and starts servers early.'],
  ];
  $('pol').innerHTML =
    '<div class="head"><span></span><span>Policy</span><span>Minutes too slow</span><span>Server-hours paid</span></div>' +
    pol
      .map(
        ([id, n, fr, d]) =>
          `<label><input type="radio" name="policy" id="pol-${id}" value="${id}"${id === 'simple' ? ' checked' : ''}><span><b>${n}</b>${fr ? ` <span class="soft" lang="fr">${fr}</span>` : ''}<small>${d}</small></span><span id="slow-${id}"></span><span id="paid-${id}"></span></label>`,
      )
      .join('');
  const svg = $('dayC'),
    clock = (i) => `${Math.floor(i / 12)}:${String((i % 12) * 5).padStart(2, '0')}`;
  let r,
    lim,
    cur = -1,
    X,
    Y;
  function draw() {
    const W = svg.clientWidth,
      H = 320,
      l = 30,
      rt = 10,
      t = 26,
      b = 30,
      top = 12;
    if (!W) return;
    X = (i) => l + (i / 288) * (W - l - rt);
    Y = (n) => H - b - (n / top) * (H - b - t);
    const o = lim,
      step = (a) =>
        a
          .map(
            (v, i) =>
              `${i ? '' : 'M' + X(0) + ' ' + Y(v)}${i && v !== a[i - 1] ? `L${X(i)} ${Y(a[i - 1])}L${X(i)} ${Y(v)}` : ''}`,
          )
          .join('') + `L${X(288)} ${Y(a.at(-1))}`,
      need = 'M' + r.need.map((v, i) => `${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join('L');
    let gap = '';
    for (let i = 0; i < 288; i++)
      if (r.cpu[i] > 0.7)
        gap += `M${X(i).toFixed(1)} ${Y(r.run[i])}H${X(i + 1).toFixed(1)}V${Y(r.need[i]).toFixed(1)}H${X(i).toFixed(1)}Z`;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.innerHTML =
      [0, 4, 8, 12]
        .map(
          (n) =>
            `<line x1="${l}" x2="${W - rt}" y1="${Y(n)}" y2="${Y(n)}" stroke="var(--rule)" stroke-width="1"/><text x="${l - 8}" y="${Y(n) + 5}" text-anchor="end">${n}</text>`,
        )
        .join('') +
      [0, 6, 12, 18, 24]
        .map(
          (h) =>
            `<text x="${X(h * 12)}" y="${H - 8}" text-anchor="${h === 0 ? 'start' : h === 24 ? 'end' : 'middle'}">${h === 24 ? '24:00' : h + ':00'}</text>`,
        )
        .join('') +
      `<path d="${step(r.run)}L${X(288)} ${Y(0)}L${X(0)} ${Y(0)}Z" fill="var(--blue)" opacity=".1"/><path d="${gap}" fill="var(--mark)" opacity=".35"/>` +
      [
        ['max', o.max],
        ['min', o.min],
      ]
        .map(
          ([n, v]) =>
            `<line x1="${l}" x2="${W - rt}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--soft)" stroke-width="1.5" stroke-dasharray="6 4"/><text x="${l + 6}" y="${Y(v) - 6}">${n} ${v}</text>`,
        )
        .join('') +
      `<path d="${step(r.run)}" fill="none" stroke="var(--blue)" stroke-width="2.5" stroke-linejoin="round"/><path d="${need}" fill="none" stroke="var(--mark)" stroke-width="2" stroke-linejoin="round"/>` +
      (cur >= 0
        ? `<line x1="${X(cur)}" x2="${X(cur)}" y1="${t}" y2="${H - b}" stroke="var(--ink)" stroke-width="1"/><circle cx="${X(cur)}" cy="${Y(r.run[cur])}" r="5" fill="var(--blue)" stroke="var(--bg)" stroke-width="2"/><circle cx="${X(cur)}" cy="${Y(r.need[cur])}" r="5" fill="var(--mark)" stroke="var(--bg)" stroke-width="2"/>`
        : '');
  }
  function tell() {
    if (cur >= 0) {
      put(
        'dayR',
        `${clock(cur)}: ${r.run[cur]} running, ${Math.ceil(r.need[cur])} needed, CPU at ${Math.min(100, Math.round(r.cpu[cur] * 100))}%.`,
      );
      return;
    }
    const i = r.cpu.indexOf(Math.max(...r.cpu)),
      c = r.cpu[i];
    put(
      'dayR',
      r.slow
        ? `Worst moment: ${clock(i)}, with ${r.run[i]} servers running and ${Math.ceil(r.need[i])} needed. Move along the chart to read any time.`
        : `The servers were always ready in time. The busiest moment was ${clock(i)}, at ${Math.round(c * 100)}% CPU.`,
    );
  }
  function go() {
    const o = { min: +$('gMin').value, max: +$('gMax').value, rush: $('gRush').checked };
    if (o.min > o.max) $('gMin').value = o.min = o.max;
    lim = o;
    put('gMino', o.min);
    put('gMaxo', o.max);
    for (const [id] of pol) {
      const d = runDay(id, o);
      put('slow-' + id, d.slow);
      put('paid-' + id, d.hours);
      if ($('pol-' + id).checked) r = d;
    }
    $('dayT').innerHTML =
      '<thead><tr><th>Time</th><th>Running</th><th>Needed</th><th>CPU</th></tr></thead><tbody>' +
      Array.from({ length: 24 }, (_, h) => h * 12)
        .map(
          (i) =>
            `<tr><td>${clock(i)}</td><td>${r.run[i]}</td><td>${Math.ceil(r.need[i])}</td><td>${Math.min(100, Math.round(r.cpu[i] * 100))}%</td></tr>`,
        )
        .join('') +
      '</tbody>';
    draw();
    tell();
  }
  $('pol').addEventListener('change', go);
  for (const id of ['gMin', 'gMax', 'gRush']) $(id).addEventListener('input', go);
  const pick = (i) => {
    cur = i;
    draw();
    tell();
  };
  svg.addEventListener('pointermove', (e) => {
    const b = svg.getBoundingClientRect();
    pick(clamp(Math.round(((e.clientX - b.left - 30) / (b.width - 40)) * 288), 0, 287));
  });
  svg.addEventListener('pointerleave', () => pick(-1));
  svg.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      pick(clamp((cur < 0 ? 144 : cur) + (e.key === 'ArrowRight' ? 3 : -3), 0, 287));
    } else if (e.key === 'Escape') pick(-1);
  });
  svg.addEventListener('blur', () => pick(-1));
  go();
  const roDay = new ResizeObserver(draw);
  roDay.observe(svg);
}

/* ---------- details to get right ---------- */
{
  const facts = [
    [
      'Free Tier',
      'New accounts get credits: $100 at sign-up and up to $100 more. They last 6 months, or until they are used up.',
      'Free Tier for EC2',
      'https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/ec2-free-tier-usage.html',
    ],
    [
      'User data',
      'The script runs only at the first boot, unless you set it up otherwise.',
      'User data',
      'https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/user-data.html',
    ],
    [
      'Instance names',
      'There is one dot, as in m5.2xlarge. Family and generation come before it, the size after it. Letters after the number are options.',
      'Naming conventions',
      'https://docs.aws.amazon.com/ec2/latest/instancetypes/instance-type-names.html',
    ],
    [
      'Savings Plans',
      'An EC2 Instance Savings Plan (up to 72%) belongs to one family in one Region. A Compute Savings Plan (up to 66%) covers every family and Region, plus Fargate and Lambda.',
      'Savings Plans types',
      'https://docs.aws.amazon.com/savingsplans/latest/userguide/plan-types.html',
    ],
    [
      'Losing a Spot Instance',
      'It happens mainly because AWS needs the machines back. You get two minutes’ notice. It can also happen when the Spot price rises above your maximum.',
      'Spot interruptions',
      'https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/spot-interruptions.html',
    ],
    [
      'Amazon Linux',
      'Use Amazon Linux 2023. Support for Amazon Linux 2 ended on 30 June 2026.',
      'Amazon Linux 2 FAQ',
      'https://aws.amazon.com/amazon-linux-2/faqs/',
    ],
    [
      'Launch templates',
      'An Auto Scaling group reads its settings from a launch template. Accounts opened since October 2024 can’t create the older launch configurations.',
      'Launch configurations',
      'https://docs.aws.amazon.com/autoscaling/ec2/userguide/launch-configurations.html',
    ],
    [
      'Classic Load Balancer',
      'It is the previous generation. It still works, and AWS recommends moving to a newer type. Its page gives no shutdown date.',
      'Classic Load Balancer',
      'https://docs.aws.amazon.com/elasticloadbalancing/latest/classic/introduction.html',
    ],
    [
      'CPU and memory',
      'CloudWatch measures the CPU for you. It doesn’t see the memory until you install the CloudWatch agent.',
      'Memory metrics',
      'https://repost.aws/knowledge-center/cloudwatch-memory-metrics-ec2',
    ],
  ];
  $('facts').innerHTML = facts
    .map(
      ([topic, fact, source, url]) =>
        `<tr><td>${topic}</td><td>${fact}</td><td><a href="${url}">${source}</a></td></tr>`,
    )
    .join('');
}

/* ---------- quiz ---------- */
{
  const Q = [
    // question, options, right index, why, chapter id, chapter name
    [
      'A nightly job converts product photos. It can stop at any moment and continue later. Which option costs least?',
      ['On-Demand Instances', 'Spot Instances', 'Reserved Instances for three years', 'Dedicated Hosts'],
      1,
      'Work that can be interrupted is the signature of Spot, up to 90% off. A reservation bills every hour of the day, and this job only runs at night.',
      'pricing',
      'Pricing',
    ],
    [
      'A company commits to a fixed spend per hour for one year. During that year it will change instance families, change Regions and move some work to AWS Fargate. What should it buy?',
      [
        'Standard Reserved Instances',
        'An EC2 Instance Savings Plan',
        'A Compute Savings Plan',
        'Capacity Reservations',
      ],
      2,
      'Only the Compute Savings Plan follows you across families, Regions and Fargate. The EC2 Instance plan can save more, but it locks one family in one Region.',
      'pricing',
      'Pricing',
    ],
    [
      'A software licence is counted per physical processor socket. Which option lets the company use it on EC2?',
      ['Dedicated Hosts', 'Dedicated Instances', 'Spot Instances', 'Reserved Instances'],
      0,
      'A Dedicated Host shows you the physical server and its sockets. Dedicated Instances also keep other customers away, but you can’t see or choose the machine.',
      'pricing',
      'Pricing',
    ],
    [
      'Which family fits a large database that keeps its data in memory?',
      ['C', 'T', 'I', 'R'],
      3,
      'R is memory optimized, about 8 GB for each vCPU. I also has plenty of memory, but you choose it for heavy reading and writing on local disks.',
      'types',
      'Types',
    ],
    [
      'An instance keeps files on an instance store volume. Someone stops the instance and starts it again. What happened to the files?',
      ['They are still there', 'They were moved to S3', 'They are lost', 'They are kept for 24 hours'],
      2,
      'Instance store is a disk inside the physical machine and doesn’t survive a stop. An EBS volume would have kept the files.',
      'instance',
      'Instance',
    ],
    [
      'You need ten servers with the same installed software, ready as soon as they start, in another Region. What do you do?',
      [
        'Create an AMI and copy it to that Region',
        'Attach one EBS volume to ten instances in that Region',
        'Write a longer user data script',
        'Extend the Auto Scaling group to the second Region',
      ],
      0,
      'The AMI holds the installed software, and it must be copied because it belongs to one Region. An EBS volume can’t leave its zone, and an Auto Scaling group can’t span Regions.',
      'ami',
      'AMI',
    ],
    [
      'A server changes from t2.micro to t2.large. What is this called?',
      ['Horizontal scaling', 'Elasticity', 'Vertical scaling', 'High availability'],
      2,
      'Same machine, more resources: vertical scaling, or scale up. Horizontal scaling would add a second machine.',
      'scaling',
      'Scaling',
    ],
    [
      'A website runs on one server. What makes it highly available?',
      [
        'Moving it to a larger instance',
        'Buying a Reserved Instance',
        'Creating an AMI of the server every night',
        'Running servers in two Availability Zones behind a load balancer',
      ],
      3,
      'It has to survive the loss of a whole zone. A nightly AMI helps you rebuild, but the site is still down until you do.',
      'scaling',
      'Scaling',
    ],
    [
      'Requests for /cart and /images must go to different groups of servers. Which load balancer?',
      ['Application Load Balancer', 'Network Load Balancer', 'Gateway Load Balancer', 'Classic Load Balancer'],
      0,
      'Choosing by path means reading the web request, which is layer 7. The Network Load Balancer only sees the connection.',
      'elb',
      'Load balancer',
    ],
    [
      'An online game uses UDP and needs very little delay and one fixed IP address per zone. Which service?',
      ['Application Load Balancer', 'Network Load Balancer', 'Gateway Load Balancer', 'Auto Scaling group'],
      1,
      'UDP, speed and a fixed IP all point to the Network Load Balancer. The Application one gives you a fixed DNS name, but you can’t give it a fixed IP address.',
      'elb',
      'Load balancer',
    ],
    [
      'A server behind a load balancer crashes. What starts its replacement?',
      ['The load balancer', 'CloudWatch', 'The Auto Scaling group', 'The AMI'],
      2,
      'The load balancer only stops sending it visitors. The Auto Scaling group sees one server too few, and launches a new one from its launch template.',
      'asg',
      'Auto Scaling',
    ],
    [
      'Traffic jumps every Friday at 17:00. Which scaling policy is the simplest fit?',
      ['Scheduled scaling', 'Simple scaling on a CPU alarm', 'Manual scaling', 'Step scaling'],
      0,
      'You know the day and the time, so raise the capacity just before. A CPU alarm reacts only once the servers are already busy.',
      'asg',
      'Auto Scaling',
    ],
  ];
  let s = { i: 0, a: [] };
  const KEY = 'ec2-explained-quiz',
    save = () => {
      try {
        localStorage.setItem(KEY, JSON.stringify(s));
      } catch {}
    };
  const valid = (d) =>
    d &&
    Number.isInteger(d.i) &&
    d.i >= 0 &&
    d.i <= Q.length &&
    Array.isArray(d.a) &&
    d.a.every((x) => x == null || (Number.isInteger(x) && x >= 0 && x < 4));
  function show(focus) {
    const n = s.i,
      right = Q.filter((q, i) => s.a[i] === q[2]).length,
      dots = `<div class="dots" aria-hidden="true">${Q.map((q, i) => `<i class="${s.a[i] == null ? '' : s.a[i] === q[2] ? 'ok' : 'no'}${i === n ? ' now' : ''}"></i>`).join('')}</div>`;
    if (n >= Q.length) {
      const again = [...new Map(Q.filter((q, i) => s.a[i] !== q[2]).map((q) => [q[4], q[5]]))];
      $('qz').innerHTML =
        `${dots}<h3 tabindex="-1" id="qh">${right} of ${Q.length} correct</h3><p>${again.length ? `Read again: ${again.map(([id, nm]) => `<a href="#${id}">${nm}</a>`).join(', ')}.` : 'Nothing to read again. Try AWS’s own practice questions next.'}</p><button class="btn" id="qAgain">Try again</button>`;
      $('qAgain').addEventListener('click', () => {
        s = { i: 0, a: [] };
        save();
        show(true);
      });
    } else {
      const [q, o, k, why, id, nm] = Q[n],
        got = s.a[n],
        done = got != null;
      $('qz').innerHTML =
        `${dots}<p class="soft small">Question ${n + 1} of ${Q.length}</p><h3 tabindex="-1" id="qh">${q}</h3><div class="opts">${o.map((x, i) => `<button data-i="${i}"${done ? ' disabled' : ''} class="${done && i === k ? 'right' : done && i === got ? 'wrong' : ''}"><span>${x}</span>${done && i === k ? '<span>Correct</span>' : done && i === got ? '<span>Your answer</span>' : ''}</button>`).join('')}</div>${done ? `<p role="status"><b>${got === k ? 'Correct.' : 'Not this one.'}</b> ${why} <a href="#${id}">Chapter: ${nm}</a></p><button class="btn" id="qNext">${n + 1 < Q.length ? 'Next question' : 'See your score'}</button>` : ''}`;
      $('qz')
        .querySelector('.opts')
        .addEventListener('click', (e) => {
          const b = e.target.closest('button');
          if (!b || s.a[n] != null) return;
          s.a[n] = +b.dataset.i;
          save();
          show();
          $('qNext').focus({ preventScroll: true });
        });
      if (done)
        $('qNext').addEventListener('click', () => {
          s.i++;
          save();
          show(true);
        });
    }
    if (focus) $('qh').focus({ preventScroll: true });
  }
  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    if (valid(d)) s = d;
  } catch {}
  show();
}
