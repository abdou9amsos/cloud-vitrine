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
const still = matchMedia('(prefers-reduced-motion: reduce)').matches,
  num = (n) => n.toLocaleString('en');
const put = (id, s) => {
    const e = $(id);
    if (e.textContent !== String(s)) e.textContent = s;
  },
  on = (id) => $(id).checked;
const flip = (ids, fn) => {
  for (const id of ids) $(id).addEventListener('change', fn);
};
// a row of buttons of which one is chosen; returns the function that chooses
const picker = (id, list, now, fn) => {
  const e = $(id);
  e.innerHTML = list
    .map(([v, n]) => `<button class="btn" data-v="${v}" aria-pressed="${v === now}">${n}</button>`)
    .join('');
  const set = (v) => {
    for (const b of e.children) b.setAttribute('aria-pressed', b.dataset.v === v);
    fn(v);
  };
  e.addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (b) set(b.dataset.v);
  });
  return set;
};

/* ---------- drawing kit: every stage uses these shapes ---------- */
const C = {
  panel: '#35217a',
  panel2: '#4a32a0',
  line: '#7a66cf',
  soft: '#cfc3f7',
  white: '#fff',
  body: '#f7f4ff',
  shade: '#d8cdf6',
  deep: '#150930',
  slot: '#46328f',
  key: '#6a3fd4',
  lilac: '#cdbbff',
  mist: '#5a43a8',
  hot: '#ff6b3d',
  hotT: '#ff9a78',
  no: '#e8501f',
  pub: '#14684c',
  pubT: '#a9f0cf',
  priv: '#2350b0',
  privT: '#c5d9ff',
  ink: '#22104f',
  shadow: 'rgba(12,4,38,.45)',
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
const line = (p, c, w, dash, off = 0) => {
  g.save();
  g.strokeStyle = c;
  g.lineWidth = w;
  g.lineCap = g.lineJoin = 'round';
  if (dash) {
    g.setLineDash(dash);
    g.lineDashOffset = off;
  }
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
const at = (a, fn) => {
  if (a <= 0) return;
  g.save();
  g.globalAlpha *= clamp(a);
  fn();
  g.restore();
};
const face = (o, z) => `${o.w ?? 600} ${z}px "${o.f ?? 'Red Hat Text'}",sans-serif`;
const text = (s, x, y, o = {}) => {
  g.save();
  g.globalAlpha *= o.a ?? 1;
  g.font = face(o, Math.max(13, o.size ?? 16));
  g.fillStyle = o.c ?? C.white;
  g.textAlign = o.al ?? 'center';
  g.fillText(s, x, y);
  g.restore();
};
const pill = (s, x, y, o = {}) => {
  const z = Math.max(13, o.size ?? 15);
  g.save();
  g.globalAlpha *= clamp(o.a ?? 1);
  g.font = face({ w: 700, f: o.f }, z);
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
const head = (x, y, r, rot, c) => {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  g.fillStyle = c;
  g.beginPath();
  g.moveTo(-r * 0.55, -r);
  g.lineTo(r, 0);
  g.lineTo(-r * 0.55, r);
  g.closePath();
  g.fill();
  g.restore();
};
const outline = (x, y, w, h, r, c, lw, dash, off = 0) => {
  g.save();
  g.strokeStyle = c;
  g.lineWidth = lw;
  if (dash) {
    g.setLineDash(dash);
    g.lineDashOffset = off;
  }
  rr(x, y, w, h, r);
  g.stroke();
  g.restore();
};
const net = (x, y, w, h, name, o = {}) => {
  g.fillStyle = o.c ?? C.panel;
  rr(x, y, w, h, o.r ?? 14);
  g.fill();
  if (o.edge) outline(x, y, w, h, o.r ?? 14, o.edge, o.lw ?? 3);
  if (name) text(name, x + 12, y + (o.size ?? 15) + 8, { al: 'left', size: o.size ?? 15, c: o.t ?? C.soft });
};

// things, drawn around their centre in their own units and scaled by s
function server(x, y, s, o = {}) {
  const { on = 1, load = 0.35, a = 1 } = o,
    w = 210,
    h = 80,
    X = -w / 2,
    Y = -h / 2;
  box(x, y, s, a, () => {
    g.fillStyle = C.shadow;
    rr(X + 8, Y + 11, w, h, 16);
    g.fill();
    g.fillStyle = on ? C.body : '#a096c6';
    rr(X, Y, w, h, 16);
    g.fill();
    g.save();
    rr(X, Y, w, h, 16);
    g.clip();
    g.fillStyle = on ? C.shade : '#8679b3';
    g.fillRect(X, Y + h - 22, w, 22);
    g.restore();
    g.fillStyle = C.deep;
    rr(X + 12, Y + 12, w - 24, 38, 8);
    g.fill();
    for (let k = 0; k < 5; k++) {
      g.fillStyle = C.slot;
      rr(X + 22 + k * 25, Y + 20, 18, 22, 3);
      g.fill();
    }
    dot(X + w - 32, Y + 31, 8, on ? '#a78bff' : '#5b4c8c');
    g.fillStyle = '#ab9bd8';
    rr(X + 14, Y + h - 16, w - 28, 10, 5);
    g.fill();
    if (on && load > 0) {
      g.fillStyle = C.key;
      rr(X + 14, Y + h - 16, (w - 28) * load, 10, 5);
      g.fill();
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
function database(x, y, s, a = 1) {
  box(x, y, s, a, () => {
    const w = 150,
      h = 120,
      e = 26;
    g.fillStyle = C.shadow;
    g.beginPath();
    g.ellipse(8, h / 2 + 12, w / 2, e, 0, 0, TAU);
    g.fill();
    g.fillStyle = C.shade;
    g.beginPath();
    g.moveTo(-w / 2, -h / 2);
    g.lineTo(-w / 2, h / 2);
    g.ellipse(0, h / 2, w / 2, e, 0, Math.PI, 0, true);
    g.lineTo(w / 2, -h / 2);
    g.closePath();
    g.fill();
    g.strokeStyle = '#8d79c9';
    g.lineWidth = 5;
    for (const v of [-18, 24]) {
      g.beginPath();
      g.ellipse(0, v, w / 2 - 3, e, 0, Math.PI * 0.98, 0.02, true);
      g.stroke();
    }
    g.fillStyle = C.white;
    g.beginPath();
    g.ellipse(0, -h / 2, w / 2, e, 0, 0, TAU);
    g.fill();
  });
}
function cloud(x, y, s, c = C.mist, a = 1) {
  box(x, y, s, a, () => {
    const p = (dx, dy, q) => {
      g.fillStyle = q;
      g.beginPath();
      g.arc(-70 + dx, 20 + dy, 46, 0, TAU);
      g.moveTo(52 + dx, -22 + dy);
      g.arc(-10 + dx, -22 + dy, 62, 0, TAU);
      g.moveTo(118 + dx, 14 + dy);
      g.arc(66 + dx, 14 + dy, 52, 0, TAU);
      g.rect(-70 + dx, 6 + dy, 136, 60);
      g.fill();
    };
    p(8, 12, C.shadow);
    p(0, 0, c);
  });
}
const disc = (r, c = C.white) => {
  dot(6, 9, r, C.shadow);
  dot(0, 0, r, c);
};
const ghost = (x, y, r) => {
  g.save();
  g.fillStyle = C.panel;
  g.setLineDash([7, 6]);
  g.strokeStyle = C.line;
  g.lineWidth = 2.5;
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.fill();
  g.stroke();
  g.restore();
};
function gate(x, y, s, a = 1) {
  box(x, y, s, a, () => {
    disc(66);
    g.strokeStyle = C.key;
    g.lineCap = 'butt';
    for (const [r, w] of [
      [32, 11],
      [14, 7],
    ]) {
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(-r, 38);
      g.lineTo(-r, -6);
      g.arc(0, -6, r, Math.PI, 0);
      g.lineTo(r, 38);
      g.stroke();
    }
  });
}
function nat(x, y, s, a = 1) {
  box(x, y, s, a, () => {
    disc(66);
    line(
      [
        [4, -34],
        [-32, -34],
        [-32, 34],
        [4, 34],
      ],
      C.key,
      10,
    );
    line(
      [
        [-10, 0],
        [28, 0],
      ],
      C.key,
      10,
    );
    head(34, 0, 16, 0, C.key);
  });
}
function hub(x, y, s, a = 1) {
  box(x, y, s, a, () => {
    disc(86);
    for (let i = 0; i < 4; i++) {
      const r = (i * Math.PI) / 2;
      line(
        [
          [0, 0],
          [Math.cos(r) * 46, Math.sin(r) * 46],
        ],
        C.key,
        11,
      );
      head(Math.cos(r) * 52, Math.sin(r) * 52, 17, r, C.key);
    }
    dot(0, 0, 14, C.key);
  });
}
function shield(x, y, s, ok = 1, a = 1) {
  box(x, y, s, a, () => {
    g.fillStyle = ok ? C.white : C.no;
    g.beginPath();
    g.moveTo(0, -62);
    g.lineTo(50, -44);
    g.lineTo(50, 4);
    g.quadraticCurveTo(46, 44, 0, 66);
    g.quadraticCurveTo(-46, 44, -50, 4);
    g.lineTo(-50, -44);
    g.closePath();
    g.fill();
    if (ok)
      line(
        [
          [-20, 0],
          [-5, 16],
          [22, -16],
        ],
        C.key,
        12,
      );
    else {
      line(
        [
          [-17, -17],
          [17, 17],
        ],
        '#fff',
        12,
      );
      line(
        [
          [17, -17],
          [-17, 17],
        ],
        '#fff',
        12,
      );
    }
  });
}
const mark = (x, y, s, ok, a = 1) =>
  box(x, y, s, a, () => {
    dot(0, 0, 26, ok ? C.white : C.no);
    if (ok)
      line(
        [
          [-11, 1],
          [-3, 10],
          [12, -9],
        ],
        C.key,
        7,
      );
    else {
      line(
        [
          [-9, -9],
          [9, 9],
        ],
        '#fff',
        7,
      );
      line(
        [
          [9, -9],
          [-9, 9],
        ],
        '#fff',
        7,
      );
    }
  });
function mail(x, y, s, o = {}) {
  box(x, y, s, o.a ?? 1, () => {
    g.fillStyle = C.shadow;
    rr(-30, -18, 70, 48, 8);
    g.fill();
    g.fillStyle = o.c ?? C.white;
    rr(-35, -25, 70, 48, 8);
    g.fill();
    line(
      [
        [-29, -17],
        [0, 6],
        [29, -17],
      ],
      o.e ?? C.key,
      6,
    );
  });
}
function bucket(x, y, s, a = 1) {
  box(x, y, s, a, () => {
    const b = (dx, dy, c) => {
      g.fillStyle = c;
      g.beginPath();
      g.moveTo(-74 + dx, -58 + dy);
      g.lineTo(-54 + dx, 62 + dy);
      g.quadraticCurveTo(dx, 90 + dy, 54 + dx, 62 + dy);
      g.lineTo(74 + dx, -58 + dy);
      g.closePath();
      g.fill();
    };
    b(7, 11, C.shadow);
    b(0, 0, C.body);
    g.fillStyle = C.shade;
    g.beginPath();
    g.ellipse(0, -58, 74, 20, 0, 0, TAU);
    g.fill();
    g.fillStyle = C.ink;
    g.font = '800 58px "Red Hat Display",sans-serif';
    g.textAlign = 'center';
    g.fillText('S3', 0, 28);
  });
}
function office(x, y, s, a = 1) {
  box(x, y, s, a, () => {
    g.fillStyle = C.shadow;
    rr(-86, -128, 190, 280, 8);
    g.fill();
    g.fillStyle = C.body;
    rr(-95, -140, 190, 280, 8);
    g.fill();
    g.fillStyle = C.shade;
    g.fillRect(-95, 120, 190, 20);
    for (let r = 0; r < 4; r++)
      for (let c = 0; c < 3; c++) {
        g.fillStyle = (r * 3 + c) % 4 === 1 ? C.lilac : '#8f7fcf';
        rr(-73 + c * 54, -116 + r * 50, 38, 32, 4);
        g.fill();
      }
    g.fillStyle = C.key;
    rr(-22, 92, 44, 48, 4);
    g.fill();
  });
}
function laptop(x, y, s, a = 1) {
  box(x, y, s, a, () => {
    g.fillStyle = C.shadow;
    rr(-92, -80, 200, 140, 12);
    g.fill();
    g.fillStyle = C.body;
    rr(-100, -92, 200, 140, 12);
    g.fill();
    g.fillStyle = C.key;
    rr(-86, -78, 172, 112, 6);
    g.fill();
    g.fillStyle = C.shade;
    g.beginPath();
    g.moveTo(-100, 48);
    g.lineTo(100, 48);
    g.lineTo(134, 74);
    g.lineTo(-134, 74);
    g.closePath();
    g.fill();
    g.fillStyle = C.body;
    rr(-134, 72, 268, 11, 5);
    g.fill();
  });
}
function lock(x, y, s, o = {}) {
  box(x, y, s, o.a ?? 1, () => {
    const c = o.c ?? C.white;
    g.strokeStyle = c;
    g.lineWidth = 11;
    g.beginPath();
    g.moveTo(-20, 0);
    g.lineTo(-20, -22);
    g.arc(0, -22, 20, Math.PI, o.open ? -0.35 : 0);
    if (!o.open) g.lineTo(20, 0);
    g.stroke();
    g.fillStyle = c;
    rr(-34, -6, 68, 54, 10);
    g.fill();
    dot(0, 16, 8, o.k ?? C.key);
    line(
      [
        [0, 18],
        [0, 32],
      ],
      o.k ?? C.key,
      6,
    );
  });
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
  const { v = 120, gap = 34, c = C.white, r = 4, wire = C.line, a = 1, wob = 0 } = o;
  at(a, () => {
    if (wire) line(p, wire, 2);
    if (still) age = 60;
    if (age <= 0) return;
    const L = len(p);
    let n = Math.max(0, Math.ceil((v * age - L) / gap));
    for (let d = v * age - n * gap; d >= 0; d -= gap, n++) {
      const q = walk(p, d + (wob ? Math.sin(n * 2.3 + age * 1.7) * wob : 0));
      if (q) dot(q[0], q[1], r, c);
    }
  });
}
// dots that hit a closed door and fall back
function bounce(a, b, t, c, r = 4) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
    ux = (b[0] - a[0]) / l,
    uy = (b[1] - a[1]) / l;
  for (let i = 0; i < 3; i++) {
    const p = still ? (i + 1) / 4 : (t * 0.42 + i / 3) % 1,
      k = clamp((p - 0.7) / 0.3),
      d = Math.min(1, p / 0.7);
    at(1 - k, () =>
      dot(
        lerp(a[0], b[0], d) - ux * 24 * k + Math.abs(uy) * 18 * k * k,
        lerp(a[1], b[1], d) - uy * 24 * k + Math.abs(ux) * 18 * k * k,
        r,
        c,
      ),
    );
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

/* ---------- one packet on the first screen ---------- */
let journey;
{
  const m = { j: 'shop', igw: true, nat: true, at: 0 };
  const geo = (w) => {
    const k = clamp(w / 640, 0.62, 1.1),
      hi = Math.max(66, 84 * k),
      row = Math.max(44, 44 * k),
      vt = 8 + hi + Math.max(32, 44 * k),
      pt = vt + row,
      ph = Math.max(108, 122 * k),
      rt = pt + ph + Math.max(20, 26 * k);
    return {
      k,
      hi,
      vt,
      pt,
      ph,
      rt,
      p: 12 * k,
      h: Math.round(rt + ph + 12 * k + 8),
      top: 8 + hi,
      bus: 8 + hi + (vt - 8 - hi) * 0.36,
      gx: w * 0.3,
      nx: w * 0.71,
      ux: w * 0.57,
      sx: w * 0.85,
      wy: pt + ph * 0.53,
      dy: rt + ph * 0.46,
      rail: vt + row * 0.8,
      gr: Math.max(18, 29 * k),
      rw: 66 * k,
      rh: 32 * k,
      dw: 46 * k,
      dh: Math.max(26, 40 * k),
    };
  };
  // a journey is a list of legs; each may end at a check that says yes or no
  const legs = (q) => {
    const { gx, nx, ux, sx, top, bus, vt, pt, ph, rt, wy, dy, rail, rh, dw, dh, gr } = q,
      L = [],
      go = (p, kind, ok = true, m) => L.push({ p, kind, ok, m }),
      gm = [gx + gr * 0.75, vt - gr * 0.6],
      into = (x) =>
        go(
          x === gx
            ? [
                [gx, top],
                [gx, vt],
              ]
            : [
                [x, top],
                [x, bus],
                [gx, bus],
                [gx, vt],
              ],
          'route',
          m.igw && m.j !== 'steal',
          gm,
        );
    if (m.j === 'shop' || m.j === 'ssh' || m.j === 'steal') {
      into(m.j === 'shop' ? gx : sx);
      if (m.igw && m.j !== 'steal') {
        go(
          [
            [gx, vt],
            [gx, pt],
          ],
          'acl',
        );
        go(
          [
            [gx, pt],
            [gx, wy - rh],
          ],
          'sg',
          m.j === 'shop',
        );
        if (m.j === 'shop')
          go([
            [gx, wy - rh],
            [gx, wy],
          ]);
      }
    }
    if (m.j === 'db') {
      go(
        [
          [gx, wy],
          [gx, wy + rh],
        ],
        'route',
      );
      go(
        [
          [gx, wy + rh],
          [gx, (pt + ph + rt) / 2],
        ],
        'acl',
      );
      go(
        [
          [gx, (pt + ph + rt) / 2],
          [gx, dy - dh],
        ],
        'sg',
      );
      go([
        [gx, dy - dh],
        [gx, dy],
      ]);
    }
    if (m.j === 'up') {
      const rx = nx - (nx - gx - dw) * 0.25;
      go(
        [
          [gx, dy],
          [gx + dw, dy],
        ],
        'sg',
      );
      go(
        [
          [gx + dw, dy],
          [rx, dy],
        ],
        'route',
        m.nat,
      );
      if (m.nat) {
        go(
          [
            [rx, dy],
            [nx, dy],
            [nx, (pt + ph + rt) / 2],
          ],
          'acl',
        );
        go([
          [nx, (pt + ph + rt) / 2],
          [nx, wy],
        ]);
        go(
          [
            [nx, wy],
            [nx, rail],
            [gx, rail],
            [gx, vt],
          ],
          'route',
          m.igw,
          gm,
        );
        if (m.igw)
          go([
            [gx, vt],
            [gx, bus],
            [ux, bus],
            [ux, top],
          ]);
      }
    }
    return L;
  };
  const st = stage(
    'net',
    (w) => geo(w).h,
    (W, H, t) => {
      const q = geo(W),
        { k, p, gx, nx, ux, sx, top, bus, vt, pt, ph, rt, wy, dy, rail, gr } = q,
        L = legs(q),
        ok = L.every((l) => l.ok),
        fs = clamp(16 * k, 13, 17),
        far = clamp(15 * k, 13, 16);
      g.fillStyle = C.lilac;
      rr(8, 8, W - 16, q.hi, 14);
      g.fill();
      text('Internet', 20, 8 + fs + 7, { al: 'left', size: fs, c: C.ink, w: 700 });
      person(gx, 8 + q.hi * 0.42, 0.58 * Math.max(0.8, k), C.key);
      text('customer', gx, top - 9, { size: far, c: C.ink });
      server(ux, 8 + q.hi * 0.38, 0.32 * Math.max(0.8, k));
      text('update server', ux, top - 9, { size: far, c: C.ink });
      person(sx, 8 + q.hi * 0.42, 0.58 * Math.max(0.8, k), '#b8300a');
      text('stranger', sx, top - 9, { size: far, c: C.ink });
      net(8, vt, W - 16, H - vt - 8, '', { edge: C.white });
      text('Your VPC', 20, vt + fs + 7, { al: 'left', size: fs, w: 700 });
      if (W >= 430)
        text('10.0.0.0/16', W - 20, vt + fs + 7, { al: 'right', size: fs * 0.95, f: 'Red Hat Mono', c: C.soft });
      [
        [pt, C.pub, C.pubT, 'Public subnet', '10.0.1.0/24'],
        [rt, C.priv, C.privT, 'Private subnet', '10.0.2.0/24'],
      ].forEach(([y, c, tc, n, r]) => {
        net(8 + p, y, W - 16 - 2 * p, ph, '', { c });
        const x = (gx + nx) / 2;
        text(n, x, y + fs + 7, { size: fs, c: tc, w: 700 });
        if (W >= 520) text(r, x, y + fs * 2.1 + 9, { size: fs * 0.92, f: 'Red Hat Mono', c: tc });
      });
      // every road, then the one in use
      const roads = [
        [
          [gx, top],
          [gx, dy],
        ],
        [
          [ux, top],
          [ux, bus],
          [gx, bus],
        ],
        [
          [sx, top],
          [sx, bus],
          [ux, bus],
        ],
        [
          [gx, dy],
          [nx, dy],
          [nx, rail],
          [gx, rail],
        ],
      ];
      for (const r of roads) line(r, 'rgba(207,195,247,.38)', 2);
      for (const l of L) line(l.p, C.white, 3.5);
      const ring = (x, y, a, b) => outline(x - a, y - b, 2 * a, 2 * b, 10 * k + 3, 'rgba(255,255,255,.55)', 2.5);
      ring(gx, wy, q.rw, q.rh);
      ring(gx, dy, q.dw, q.dh);
      server(gx, wy, 0.5 * k, { load: 0.4 });
      text('web server', gx + q.rw + 8, wy + far * 0.35, { al: 'left', size: far });
      database(gx, dy, q.dh / 104);
      text('database', gx, dy + q.dh + far + 3, { size: far });
      if (m.nat) nat(nx, wy, gr / 66);
      else ghost(nx, wy, gr);
      [m.nat ? 'NAT' : 'no NAT', 'gateway'].forEach((s, i) =>
        text(s, nx + gr + 7, wy + far * (i ? 0.95 : -0.25), { al: 'left', size: far, c: m.nat ? C.white : C.pubT }),
      );
      if (m.igw) gate(gx, vt, gr / 66);
      else ghost(gx, vt, gr);
      text(m.igw ? 'internet gateway' : 'no gateway', gx + gr + 7, vt + fs + 7, { al: 'left', size: far, c: C.soft });
      // where is the packet now?
      const v = 150 * k + 45,
        seen = [];
      let T = still ? 1e6 : t - m.at,
        pos = null,
        back = false,
        end = L.at(-1).p.at(-1);
      for (const l of L) {
        const d = len(l.p) / v;
        if (T < d) {
          pos = walk(l.p, T * v);
          T = -1;
          break;
        }
        T -= d;
        if (l.kind) {
          seen.push([l, clamp(T / 0.18)]);
          if (T < 0.42) {
            pos = l.p.at(-1);
            T = -1;
            break;
          }
          T -= 0.42;
        }
      }
      if (T >= 0) {
        const all = L.flatMap((l) => l.p).reverse(),
          d = len(all) / (v * 1.7);
        if (still) pos = end;
        else if (!ok) {
          pos = end;
          if (T > 1.8) m.at = t;
        } else if (T < 0.3) pos = end;
        else if (T - 0.3 < d) {
          pos = walk(all, (T - 0.3) * v * 1.7);
          back = true;
        } else if (T - 0.3 - d > 0.7) m.at = t;
      }
      for (const [l, a] of seen) {
        const [x, y] = l.m ?? l.p.at(-1);
        if (l.kind === 'acl') shield(x, y, Math.max(0.23, 0.34 * k) * pop(a), l.ok, a);
        else mark(x, y, Math.max(0.34, 0.5 * k) * pop(a), l.ok, a);
      }
      if (pos) {
        const shift = still || (!ok && T >= 0) ? -20 * Math.max(0.7, k) : 0;
        mail(
          pos[0] + (shift && end[1] === dy ? shift : 0),
          pos[1] + (shift && end[1] !== dy ? shift * (ok ? 0 : 1) : 0),
          Math.max(0.36, 0.44 * k),
          back ? { c: C.lilac } : m.j === 'steal' || m.j === 'ssh' ? { c: C.hot, e: '#2a0d02' } : {},
        );
      }
    },
  );
  const wall = 'There is no internet gateway, so the VPC has no door to the internet. The packet stops at the wall.';
  const say = () => {
    const { j, igw, nat } = m,
      r = {
        shop: igw
          ? [
              'found',
              'allowed',
              'allowed',
              'The internet gateway, the route and both guards all say yes. The shop answers.',
            ]
          : ['none', 'not asked', 'not asked', wall],
        db: [
          'local',
          'allowed',
          'allowed',
          'Inside a VPC the local route is always there. The database accepts port 3306, and only from the web servers.',
        ],
        up: !nat
          ? [
              'none',
              'not asked',
              'allowed',
              'The private subnet has no route out, so the packet never leaves it. Nobody can come in this way either.',
            ]
          : igw
            ? [
                'found',
                'allowed',
                'allowed',
                'The database starts the call. The NAT gateway sends it out under its own public address and brings the answer back.',
              ]
            : [
                'none',
                'allowed',
                'allowed',
                'The NAT gateway itself leaves through the internet gateway. Without that door, the update can’t arrive.',
              ],
        steal: igw
          ? [
              'none',
              'not asked',
              'not asked',
              'The database has only a private address, and no route leads to it from the internet. The guards aren’t even asked.',
            ]
          : ['none', 'not asked', 'not asked', wall],
        ssh: igw
          ? [
              'found',
              'allowed',
              'refused',
              'This is still the default network ACL, which lets everything pass. The security group accepts only port 443, so remote login on port 22 is refused.',
            ]
          : ['none', 'not asked', 'not asked', wall],
      }[j];
    ['hRoute', 'hAcl', 'hSg'].forEach((id, i) => {
      put(id, r[i]);
      $(id).className = /none|refused/.test(r[i]) ? 'no' : '';
    });
    put('hLog', r[3]);
    m.at = st.t;
  };
  journey = {
    get: () => m.j,
    set: picker(
      'hPick',
      [
        ['shop', 'Customer to shop'],
        ['db', 'Shop to database'],
        ['up', 'Database to updates'],
        ['steal', 'Stranger to database'],
        ['ssh', 'Stranger to port 22'],
      ],
      m.j,
      (v) => {
        m.j = v;
        say();
      },
    ),
  };
  flip(['hIgw', 'hNat'], () => {
    m.igw = on('hIgw');
    m.nat = on('hNat');
    say();
  });
  say();
}

/* ---------- film chapters ---------- */
{
  const v = $('v'),
    ch = [
      [0, 'The idea'],
      [15.4, 'VPC and subnets'],
      [30.8, 'Routes and doors'],
      [54.4, 'Two guards'],
      [77.9, 'Flow logs'],
      [87.7, 'Joining networks'],
      [110.5, 'Joining an office'],
      [130.2, 'Client VPN'],
      [141.1, 'The whole map'],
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
  // the browser's control bar is slow to draw the first time and would freeze the stage above, so it waits for the film to start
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
      all = +r.headers.get('content-length') || 16e6,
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

/* ---------- chapter: VPC, one range cut into subnets ---------- */
{
  const m = { n: 24, was: 24, at: -9 },
    grid = (n) => [2 ** Math.ceil((n - 16) / 2), 2 ** Math.floor((n - 16) / 2)];
  const st = stage(
    'cut',
    (w) => (w < 660 ? Math.min(w - 28, 230) + 222 : clamp(w * 0.34, 270, 350)),
    (W, H, t) => {
      const nar = W < 660,
        S = nar ? Math.min(W - 28, 230) : H - 28,
        x0 = nar ? (W - S) / 2 : clamp(W * 0.06, 14, 70),
        y0 = 14,
        k = still ? 1 : io(clamp((t - m.at) / 0.5)),
        n = m.n;
      g.fillStyle = C.panel2;
      rr(x0, y0, S, S, 8);
      g.fill();
      const cutLines = (n, a) => {
        const [c, r] = grid(n);
        at(a, () => {
          g.strokeStyle = C.ink;
          g.lineWidth = c > 32 ? 1 : 2;
          g.beginPath();
          for (let i = 1; i < c; i++) {
            g.moveTo(x0 + (S * i) / c, y0);
            g.lineTo(x0 + (S * i) / c, y0 + S);
          }
          for (let i = 1; i < r; i++) {
            g.moveTo(x0, y0 + (S * i) / r);
            g.lineTo(x0 + S, y0 + (S * i) / r);
          }
          g.stroke();
        });
      };
      if (k < 1) cutLines(m.was, 1 - k);
      cutLines(n, k);
      const [a, b] = grid(m.was),
        [c, d] = grid(n),
        w = Math.max(6, lerp(S / a, S / c, k)),
        h = Math.max(6, lerp(S / b, S / d, k));
      g.fillStyle = C.white;
      rr(x0, y0, w, h, Math.min(6, w / 3));
      g.fill();
      const px = nar ? 14 : x0 + S + clamp(W * 0.07, 34, 90),
        py = nar ? y0 + S + 34 : 14,
        pw = W - px - (nar ? 14 : clamp(W * 0.04, 14, 50)),
        ph = H - py - 14;
      line(
        nar
          ? [
              [x0 + w / 2, y0 + h],
              [W / 2, py],
            ]
          : [
              [x0 + w, y0 + h / 2],
              [px, H / 2],
            ],
        C.white,
        2,
        [5, 6],
      );
      net(px, py, pw, ph, '', { edge: C.white });
      const N = 2 ** (32 - n),
        fs = clamp(pw / 26, 13, 17),
        gap = clamp(pw * 0.012, 3, 7),
        q = Math.min((pw - 24 - 7 * gap) / 8, nar ? 38 : (ph - 104) / 2 - 6, 62),
        gx = px + (pw - 8 * q - 7 * gap) / 2,
        gy = py + fs * 2 + (nar ? 4 : clamp((ph - 2 * q - 104) / 2, 8, 40));
      text('One subnet', px + 14, py + fs + 10, { al: 'left', size: fs, w: 700 });
      text(`10.0.0.0/${n}`, px + pw - 14, py + fs + 10, { al: 'right', size: fs, f: 'Red Hat Mono' });
      const cell = (i, v) => {
        const x = gx + (i % 8) * (q + gap),
          y = gy + (i > 7 ? q + (nar ? 18 : 26) : 0),
          kept = v < 4 || v === N - 1;
        g.fillStyle = kept ? C.no : C.white;
        rr(x, y, q, q, 6);
        g.fill();
        text(`.${v % 256}`, x + q / 2, y + q / 2 + 5, {
          size: clamp(q * 0.36, 13, 17),
          f: 'Red Hat Mono',
          c: kept ? C.white : C.ink,
          w: 700,
        });
      };
      for (let i = 0; i < 8; i++) {
        cell(i, i);
        cell(i + 8, N - 8 + i);
      }
      if (N > 16) for (const s of [-9, 0, 9]) dot(px + pw / 2 + s, gy + q + (nar ? 9 : 13), 2.4, C.soft);
      const ly = py + ph - 13;
      dot(px + 20, ly - 5, 6, C.no);
      text('kept by AWS', px + 32, ly, { al: 'left', size: fs * 0.95, c: C.soft });
      dot(px + pw / 2 + 10, ly - 5, 6, C.white);
      text('yours', px + pw / 2 + 22, ly, { al: 'left', size: fs * 0.95, c: C.soft });
    },
  );
  const show = () => {
    const n = +$('cN').value,
      subs = 2 ** (n - 16),
      all = 2 ** (32 - n);
    if (n !== m.n) {
      m.was = m.n;
      m.n = n;
      m.at = st.t;
    }
    put('cNo', '/' + n);
    put('cSub', num(subs));
    put('cAll', num(all));
    put('cUse', num(all - 5));
    put(
      'cLog',
      n === 28
        ? 'The smallest subnet AWS allows: 16 addresses, and only 11 of them are yours.'
        : n === 17
          ? 'Two huge halves of the same VPC. One for each of two zones, and nothing left for later.'
          : n === 24
            ? 'A common choice: 256 addresses in each subnet, and room for 256 subnets.'
            : subs > 200
              ? `The square holds ${num(subs)} of these. AWS gives a VPC 200 subnets until you ask for more.`
              : `Each step to the right cuts every subnet in half: ${num(subs)} subnets of ${num(all)} addresses.`,
    );
  };
  $('cN').addEventListener('input', show);
  show();
}

/* ---------- chapter: routes ---------- */
let route;
{
  const m = { to: 'igw', pub: 1, nat: 0 };
  stage(
    'door',
    (w) => (w < 620 ? 486 : clamp(w * 0.29, 280, 340)),
    (W, H, t, dt) => {
      const nar = W < 620,
        k = nar ? 0.86 : clamp(W / 1100, 0.74, 1.05),
        fs = clamp(16 * k, 13.5, 17),
        ip = on('rIp'),
        pub = m.to === 'igw',
        inn = pub && ip,
        out = m.to === 'nat' || inn,
        ease = still ? 1 : Math.min(1, dt * 7);
      m.pub += ((pub ? 1 : 0) - m.pub) * ease;
      m.nat += ((m.to === 'nat' ? 1 : 0) - m.nat) * ease;
      const A = nar ? { c: 52, g: 144, n: 236, s: 384 } : { c: W * 0.1, g: W * 0.215, n: W * 0.4, s: W * 0.76 },
        mid = nar ? W / 2 : H * 0.5,
        P = (a, b) => (nar ? [mid + b, a] : [a, mid + b]),
        gr = (nar ? 0.42 : 0.5) * k * 66,
        sr = nar ? 42 * k * 0.62 : 118 * k * 0.62,
        rim = nar ? 40 : 64 * k + 20;
      if (nar) net(10, A.g, W - 20, H - A.g - 10, '', { edge: C.white });
      else net(A.g, 12, W - A.g - 10, H - 24, '', { edge: C.white });
      text('Your VPC', nar ? 22 : A.g + 22, nar ? A.g + fs + 9 : 12 + fs + 9, { al: 'left', size: fs, w: 700 });
      const sub = nar ? [24, A.s - 88, W - 48, H - A.s + 66] : [W * 0.545, 30, W * 0.43, H - 60];
      net(...sub, '', { c: C.priv });
      at(m.pub, () => net(...sub, '', { c: C.pub }));
      text(pub ? 'Public subnet' : 'Private subnet', sub[0] + 12, sub[1] + fs + 9, {
        al: 'left',
        size: fs,
        c: pub ? C.pubT : C.privT,
        w: 700,
      });
      if (m.nat > 0.02)
        at(m.nat, () => {
          const b = nar ? [mid - 112, A.n - 44, 240, 92] : [A.n - 76 * k, H * 0.5 - 82 * k, 152 * k, 168 * k];
          net(...b, '', { c: C.pub });
          if (nar) text('Public subnet', b[0] + 10, b[1] + 17, { al: 'left', size: 13, c: C.pubT });
          else text('Public subnet', A.n, b[1] + fs + 7, { size: fs * 0.95, c: C.pubT });
        });
      const edge = nar ? sub[1] : sub[0],
        o = 9;
      line([P(A.c, 0), P(A.g, 0)], C.line, 2);
      if (pub) line([P(A.g, 0), P(A.s, 0)], C.line, 2);
      if (m.nat > 0.02) at(m.nat, () => line([P(A.g, 0), P(A.s, 0)], C.line, 2));
      const cl = A.c + rim;
      if (inn) flow([P(cl, -o), P(A.s - sr, -o)], t + 9, { wire: 0 });
      else bounce(P(cl, -o), P(A.g - gr - 3, -o), t, C.white);
      if (out) flow([P(A.s - sr, o), P(cl, o)], t + 9, { wire: 0, c: C.lilac });
      else if (pub) bounce(P(A.s - sr, o), P(A.g + gr + 5, o), t + 0.5, C.lilac);
      else bounce(P(A.s - sr, o), P(edge + 5, o), t + 0.5, C.lilac);
      cloud(...P(A.c, 0), (nar ? 0.42 : 0.62) * k, C.lilac);
      text('Internet', ...(nar ? [mid, A.c + 8] : [A.c, mid + 12 * k]), { size: fs, c: C.ink, w: 700 });
      gate(...P(A.g, 0), gr / 66);
      if (nar) pill('internet gateway', mid + gr + 66, A.g, { size: 13 });
      else pill('internet gateway', A.g, mid + gr + 20, { size: fs * 0.9 });
      if (m.nat > 0.02) {
        nat(...P(A.n, 0), gr / 66, m.nat);
        if (nar) at(m.nat, () => text('NAT gateway', mid + gr + 10, A.n + 5, { al: 'left', size: 13 }));
        else at(m.nat, () => text('NAT gateway', A.n, mid + gr + fs + 5, { size: fs * 0.95 }));
      }
      server(...P(A.s, 0), (nar ? 0.62 : 1.02) * k * 0.62 * (nar ? 1.15 : 1));
      const [sx, sy] = P(A.s, 0),
        ty = sy + (nar ? 26 : 34 * k) + fs + 4;
      text('10.0.1.10', sx, ty, { size: fs, f: 'Red Hat Mono' });
      text(ip ? 'public address 203.0.113.80' : 'no public address', sx, ty + fs + 5, {
        size: fs * 0.95,
        c: pub ? C.pubT : C.privT,
      });
    },
  );
  const say = () => {
    const ip = on('rIp'),
      to = m.to,
      pub = to === 'igw';
    put('rIs', pub ? 'public' : 'private');
    put('rIn', pub && ip ? 'yes' : 'no');
    put('rOut', to === 'nat' || (pub && ip) ? 'yes' : 'no');
    $('rIs').style.color = pub ? '#7fe0b4' : '#a9c8ff';
    put('rDst', to === 'none' ? 'no other line' : '0.0.0.0/0');
    put('rTo', pub ? 'internet gateway' : to === 'nat' ? 'NAT gateway' : '–');
    put(
      'rLog',
      pub
        ? ip
          ? 'The route leads to the internet gateway, so the subnet is public. The internet can call the server, if the guards agree.'
          : 'The subnet is public, but this server has no public address, so the gateway can’t serve it in either direction.'
        : to === 'nat'
          ? ip
            ? 'The server can call out through the NAT gateway. Its own public address is useless here, because its answers would leave by the wrong door.'
            : 'The server can call out, and answers come back. Nobody on the internet can start a call. This is the classic setup for a private subnet.'
          : 'Only the local line is left. The server talks to the rest of the VPC and to nobody else. AWS calls this an isolated subnet.',
    );
  };
  route = {
    get: () => m.to,
    set: picker(
      'rPick',
      [
        ['igw', 'Internet gateway'],
        ['nat', 'NAT gateway'],
        ['none', 'Nowhere'],
      ],
      m.to,
      (v) => {
        m.to = v;
        say();
      },
    ),
  };
  flip(['rIp'], say);
  say();
}

/* ---------- chapter: security ---------- */
{
  const state = () => {
    const bad = on('s90'),
      web = on('s100'),
      ans = on('sAns'),
      sg = on('sIn');
    return {
      evilWall: web && !bad,
      evilRing: web && !bad && sg,
      custWall: web,
      custRing: web && sg,
      answer: web && sg,
      home: web && sg && ans,
    };
  };
  stage(
    'guard',
    (w) => (w < 560 ? 262 : clamp(w * 0.27, 270, 320)),
    (W, H, t) => {
      const s = state(),
        nar = W < 560,
        k = nar ? 0.62 : clamp(W / 1100, 0.72, 1),
        fs = clamp(16 * k, 13, 17),
        ax = nar ? 24 : W * 0.07,
        wx = W * (nar ? 0.42 : 0.44),
        rx = W * (nar ? 0.71 : 0.72),
        ex = W - (nar ? 12 : W * 0.05),
        sx = (rx + ex) / 2,
        top = nar ? 20 : 22,
        Y = [H * 0.35, H * 0.59, H * 0.83],
        x0 = ax + (nar ? 18 : 34 * k),
        ss = nar ? (ex - rx - 26) / 210 : 0.7 * k,
        end = sx - 105 * ss - 6;
      net(wx, top, W - wx - 6, H - top - 8, '', { c: C.pub, r: 10 });
      if (!nar) text('Public subnet', wx + 22, H - 22, { al: 'left', size: fs, c: C.pubT });
      g.fillStyle = 'rgba(21,9,48,.4)';
      rr(rx, Y[0] - 34 * k - 6, ex - rx, Y[2] - Y[0] + 68 * k, 16);
      g.fill();
      outline(rx, Y[0] - 34 * k - 6, ex - rx, Y[2] - Y[0] + 68 * k, 16, C.white, nar ? 3 : 4);
      line(
        [
          [wx, top],
          [wx, H - 10],
        ],
        C.white,
        nar ? 6 : 9,
      );
      person(ax, Y[0] + 6 * k, 0.8 * k, C.hot);
      person(ax, (Y[1] + Y[2]) / 2 + 6 * k, 0.95 * k);
      const names = nar
        ? ['attacker', 'customer', 'the answer']
        : ['198.51.100.9 asks for port 443', '203.0.113.25 asks for port 443', 'the answer goes back'];
      names.forEach((n, i) => text(n, x0 + 4, Y[i] - 10, { al: 'left', size: fs * 0.95, c: i ? C.soft : C.hotT }));
      const lane = (y, wall, ring, c) => {
        line(
          [
            [x0, y],
            [end, y],
          ],
          C.line,
          2,
        );
        if (ring)
          flow(
            [
              [x0, y],
              [end, y],
            ],
            t + 9,
            { wire: 0, c },
          );
        else bounce([x0, y], [wall ? rx - 8 : wx - 9, y], t + y, c);
      };
      lane(Y[0], s.evilWall, s.evilRing, C.hot);
      lane(Y[1], s.custWall, s.custRing, C.white);
      line(
        [
          [x0, Y[2]],
          [end, Y[2]],
        ],
        C.line,
        2,
      );
      if (s.home)
        flow(
          [
            [end, Y[2]],
            [x0, Y[2]],
          ],
          t + 9,
          { wire: 0, c: C.lilac },
        );
      else if (s.answer) bounce([end, Y[2]], [wx + 10, Y[2]], t, C.lilac);
      else text(nar ? 'no answer' : 'nothing to answer', (wx + rx) / 2, Y[2] - 10, { size: fs * 0.95, c: C.pubT });
      server(sx, Y[1], ss, { load: s.custRing ? 0.45 : 0.08 });
      const z = nar ? 0.4 : 0.62 * k;
      mark(wx, Y[0], z, s.evilWall);
      if (s.evilWall) mark(rx, Y[0], z, s.evilRing);
      mark(wx, Y[1], z, s.custWall);
      if (s.custWall) mark(rx, Y[1], z, s.custRing);
      if (s.answer) {
        mark(rx, Y[2], z, 1);
        mark(wx, Y[2], z, s.home);
      }
      pill('network ACL', wx, top - 3 + (nar ? 2 : 0), { size: nar ? 13 : fs });
      pill('security group', nar ? Math.min(sx, W - 62) : sx, Y[0] - 34 * k - 6, { size: nar ? 13 : fs });
    },
  );
  const say = () => {
    const s = state();
    put(
      'sLog',
      !on('s100')
        ? 'No rule allows port 443 any more, so the last line of the network ACL (*) refuses everybody. The security group is never asked.'
        : !on('sIn')
          ? 'The network ACL lets the customer pass, but the security group has no rule for port 443. What no rule allows is refused.'
          : !on('sAns')
            ? 'The request arrives, but its answer is stopped at the edge. The network ACL has forgotten the request, and the customer waits for a page that never loads.'
            : !on('s90')
              ? 'Without rule 90 the attacker comes in like any visitor. The security group can’t help, because it has no way to refuse one address.'
              : !on('sOut')
                ? 'Nothing changes for the customer. The security group remembers the request, so the answer leaves without any outbound rule.'
                : 'Rule 90 refuses the attacker. The customer passes both guards, and rule 100 lets the answer out.',
    );
  };
  flip(['s90', 's100', 'sAns', 'sIn', 'sOut'], say);
  say();
  $('cmp').innerHTML = [
    ['Guards', 'A whole subnet', 'One server, at its network interface'],
    ['Rules', 'Allow and deny', 'Allow only'],
    [
      'Answers',
      'Need a rule of their own: stateless (<i lang="fr">sans état</i>)',
      'Pass by themselves: stateful (<i lang="fr">avec état</i>)',
    ],
    ['Order', 'By number, lowest first. The first rule that fits decides', 'None. All rules count together'],
    ['Can name', 'Ranges of addresses', 'Ranges of addresses, or another security group'],
    [
      'When it is new',
      'The default one allows everything. One you create refuses everything',
      'Nothing comes in, everything goes out',
    ],
  ]
    .map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`)
    .join('');
}

/* ---------- chapter: flow logs, three complaints and one book ---------- */
let book;
{
  const T0 = Date.UTC(2026, 11, 24, 10) / 1000,
    R = [
      // who, its port, whom, port, packets, bytes, minute, accepted
      ['203.0.113.25', 49152, '10.0.1.10', 443, 12, 4210, 0, 1],
      ['10.0.1.10', 443, '203.0.113.25', 49152, 9, 38200, 0, 0],
      ['10.0.1.10', 52044, '10.0.2.30', 3306, 3, 180, 2, 0],
      ['198.51.100.9', 40112, '10.0.1.10', 22, 3, 180, 3, 0],
      ['198.51.100.9', 40113, '10.0.1.10', 3389, 3, 180, 3, 0],
      ['10.0.2.30', 50211, '192.0.2.80', 443, 40, 5200, 5, 1],
      ['192.0.2.80', 443, '10.0.2.30', 50211, 96, 130400, 5, 1],
    ];
  const port = { 443: 'HTTPS', 3306: 'MySQL database', 22: 'remote login, SSH', 3389: 'remote login, RDP' },
    name = {
      '203.0.113.25': 'a customer',
      '10.0.1.10': 'the web server',
      '10.0.2.30': 'the database',
      '198.51.100.9': 'an unknown address',
      '192.0.2.80': 'an update server',
    };
  const Q = {
    answer: [
      'Customers: “the page never loads”',
      [1],
      'Customers wait, and nothing appears. Which line explains it?',
      'That’s it. The request got in, but its answer was refused on the way out. A security group would have remembered, so the network ACL lacks a rule for answers.',
    ],
    db: [
      'The app: “no database”',
      [2],
      'The web server says that it can’t open the database. Which line explains it?',
      'That’s it. The call to port 3306 is refused. The log doesn’t name the guard, so check the database’s security group first.',
    ],
    spy: [
      'The boss: “are we under attack?”',
      [3, 4],
      'Somebody may be trying the doors. Which line shows it?',
      'That’s it. One unknown address tries the two remote-login ports, 22 and 3389. Both are refused, so your guards work.',
    ],
  };
  const m = { q: 'answer', f: 'all', row: 0, hit: null },
    hms = (s) => new Date(s * 1000).toISOString().slice(11, 19),
    sign = (ok) =>
      `<span class="verdict${ok ? '' : ' no'}"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="${ok ? 'M2 9l4 4 8-9' : 'M3 3l10 10M13 3L3 13'}"/></svg>${ok ? 'ACCEPT' : 'REJECT'}</span>`;
  const show = () => {
    const list = R.map((r, i) => [r, i]).filter(([r]) => m.f === 'all' || (m.f === 'ok') === !!r[7]);
    $('lRows').innerHTML =
      '<div class="row head"><span>From, port</span><span>To, port</span><span>Result</span></div>' +
      list
        .map(
          ([r, i]) =>
            `<button class="row" id="log${i}" data-i="${i}" aria-pressed="${i === m.row}"><span class="mono">${r[0]} :${r[1]}</span><span class="mono">${r[2]} :${r[3]}</span>${sign(r[7])}</button>`,
        )
        .join('');
    const r = R[m.row],
      a = T0 + r[6] * 60,
      svc = (n) => (port[n] ? ` (${port[n]})` : '');
    put(
      'lSay',
      m.hit === null
        ? Q[m.q][2]
        : m.hit
          ? Q[m.q][3]
          : r[7]
            ? 'This flow was accepted, so it can’t be the problem. Look for a refusal.'
            : 'Refused, but this is not the complaint. Read the two addresses and the port again.',
    );
    $('lFields').innerHTML = [
      ['From', `${r[0]}, ${name[r[0]]}, port ${r[1]}${svc(r[1])}`],
      ['To', `${r[2]}, ${name[r[2]]}, port ${r[3]}${svc(r[3])}`],
      ['Protocol', '6, the number for TCP'],
      ['Size', `${r[4]} packets, ${num(r[5])} bytes`],
      ['Time', `${hms(a)} to ${hms(a + 60)}`],
      ['Result', r[7] ? 'ACCEPT, both guards let it pass' : 'REJECT, a guard refused it'],
    ]
      .map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`)
      .join('');
    put(
      'lRaw',
      `2 123456789012 ${r.includes('10.0.2.30') ? 'eni-0e4f5a6b' : 'eni-0a1b2c3d'} ${r[0]} ${r[2]} ${r[1]} ${r[3]} 6 ${r[4]} ${r[5]} ${a} ${a + 60} ${r[7] ? 'ACCEPT' : 'REJECT'} OK`,
    );
  };
  $('lRows').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    m.row = +b.dataset.i;
    m.hit = Q[m.q][1].includes(m.row);
    show();
    $('log' + m.row).focus({ preventScroll: true });
  });
  const setCase = picker(
    'lCase',
    Object.entries(Q).map(([k, v]) => [k, v[0]]),
    m.q,
    (v) => {
      m.q = v;
      m.hit = null;
      show();
    },
  );
  picker(
    'lFilter',
    [
      ['all', 'All'],
      ['ok', 'Accepted'],
      ['no', 'Rejected'],
    ],
    m.f,
    (v) => {
      m.f = v;
      show();
    },
  );
  book = { get: () => m.q, set: setCase };
  show();
}

/* ---------- chapter: peering, hub, endpoint ---------- */
{
  const m = { at: 0 };
  const st = stage(
    'peer',
    (w) => clamp(w * 0.54, 214, 290),
    (W, H, t) => {
      const bw = clamp(W * 0.26, 86, 150),
        bh = bw * 0.6,
        N = [
          [W * 0.18, H - bh / 2 - 14],
          [W * 0.5, bh / 2 + 12],
          [W * 0.82, H - bh / 2 - 14],
        ],
        a = on('p12'),
        b = on('p23'),
        c = on('p13'),
        B = (i) => [N[i][0], N[i][1] + bh * 0.16],
        ln = (i, j, o) => line([B(i), B(j)], o ? C.white : C.line, o ? 4 : 2, o ? 0 : [4, 8]);
      ln(0, 1, a);
      ln(1, 2, b);
      ln(0, 2, c);
      const from = [B(0)[0] + bw * 0.2, B(0)[1]],
        path = c
          ? [from, B(2)]
          : a
            ? [from, B(1)]
            : [from, [lerp(N[0][0], N[1][0], 0.42), lerp(N[0][1], N[1][1], 0.42)]],
        ok = c,
        v = W * 0.36,
        L = len(path),
        T = still ? 1e6 : t - m.at,
        d = T * v;
      N.forEach(([x, y], i) => {
        net(x - bw / 2, y - bh / 2, bw, bh, 'VPC ' + (i + 1), {
          edge: C.white,
          t: C.white,
          size: clamp(bw * 0.12, 13, 17),
          r: 12,
        });
        server(x, y + bh * 0.16, bw * 0.0032);
      });
      const done = d >= L,
        q = done ? path.at(-1) : walk(path, d),
        lost = done && !c && !a,
        e = N[c ? 2 : 1];
      if (done) {
        if (lost) mark(q[0], q[1], 0.7, 0, (T - L / v) / 0.2);
        else mark(e[0] + bw * 0.36, e[1] - bh * 0.44, 0.62, ok, (T - L / v) / 0.2);
      }
      mail(q[0] - (lost ? 26 : 0), q[1] + (lost ? 16 : 0), 0.46);
      if (T - L / v > 1.8 && !still) m.at = t;
    },
  );
  const say = () => {
    const a = on('p12'),
      b = on('p23'),
      c = on('p13');
    m.at = st.t;
    put(
      'pLog',
      c
        ? 'VPC 1 and VPC 3 have a peering of their own, so the packet goes straight there.'
        : a && b
          ? 'The packet reaches VPC 2 and stops. VPC 2 never passes traffic on, even though it is joined to VPC 3. Peering is not transitive.'
          : a
            ? 'The packet reaches VPC 2, which has no peering with VPC 3 at all.'
            : 'VPC 1 has no way out. Join it to VPC 3 directly.',
    );
  };
  flip(['p12', 'p23', 'p13'], say);
  say();
  stage(
    'mesh',
    (w) => clamp(w * 0.54, 214, 290),
    (W, H, t) => {
      const n = +$('mN').value,
        R = Math.min(W * 0.19, H * 0.31),
        cy = R + 18,
        r = n > 24 ? 4 : n > 12 ? 5.5 : 8,
        fs = clamp(W / 32, 14, 18);
      [W * 0.26, W * 0.74].forEach((cx, hubSide) => {
        const p = Array.from({ length: n }, (_, i) => [
          cx + Math.sin((i / n) * TAU) * R,
          cy - Math.cos((i / n) * TAU) * R,
        ]);
        g.save();
        g.strokeStyle = hubSide ? C.lilac : C.hotT;
        g.lineWidth = n > 15 ? 1 : 2;
        g.globalAlpha = hubSide ? 1 : n > 24 ? 0.34 : n > 12 ? 0.55 : 0.9;
        g.beginPath();
        if (hubSide)
          for (const q of p) {
            g.moveTo(cx, cy);
            g.lineTo(...q);
          }
        else
          for (let i = 0; i < n; i++)
            for (let j = i + 1; j < n; j++) {
              g.moveTo(...p[i]);
              g.lineTo(...p[j]);
            }
        g.stroke();
        g.restore();
        for (const q of p) dot(q[0], q[1], r, C.white);
        if (hubSide) hub(cx, cy, clamp(R / 300, 0.2, 0.36));
        const k = hubSide ? n : (n * (n - 1)) / 2;
        text(num(k), cx, cy + R + fs * 2.3, {
          size: fs * 1.7,
          f: 'Red Hat Display',
          w: 800,
          c: hubSide ? C.white : C.hotT,
        });
        text(
          hubSide ? (k === 1 ? 'attachment' : 'attachments') : k === 1 ? 'peering' : 'peerings',
          cx,
          cy + R + fs * 3.7,
          { size: fs, c: C.soft },
        );
      });
    },
  );
  const many = () => {
    const n = +$('mN').value;
    put('mNo', n);
    put(
      'mLog',
      n === 2
        ? 'Two networks: one peering is enough, and creating it is free.'
        : n < 5
          ? `${n} networks still fit with peering. Each new one must be joined to all the others.`
          : `Each new VPC needs a peering with all ${n - 1} others, or one single attachment to the hub.`,
    );
  };
  $('mN').addEventListener('input', many);
  many();
  const e = { k: 0 };
  stage(
    'endp',
    (w) => (w < 620 ? 430 : clamp(w * 0.27, 270, 320)),
    (W, H, t, dt) => {
      const nar = W < 620,
        k = nar ? 0.72 : clamp(W / 1100, 0.74, 1),
        fs = clamp(16 * k, 13, 17),
        free = on('eOn'),
        gb = +$('eGb').value;
      e.k += ((free ? 1 : 0) - e.k) * (still ? 1 : Math.min(1, dt * 6));
      const V = nar ? [8, 8, W - 16, 286] : [12, 12, W * 0.66 - 12, H - 24],
        yT = H * 0.36,
        yB = H * 0.76,
        pr = nar ? [20, 42, W * 0.44 - 20, 238] : [28, 46, W * 0.29, H - 74],
        pu = nar ? [W * 0.5, 42, W * 0.5 - 20, 150] : [W * 0.37, 46, W * 0.25, H * 0.47],
        sv = nar ? [pr[0] + pr[2] / 2, 150] : [pr[0] + pr[2] / 2, H * 0.56],
        nt = nar ? [pu[0] + pu[2] / 2, 150] : [pu[0] + pu[2] / 2, yT],
        gw = nar ? [nt[0], 294] : [W * 0.66, yT],
        ep = nar ? [sv[0], 294] : [W * 0.66, yB],
        b3 = nar ? [W / 2, 370] : [W * 0.87, H * 0.5],
        gr = 32 * k * (nar ? 0.95 : 1);
      net(...V, 'Your VPC', { edge: C.white, t: C.white, size: fs });
      net(...pr, 'Private subnet', { c: C.priv, t: C.privT, size: fs });
      net(...pu, 'Public subnet', { c: C.pub, t: C.pubT, size: fs });
      const old = nar
          ? [sv, nt, gw, [gw[0], b3[1]], [b3[0] + 40, b3[1]]]
          : [sv, [sv[0], yT], gw, [b3[0], yT], [b3[0], b3[1] - 50 * k]],
        neu = nar
          ? [sv, ep, [ep[0], b3[1]], [b3[0] - 40, b3[1]]]
          : [
              sv,
              [sv[0] + 38 * k + pr[2] / 4, sv[1]],
              [sv[0] + 38 * k + pr[2] / 4, yB],
              ep,
              [b3[0], yB],
              [b3[0], b3[1] + 62 * k],
            ];
      const run = (p, a, c) => {
        line(p, C.line, 2);
        at(a, () => {
          line(p, c, 3);
          if (gb) flow(p, t + 9, { wire: 0, c: C.white, gap: lerp(90, 22, gb / 5000), v: 130 });
        });
      };
      run(old, 1 - e.k, C.hotT);
      if (e.k > 0.02) at(e.k, () => run(neu, 1, C.lilac));
      server(...sv, (nar ? 0.5 : 0.72) * k);
      text(nar ? 'photos' : 'the shop’s photos', sv[0], nar ? sv[1] - 24 : sv[1] + 30 * k + fs + 5, { size: fs });
      nat(...nt, gr / 66);
      text('NAT gateway', nt[0], nar ? nt[1] - gr - 8 : nt[1] + gr + fs + 3, { size: fs * 0.95 });
      gate(...gw, gr / 66);
      if (e.k > 0.02) {
        gate(...ep, (gr / 66) * pop(clamp(e.k)), e.k);
        pill(nar ? 'endpoint' : 'gateway endpoint', ep[0], nar ? ep[1] - gr - 12 : ep[1] + gr + 16, {
          size: fs * 0.9,
          a: e.k,
        });
      }
      pill('internet gateway', gw[0], nar ? gw[1] - gr - 12 : gw[1] - gr - 14, { size: fs * 0.9 });
      bucket(...b3, (nar ? 0.6 : 0.8) * k * (nar ? 1.1 : 1));
    },
  );
  const cost = () => {
    const gb = +$('eGb').value,
      usd = (gb * 0.045).toFixed(2);
    put('eGbo', num(gb));
    put(
      'eLog',
      on('eOn')
        ? `Straight to S3 through one more line in the route table. The endpoint is free, so these ${num(gb)} GB cost $0 instead of $${usd}.`
        : `Out through the NAT gateway, which charges $0.045 for each GB: $${usd} a month for these photos, plus its hourly price.`,
    );
  };
  $('eGb').addEventListener('input', cost);
  flip(['eOn'], cost);
  cost();
}

/* ---------- chapter: hybrid, two lines between the office and the VPC ---------- */
{
  const m = { jam: false, was: false, since: -99, t: 0 },
    V = (t) => {
      const j = t < m.since ? m.was : m.jam,
        b = 38 + 6 * Math.sin(t * 1.3) + 4 * Math.sin(t * 3.1 + 1);
      return j ? 145 + 45 * Math.sin(t * 0.9) + 30 * Math.sin(t * 2.3 + 2) + 14 * Math.sin(t * 5.7) : b;
    },
    D = (t) => 12 + 0.7 * Math.sin(t * 1.1);
  const scene = (dx) => (W, H, t, dt) => {
    if (!dx) m.t += dt;
    const T = m.t,
      k = clamp(W / 560, 0.66, 1.15),
      fs = clamp(16 * k, 13, 17),
      y = H * 0.36,
      ox = W * 0.13,
      vx = W * 0.73,
      vw = W * 0.27 - 10,
      x1 = ox + 44 * k,
      x2 = vx,
      jam = !dx && m.jam,
      spy = on('ySpy'),
      safe = !dx || on('yEnc'),
      mid = (x1 + x2) / 2;
    net(vx, 14, vw, H * 0.58, 'Your VPC', { edge: C.white, t: C.white, size: fs });
    server(vx + vw / 2, y, vw * 0.0036);
    if (!dx) {
      cloud(mid, y - 4 * k, 0.98 * k, jam ? '#8c4a5e' : C.mist);
      text('Internet', mid - 10 * k, y - 38 * k, { size: fs, c: C.soft, w: 700 });
    } else text('private cable', mid, y - 18 * k, { size: fs, c: C.soft });
    const p = [
      [x1, y + 16 * k],
      [x2, y + 16 * k],
    ];
    if (safe) {
      line(p, C.lilac, 22 * k);
      line(p, C.panel2, 15 * k);
    } else {
      line(p, C.white, 7 * k);
      line(p, C.key, 3 * k);
    }
    flow(
      [
        [x1 + 6, y + 16 * k],
        [x2 - 6, y + 16 * k],
      ],
      T + 20,
      {
        wire: 0,
        v: dx ? 150 : jam ? 46 : 104,
        gap: dx ? 30 : 32,
        r: 3.6 * Math.max(0.8, k),
        wob: dx ? 0 : jam ? 17 : 5,
      },
    );
    office(ox, y + 4 * k, 0.42 * k);
    text('office', ox, y + 4 * k + 0.42 * k * 140 + fs + 4, { size: fs });
    if (spy) {
      const s = safe ? 'x7#Kq9 v2R!t' : 'invoice 1042';
      g.font = `700 ${fs}px "Red Hat Mono",monospace`;
      const w = g.measureText(s).width + 44,
        h = fs * 2.1,
        yy = y + 16 * k;
      g.fillStyle = safe ? C.white : '#ffd9cb';
      rr(mid - w / 2, yy - h / 2, w, h, 9);
      g.fill();
      lock(mid - w / 2 + 17, yy - 3, 0.3, { open: !safe, c: safe ? C.key : '#b8300a', k: '#fff' });
      text(s, mid + 13, yy + fs * 0.36, { size: fs, f: 'Red Hat Mono', c: C.ink, w: 700 });
    }
    // the last eight seconds of delay
    const ty = H * 0.72,
      bh = H - ty - 14,
      gx = Math.max(W * 0.31, 148) + 24,
      gw = W - gx - 14,
      now = (dx ? D : V)(still ? T : Math.floor(T * 2) / 2);
    text('Delay (simulated)', 14, ty + 13, { al: 'left', size: 13, c: C.soft });
    text(`${Math.round(now)} ms`, 14, ty + 13 + clamp(28 * k, 24, 32), {
      al: 'left',
      size: clamp(26 * k, 21, 30),
      f: 'Red Hat Display',
      w: 800,
      c: now > 90 ? C.hotT : C.white,
    });
    line(
      [
        [gx, H - 14],
        [gx + gw, H - 14],
      ],
      C.line,
      1.5,
    );
    const Y = (v) => H - 14 - (v / 250) * bh;
    for (const v of [100, 200]) {
      line(
        [
          [gx, Y(v)],
          [gx + gw, Y(v)],
        ],
        'rgba(122,102,207,.45)',
        1,
      );
      text(v, gx - 8, Y(v) + 4.5, { al: 'right', size: 13, c: C.soft });
    }
    g.save();
    g.strokeStyle = dx ? C.lilac : jam ? C.hotT : C.lilac;
    g.lineWidth = 2.5;
    g.lineJoin = 'round';
    g.beginPath();
    for (let i = 0; i <= 90; i++) {
      const v = (dx ? D : V)(T - 8 + (i / 90) * 8),
        X = gx + (gw * i) / 90;
      i ? g.lineTo(X, Y(v)) : g.moveTo(X, Y(v));
    }
    g.stroke();
    g.restore();
  };
  stage('tun', (w) => clamp(w * 0.52, 232, 300), scene(false));
  stage('dx', (w) => clamp(w * 0.52, 232, 300), scene(true));
  const say = () => {
    const j = on('yJam'),
      s = on('ySpy'),
      e = on('yEnc');
    if (j !== m.jam) {
      m.was = m.jam;
      m.jam = j;
      m.since = m.t;
    }
    put(
      'tunLog',
      s
        ? `Encrypted. Whoever listens on the internet sees only noise${j ? ', even in a traffic jam' : ''}.`
        : j
          ? 'Still safe, but the delay jumps around. The tunnel shares the internet with everybody else.'
          : 'Encrypted, and ready in minutes once your office router is set up. The delay depends on the internet.',
    );
    put(
      'dxLog',
      s
        ? e
          ? 'Now it is private and encrypted: a VPN runs inside the cable. MACsec is the other way to do it.'
          : 'Readable for anyone who can reach the line. Private, but not encrypted.'
        : j
          ? 'The jam changes nothing here. This line doesn’t touch the internet.'
          : e
            ? 'A VPN runs inside the private cable: steady and encrypted.'
            : 'A steady delay at any hour. The cable takes weeks to install, and you pay for the port even when it is quiet.',
    );
  };
  flip(['yJam', 'ySpy', 'yEnc'], say);
  say();
  $('hyb').innerHTML = [
    ['Path', 'The public internet', 'A private line, never the public internet'],
    ['Ready in', 'Minutes on the AWS side', 'Weeks. AWS advises starting 6 to 8 weeks ahead'],
    ['Encrypted', 'Always', 'Not by default'],
    ['Speed', 'Up to 1.25 Gbps per tunnel, and it varies', 'From 50 Mbps to 400 Gbps, and it is steady'],
    [
      'Price',
      '$0.05 an hour, about $36 a month',
      '$0.30 an hour for a 1 Gbps port, about $219 a month, plus the partner’s cable',
    ],
    ['Clue in the question', 'Quick, cheap, encrypted', 'Steady speed, large volumes, off the internet'],
  ]
    .map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`)
    .join('');
}

/* ---------- chapter: Client VPN, step by step ---------- */
{
  const m = { n: 0, at: 0 },
    txt = [
      'The laptop asks for 10.0.2.30. On the internet nobody knows that address, so the packet is lost.',
      'Step 1. The VPN client is installed: AWS’s own, or any OpenVPN client. It doesn’t know yet where to call.',
      'Step 2. The configuration file, sent by your administrator, names the Client VPN endpoint to call and how to check it.',
      'Step 3. You log in and an encrypted tunnel opens. An authorization rule lets you reach the VPC, so 10.0.2.30 answers.',
      'One more route and one more authorization rule, and the laptop goes on to the office through the company’s Site-to-Site VPN.',
    ],
    btn = ['Install the client', 'Load the configuration file', 'Connect', 'Go on to the office', 'Done'];
  const st = stage(
    'roam',
    (w) => (w < 680 ? 540 : clamp(w * 0.29, 290, 340)),
    (W, H, t) => {
      const nar = W < 680,
        age = still ? 9 : t - m.at,
        a = (n, d = 0, l = 0.7) => (m.n > n ? 1 : m.n === n ? io(clamp((age - d) / l)) : 0),
        k = nar ? 0.8 : clamp(W / 1100, 0.72, 1),
        fs = clamp(16 * k, 13, 17);
      const L = nar ? [W * 0.5, 64] : [W * 0.1, H * 0.46],
        K = nar ? [W * 0.5, 184] : [W * 0.3, H * 0.44],
        V = nar ? [14, 262, W - 28, 124] : [W * 0.47, 16, W * 0.3, H - 32],
        E = nar ? [W * 0.5, 262] : [W * 0.47, H * 0.46],
        S = nar ? [W * 0.5, 334] : [W * 0.655, H * 0.46],
        O = nar ? [W * 0.5, 474] : [W * 0.91, H * 0.44];
      cloud(...K, (nar ? 0.72 : 0.86) * k);
      text('Internet', K[0] + (nar ? 78 : -8.6 * k), K[1] - (nar ? 2 : 34 * k), {
        size: fs,
        c: C.soft,
        w: 700,
        al: nar ? 'left' : 'center',
      });
      net(...V, 'Your VPC', { edge: C.white, t: C.white, size: fs });
      const inner = nar
        ? [V[0] + 12, V[1] + 32, V[2] - 24, 82]
        : [V[0] + V[2] * 0.27, V[1] + 46, V[2] * 0.66, V[3] - 72];
      net(...inner, 'Private subnet', { c: C.priv, t: C.privT, size: fs });
      const f = a(4, 0.1),
        road = nar
          ? [
              [S[0], V[1] + V[3]],
              [O[0], O[1] - 60 * k],
            ]
          : [
              [V[0] + V[2], S[1]],
              [O[0] - 44 * k, S[1]],
            ];
      line(road, C.lilac, nar ? 13 : 15);
      line(road, C.panel2, nar ? 8 : 10);
      pill(
        nar ? 'Site-to-Site VPN' : 'VPN',
        nar ? W * 0.5 + 88 : (road[0][0] + road[1][0]) / 2,
        nar ? (road[0][1] + road[1][1]) / 2 : road[0][1] - 24,
        { size: 13, bg: C.lilac },
      );
      const c = a(3, 0.1, 0.9),
        A = nar ? [L[0], L[1] + 44 * k] : [L[0] + 74 * k, L[1]];
      if (c > 0) {
        const z = [lerp(A[0], E[0], c), lerp(A[1], E[1], c)];
        line([A, z], C.lilac, 26 * k);
        line([A, z], C.panel2, 17 * k);
      }
      if (m.n === 3 && age > 1) flow([A, E, S], age - 1, { wire: 0 });
      if (m.n === 4) {
        flow([A, E, S], t + 9, { wire: 0 });
        if (f > 0) {
          line([S, road[0]], C.line, 2);
          flow([S, ...road], age - 0.5, { wire: 0, c: C.lilac });
        }
      }
      if (c > 0) gate(...E, 0.5 * k * pop(c), c);
      else ghost(...E, 32 * k);
      if (c >= 1) lock(K[0], K[1] - 3, 0.42 * k, { a: a(3, 0.9, 0.3) });
      if (m.n < 3) {
        const T = still ? 2 : t % 3.4,
          q = clamp(T / 1.1),
          B = nar ? [K[0], K[1] - 12] : [K[0] - 26 * k, K[1] + 8 * k];
        mail(lerp(A[0], B[0], q), lerp(A[1], B[1], q), 0.46 * Math.max(0.9, k), { a: 1 - clamp((T - 2.6) / 0.4) });
        if (T > 1.1)
          mark(B[0] + (nar ? 34 : 34 * k), B[1], 0.66 * k, 0, Math.min((T - 1.1) / 0.2, 1 - clamp((T - 2.6) / 0.4)));
      }
      laptop(...L, (nar ? 0.42 : 0.56) * k);
      const ap = a(1, 0.1, 0.4);
      if (ap > 0)
        box(L[0], L[1] - (nar ? 10 : 14) * k, pop(ap) * (nar ? 0.4 : 0.5) * k, ap, () => {
          g.fillStyle = '#fff';
          rr(-44, -40, 88, 80, 16);
          g.fill();
          lock(0, -2, 0.8, { c: C.key, k: '#fff' });
        });
      const cf = a(2, 0, 1);
      if (m.n === 2 && cf < 1)
        box(L[0] + (nar ? 96 : 0), L[1] - (nar ? 0 : lerp(120, 14, cf) * k), lerp(0.62, 0.3, cf) * k, 1, () => {
          if (nar) g.translate(-240 * cf, 0);
          g.fillStyle = '#fff';
          rr(-44, -56, 88, 112, 10);
          g.fill();
          for (const y of [-26, -4, 18])
            line(
              [
                [-24, y],
                [24, y],
              ],
              C.key,
              8,
            );
        });
      text('laptop at home', nar ? L[0] + 66 : L[0], nar ? L[1] + 2 : L[1] + 48 * k + fs + 8, {
        size: fs,
        al: nar ? 'left' : 'center',
      });
      if (m.n >= 2)
        text('client ready', nar ? L[0] + 66 : L[0], nar ? L[1] + 20 : L[1] + 48 * k + fs * 2 + 13, {
          size: fs * 0.95,
          c: C.soft,
          al: nar ? 'left' : 'center',
        });
      database(S[0], S[1], (nar ? 0.3 : 0.52) * k);
      text('10.0.2.30', nar ? S[0] + 66 : S[0], nar ? S[1] + 5 : S[1] + 50 * k + fs + 8, {
        size: fs,
        f: 'Red Hat Mono',
        al: nar ? 'center' : 'center',
      });
      if (m.n >= 3)
        mark(S[0] + (nar ? 26 : 44 * k), S[1] - (nar ? 20 : 36 * k), 0.6 * Math.max(0.8, k), 1, a(3, 1.5, 0.3));
      pill(nar ? 'VPN endpoint' : 'Client VPN endpoint', nar ? W * 0.5 + 96 : E[0], nar ? E[1] : E[1] + 32 * k + 18, {
        size: 13,
        a: c > 0 ? c : 0.0,
      });
      office(...O, (nar ? 0.38 : 0.44) * k);
      text('office', nar ? O[0] + 48 : O[0], nar ? O[1] + 30 : O[1] + 0.44 * k * 140 + fs + 6, {
        size: fs,
        al: nar ? 'left' : 'center',
      });
      if (f > 0)
        mark(O[0] + (nar ? 30 : 38 * k), O[1] - (nar ? 40 : 56 * k), 0.6 * Math.max(0.8, k), 1, a(4, 1.4, 0.3));
    },
  );
  const show = () => {
    m.at = st.t;
    put('kLog', txt[m.n]);
    $('kNext').textContent = btn[m.n];
    $('kNext').disabled = m.n === 4;
    $('kReset').disabled = m.n === 0;
  };
  $('kNext').addEventListener('click', () => {
    m.n = Math.min(4, m.n + 1);
    show();
  });
  $('kReset').addEventListener('click', () => {
    m.n = 0;
    show();
    $('kNext').focus();
  });
  show();
}

/* ---------- clues ---------- */
{
  const A = [
    [
      'Private servers must download updates, and nobody may reach them',
      'NAT gateway',
      'It lets calls out and refuses calls in.',
    ],
    ['Block one IP address', 'Network ACL', 'The only guard with deny rules.'],
    [
      'Only the web servers may reach the database',
      'Security group',
      'It can name another security group as the source.',
    ],
    ['Was this connection accepted or rejected?', 'VPC Flow Logs', 'CloudTrail records who changed a setting.'],
    [
      'Two VPCs must talk with private addresses',
      'VPC peering',
      'One connection between two networks, never through a third.',
    ],
    ['Dozens of VPCs and offices', 'AWS Transit Gateway', 'One attachment each, instead of a peering for every pair.'],
    ['Reach S3 or DynamoDB without the internet, at no cost', 'Gateway endpoint', 'A free line in the route table.'],
    [
      'Reach another AWS service at a private address',
      'Interface endpoint',
      'AWS PrivateLink puts it inside your subnet.',
    ],
    ['Join an office this week, encrypted', 'Site-to-Site VPN', 'It uses the internet line you already have.'],
    ['Join a data center, with steady speed off the internet', 'AWS Direct Connect', 'A private line. It takes weeks.'],
    ['Employees at home with laptops', 'AWS Client VPN', 'One person and one device at a time.'],
  ];
  let open = new Set();
  const show = () => {
    const c = on('cover');
    $('clue').innerHTML = A.map(
      ([q, n, w], i) =>
        `<tr><td>${q}</td>${c && !open.has(i) ? `<td colspan="2"><button class="btn" data-i="${i}">Show the answer</button></td>` : `<td tabindex="-1" id="clue${i}"><b>${n}</b></td><td>${w}</td>`}</tr>`,
    ).join('');
  };
  $('clue').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    open.add(+b.dataset.i);
    show();
    $('clue' + b.dataset.i).focus({ preventScroll: true });
  });
  flip(['cover'], () => {
    open = new Set();
    show();
  });
  show();
}

/* ---------- details to get right ---------- */
{
  const facts = [
    [
      'Default VPC',
      '<b>It has one public subnet in every Availability Zone, and no private one.</b>',
      'Default VPCs',
      'https://docs.aws.amazon.com/vpc/latest/userguide/default-vpc.html',
    ],
    [
      'Internet gateway',
      'It is attached to the VPC. The subnet only has a route that leads to it.',
      'Default VPC components',
      'https://docs.aws.amazon.com/vpc/latest/userguide/default-vpc-components.html',
    ],
    [
      'Public or private',
      'Only subnets are public or private. A VPC is neither.',
      'Subnet types',
      'https://docs.aws.amazon.com/vpc/latest/userguide/configure-subnets.html#subnet-types',
    ],
    [
      'Network ACL rules',
      '<b>They look at the address, the protocol and the port,</b> such as TCP 443.',
      'Network ACL rules',
      'https://docs.aws.amazon.com/vpc/latest/userguide/nacl-rules.html',
    ],
    [
      'Flow logs',
      'They record who, where, when, how much, and accepted or rejected. Never the content, and some traffic is skipped, such as calls to the Amazon DNS server.',
      'Flow log limitations',
      'https://docs.aws.amazon.com/vpc/latest/userguide/flow-logs-limitations.html',
    ],
    [
      'Amazon Data Firehose',
      'Flow logs can go there. Until February 2024 its name was Kinesis Data Firehose.',
      'AWS announcement',
      'https://aws.amazon.com/about-aws/whats-new/2024/02/amazon-data-firehose-formerly-kinesis-data-firehose/',
    ],
    [
      'Peering',
      '<b>It doesn’t pass through.</b> With peerings 1–2 and 2–3 in place, VPC 1 still can’t reach VPC 3.',
      'How peering works',
      'https://docs.aws.amazon.com/vpc/latest/peering/vpc-peering-basics.html',
    ],
    [
      'Ordering Direct Connect',
      'AWS advises asking for it 6 to 8 weeks ahead. A VPN is ready much sooner.',
      'AWS for SAP blog',
      'https://aws.amazon.com/blogs/awsforsap/building-enterprise-ready-hybrid-network-connectivity-on-aws-for-sap-cloud-erp-private-formerly-known-as-rise-with-sap/',
    ],
    [
      'Direct Connect security',
      '<b>It is private, but not encrypted by default.</b> For encryption add a VPN over it, or MACsec.',
      'Encryption in transit',
      'https://docs.aws.amazon.com/directconnect/latest/UserGuide/encryption-in-transit.html',
    ],
    [
      'Site-to-Site VPN',
      'On the AWS side it ends at a virtual private gateway or at a transit gateway.',
      'How Site-to-Site VPN works',
      'https://docs.aws.amazon.com/vpn/latest/s2svpn/how_it_works.html',
    ],
    [
      'Direct Connect SLA',
      'The service level agreement covers availability only, not performance.',
      'Direct Connect SLA',
      'https://aws.amazon.com/directconnect/sla/',
    ],
    [
      'Client VPN access',
      'Authorization rules come first, and there are none at the start. Security groups check after them.',
      'What is Client VPN?',
      'https://docs.aws.amazon.com/vpn/latest/clientvpn-admin/what-is.html',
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
      'Servers in a private subnet must download security updates. Nobody on the internet may start a connection to them. What do you add?',
      [
        'A route to the internet gateway',
        'A NAT gateway',
        'A public IP address on each server',
        'A VPC peering connection',
      ],
      1,
      'A NAT gateway lets them start calls and refuses calls that start outside. A route to the internet gateway would turn the subnet public.',
      'routes',
      'Routes',
    ],
    [
      'What makes a subnet public?',
      [
        'Its name in the console',
        'A network ACL that allows all traffic',
        'A route to an internet gateway',
        'Being part of the default VPC',
      ],
      2,
      'Its route table sends 0.0.0.0/0 to an internet gateway. Open rules don’t help if no route leads outside.',
      'routes',
      'Routes',
    ],
    [
      'One IP address is attacking your web servers. What blocks exactly that address?',
      [
        'A deny rule in the network ACL',
        'A deny rule in the security group',
        'A filter in the flow logs',
        'Removing the NAT gateway',
      ],
      0,
      'Only a network ACL has deny rules. A security group can only allow, and flow logs only write down what happened.',
      'security',
      'Security',
    ],
    [
      'A security group allows port 443 in and has no outbound rule at all. A customer opens the site. What happens?',
      [
        'The request is refused',
        'The answer leaves, because the security group remembers the request',
        'The answer is refused on its way out',
        'The answer waits until an outbound rule exists',
      ],
      1,
      'A security group is stateful, so the answer to an allowed request always passes. The network ACL is the guard that needs a rule for answers.',
      'security',
      'Security',
    ],
    [
      'A website must stay open when one Availability Zone fails. Where do its servers go?',
      [
        'In two subnets of the same zone',
        'In one large subnet that covers two zones',
        'In two VPCs of the same zone',
        'In one subnet in each of two zones',
      ],
      3,
      'A subnet never leaves its zone, so you need one in each. A subnet that covers two zones can’t exist.',
      'vpc',
      'VPC',
    ],
    [
      'An application can’t reach its database. What shows whether the connection was rejected?',
      ['AWS CloudTrail', 'VPC Flow Logs', 'AWS Config', 'Amazon Route 53'],
      1,
      'Flow Logs write ACCEPT or REJECT for each connection. CloudTrail tells you who changed a setting, which may be your next question.',
      'logs',
      'Flow logs',
    ],
    [
      'VPC A is peered with VPC B, and B is peered with VPC C. A must reach C. What is the simplest solution?',
      [
        'Nothing, the traffic passes through B',
        'A NAT gateway in B',
        'A new peering between A and C',
        'A larger range of addresses in B',
      ],
      2,
      'Peering is not transitive, so A and C need a connection of their own. With many VPCs, a transit gateway would be the better choice.',
      'connect',
      'Peering',
    ],
    [
      'A company must join 40 VPCs and 3 offices, and more will follow. Which service keeps this simple?',
      [
        'VPC peering between all of them',
        'AWS Transit Gateway',
        'An internet gateway in each VPC',
        'A gateway endpoint in each VPC',
      ],
      1,
      'One hub and 43 attachments. Peering 40 VPCs two by two takes 780 connections, and a peering can’t join an office.',
      'connect',
      'Peering',
    ],
    [
      'Private servers send files to Amazon S3 all day, and the NAT gateway bill keeps growing. What is the cheapest fix?',
      ['A gateway endpoint for S3', 'A second NAT gateway', 'AWS Direct Connect', 'A transit gateway'],
      0,
      'A gateway endpoint for S3 is free, and it takes this traffic away from the NAT gateway, which charges for every GB.',
      'connect',
      'Peering',
    ],
    [
      'An office needs an encrypted connection to its VPC this week. What do you choose?',
      ['AWS Direct Connect', 'AWS Client VPN', 'AWS Site-to-Site VPN', 'VPC peering'],
      2,
      'It uses the internet line you already have, and it is always encrypted. Direct Connect takes weeks and isn’t encrypted by default. Client VPN joins people one by one.',
      'hybrid',
      'Hybrid',
    ],
    [
      'A bank moves large amounts of data every night. It wants the same speed every time, away from the public internet. What fits?',
      ['AWS Site-to-Site VPN', 'AWS Direct Connect', 'A NAT gateway', 'An internet gateway'],
      1,
      'A private line gives a steady speed. If the bank also wants encryption, it runs a VPN over that line or uses MACsec.',
      'hybrid',
      'Hybrid',
    ],
    [
      'Thirty employees at home need the private servers in the VPC. What do you set up?',
      [
        'Thirty Site-to-Site VPN connections',
        'A public IP address for each server',
        'A transit gateway',
        'AWS Client VPN',
      ],
      3,
      'Client VPN joins one person and one device at a time. Site-to-Site VPN joins a whole network, such as an office.',
      'client',
      'Client VPN',
    ],
  ];
  let s = { i: 0, a: [] };
  const KEY = 'vpc-explained-quiz',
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
        `${dots}<h3 tabindex="-1" id="qh">${right} of ${Q.length} correct</h3><p>${again.length ? `Read again: ${again.map(([id, nm]) => `<a href="#${id}">${nm}</a>`).join(', ')}.` : 'Nothing to read again. Try AWS’s own <a href="https://skillbuilder.aws/learn/E4W52ZKK6P/official-practice-question-set-aws-certified-cloud-practitioner-clfc02--english/RJSZKD3MG3">practice questions</a> next.'}</p><button class="btn" id="qAgain">Try again</button>`;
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
