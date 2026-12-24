// Draws any single frame of the film: frame(t) with t in seconds. No state is kept between frames.
const W = 1920,
  H = 1080,
  TAU = Math.PI * 2,
  D = 'Red Hat Display',
  T = 'Red Hat Text';
const C = {
  bg: '#0b1f4b',
  foot: '#081737',
  panel: '#163274',
  panel2: '#20448f',
  line: '#4a6cbb',
  soft: '#b9caf2',
  white: '#ffffff',
  body: '#f1f5ff',
  shade: '#c4d2f2',
  deep: '#0a1839',
  slot: '#2c478c',
  blue: '#4f8bf5',
  sky: '#a9c6ff',
  hot: '#ff3d83',
  off: '#8797c2',
};
let g, TL;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)),
  lerp = (a, b, k) => a + (b - a) * k;
const io = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2),
  back = (k) => 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2);
const rr = (x, y, w, h, r) => {
    g.beginPath();
    g.roundRect(x, y, w, h, r);
  },
  dot = (x, y, r, c) => {
    g.fillStyle = c;
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.fill();
  };
function txt(s, x, y, size, o = {}) {
  const { w = 600, c = C.white, al = 'left', f = T, a = 1, ls = 0 } = o;
  if (a <= 0) return;
  g.save();
  g.globalAlpha *= a;
  g.font = `${w} ${size}px "${f}"`;
  g.fillStyle = c;
  g.textAlign = al;
  g.letterSpacing = ls + 'px';
  g.fillText(s, x, y);
  g.restore();
}
const at = (a, fn) => {
  if (a <= 0) return;
  g.save();
  g.globalAlpha *= clamp(a);
  fn();
  g.restore();
};
const box = (x, y, s, a, fn) => {
  if (a <= 0) return;
  g.save();
  g.globalAlpha *= clamp(a);
  g.translate(x, y);
  g.scale(s, s);
  fn();
  g.restore();
};
const line = (pts, c, w, dash) => {
  g.save();
  g.strokeStyle = c;
  g.lineWidth = w;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  if (dash) g.setLineDash(dash);
  g.beginPath();
  pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p)));
  g.stroke();
  g.restore();
};

// ---------- things ----------
function server(x, y, s, o = {}) {
  const { u = 1, on = 1, load = 0.35, dead = 0, ghost = 0, a = 1, label, sub } = o,
    w = 210,
    rh = 46,
    h = 34 + rh * u,
    X = -w / 2,
    Y = -h / 2;
  box(x, y, s, a, () => {
    if (ghost) {
      g.setLineDash([14, 11]);
      g.lineWidth = 4;
      g.strokeStyle = C.sky;
      rr(X, Y, w, h, 16);
      g.stroke();
      g.setLineDash([]);
    } else {
      g.fillStyle = 'rgba(3,10,30,.5)';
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
      g.fillStyle = 'rgba(255,255,255,.85)';
      g.fillRect(X, Y, w, 4);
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
        dot(X + w - 32, ry + (rh - 8) / 2, 7, dead ? C.hot : on ? C.blue : '#4b5b88');
      }
      g.fillStyle = '#93a7da';
      rr(X + 14, Y + h - 15, w - 28, 8, 4);
      g.fill();
      if (on && !dead && load > 0) {
        g.fillStyle = load > 0.9 ? C.hot : '#1f5fd0';
        rr(X + 14, Y + h - 15, Math.max(8, (w - 28) * clamp(load)), 8, 4);
        g.fill();
      }
      if (dead) {
        g.globalAlpha *= dead;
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
    }
    if (label) txt(label, 0, h / 2 + 42, 32, { al: 'center' });
    if (sub) txt(sub, 0, h / 2 + 80, 26, { al: 'center', w: 500, c: C.soft });
  });
}
function person(x, y, s, c = C.white, a = 1) {
  box(x, y, s, a, () => {
    g.fillStyle = c;
    g.beginPath();
    g.arc(0, -34, 15, 0, TAU);
    g.fill();
    g.beginPath();
    g.moveTo(-27, 24);
    g.bezierCurveTo(-27, -22, 27, -22, 27, 24);
    g.closePath();
    g.fill();
  });
}
function shop(x, y, s, o = {}) {
  const { open = 1, a = 1 } = o;
  box(x, y, s, a, () => {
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
    if (open) {
      g.fillStyle = 'rgba(255,255,255,.65)';
      g.beginPath();
      g.moveTo(-96, -22);
      g.lineTo(-62, -22);
      g.lineTo(-110, 76);
      g.lineTo(-136, 76);
      g.lineTo(-136, 60);
      g.closePath();
      g.fill();
    }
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
    g.fillStyle = open ? '#1f5fd0' : C.hot;
    rr(-w / 2 + 44, 4, 110, 42, 8);
    g.fill();
    txt(open ? 'Open' : 'Closed', -w / 2 + 99, 35, 28, { al: 'center', w: 700 });
  });
}
function disk(x, y, s, o = {}) {
  const { a = 1, dim = 0, label, sub } = o;
  box(x, y, s, a, () => {
    const w = 150,
      h = 140,
      e = 26;
    g.fillStyle = 'rgba(3,10,30,.45)';
    g.beginPath();
    g.ellipse(8, h / 2 + 12, w / 2, e, 0, 0, TAU);
    g.fill();
    const c1 = dim ? '#51659c' : '#2f6fe6',
      c2 = dim ? '#7688bb' : '#8fb5ff';
    g.fillStyle = c1;
    g.beginPath();
    g.moveTo(-w / 2, -h / 2);
    g.lineTo(-w / 2, h / 2);
    g.ellipse(0, h / 2, w / 2, e, 0, Math.PI, 0, true);
    g.lineTo(w / 2, -h / 2);
    g.closePath();
    g.fill();
    g.strokeStyle = 'rgba(255,255,255,.35)';
    g.lineWidth = 4;
    for (const yy of [-20, 28]) {
      g.beginPath();
      g.ellipse(0, yy, w / 2 - 2, e, 0, Math.PI * 0.98, 0.02, true);
      g.stroke();
    }
    g.fillStyle = c2;
    g.beginPath();
    g.ellipse(0, -h / 2, w / 2, e, 0, 0, TAU);
    g.fill();
    if (label) txt(label, 0, h / 2 + 72, 32, { al: 'center' });
    if (sub) txt(sub, 0, h / 2 + 110, 26, { al: 'center', w: 500, c: C.soft });
  });
}
function ami(x, y, s, o = {}) {
  const { a = 1, rot = 0, label = 1 } = o;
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
    g.save();
    rr(-104, -130, 208, 176, 6);
    g.clip();
    g.strokeStyle = 'rgba(255,255,255,.2)';
    g.lineWidth = 2;
    for (let i = 0; i < 9; i++) {
      g.beginPath();
      g.moveTo(-104 + i * 26, -130);
      g.lineTo(-104 + i * 26, 46);
      g.moveTo(-104, -130 + i * 26);
      g.lineTo(104, -130 + i * 26);
      g.stroke();
    }
    g.restore();
    g.strokeStyle = '#fff';
    g.lineWidth = 5;
    rr(-74, -82, 148, 78, 10);
    g.stroke();
    for (let i = 0; i < 4; i++) {
      rr(-60 + i * 24, -66, 14, 34, 2);
      g.lineWidth = 3;
      g.stroke();
    }
    g.beginPath();
    g.arc(54, -49, 6, 0, TAU);
    g.stroke();
    line(
      [
        [-60, -20],
        [60, -20],
      ],
      '#fff',
      4,
    );
    if (label) txt('AMI', 0, 116, 60, { f: D, w: 800, c: C.bg, al: 'center' });
  });
}
function lb(x, y, s, o = {}) {
  const { a = 1, label } = o;
  box(x, y, s, a, () => {
    dot(6, 10, 84, 'rgba(3,10,30,.45)');
    dot(0, 0, 84, C.white);
    line(
      [
        [-48, 0],
        [-8, 0],
      ],
      C.bg,
      10,
    );
    for (const v of [-34, 0, 34]) {
      line(
        [
          [-8, 0],
          [14, v],
          [38, v],
        ],
        C.bg,
        10,
      );
      g.fillStyle = C.bg;
      g.beginPath();
      g.moveTo(34, v - 14);
      g.lineTo(58, v);
      g.lineTo(34, v + 14);
      g.closePath();
      g.fill();
    }
    if (label) txt(label, 0, 136, 34, { al: 'center' });
  });
}
function zone(x, y, w, h, label, o = {}) {
  const { a = 1, dark = 0, c = C.panel } = o;
  at(a, () => {
    g.fillStyle = c;
    rr(x, y, w, h, 22);
    g.fill();
    txt(label, x + 30, y + 50, 32, { c: C.soft });
  });
}
const zoneDark = (x, y, w, h, k, label = 'no power') =>
  at(k, () => {
    g.fillStyle = 'rgba(6,13,34,.8)';
    rr(x, y, w, h, 22);
    g.fill();
    txt(label, x + w - 30, y + 50, 32, { c: C.hot, al: 'right', w: 700 });
  });
function pill(s, x, y, o = {}) {
  const { a = 1, bg = C.white, c = C.bg, size = 34, al = 'center', f = T } = o;
  at(a, () => {
    g.font = `700 ${size}px "${f}"`;
    const w = g.measureText(s).width + size * 1.3,
      h = size * 1.75,
      X = al === 'center' ? x - w / 2 : al === 'right' ? x - w : x;
    g.fillStyle = bg;
    rr(X, y - h / 2, w, h, h / 2);
    g.fill();
    txt(s, X + w / 2, y + size * 0.35, size, { al: 'center', c, w: 700, f });
  });
}
function paper(x, y, s, rows, k, o = {}) {
  box(x, y, s, o.a ?? 1, () => {
    g.fillStyle = 'rgba(3,10,30,.45)';
    rr(-240, -156, 500, 340, 12);
    g.fill();
    g.fillStyle = C.white;
    rr(-250, -170, 500, 340, 12);
    g.fill();
    g.fillStyle = C.shade;
    g.beginPath();
    g.roundRect(-250, -170, 500, 54, [12, 12, 0, 0]);
    g.fill();
    txt('user data', -226, -133, 28, { c: C.bg, w: 700 });
    const n = rows.join('').length * k;
    let c = 0;
    rows.forEach((r, i) => {
      const m = clamp(Math.floor(n - c), 0, r.length);
      c += r.length;
      txt(r.slice(0, m), -226, -66 + i * 50, 25, { c: C.bg, w: 500, f: 'Red Hat Mono' });
    });
  });
}
// dots travelling along a line; age = seconds since they started, stop = seconds since they were cut off
function flow(p, age, o = {}) {
  const { v = 330, gap = 84, c = C.sky, r = 9, a = 1, wire = C.line, stop = -1 } = o;
  if (a <= 0) return;
  const seg = p.slice(1).map((q, i) => Math.hypot(q[0] - p[i][0], q[1] - p[i][1])),
    len = seg.reduce((x, y) => x + y, 0);
  at(a, () => {
    if (wire) line(p, wire, 4);
    if (age <= 0) return;
    for (let d = v * age - Math.max(0, Math.ceil((v * age - len) / gap)) * gap; d >= 0; d -= gap) {
      if (d > len || (stop > 0 && d < v * stop)) continue;
      let q = d,
        i = 0;
      while (i < seg.length - 1 && q > seg[i]) {
        q -= seg[i];
        i++;
      }
      const k = q / seg[i];
      dot(lerp(p[i][0], p[i + 1][0], k), lerp(p[i][1], p[i + 1][1], k), r, c);
    }
  });
}
const tick = (x, y, s, a) =>
  box(x, y, s, a, () => {
    dot(0, 0, 24, '#1f5fd0');
    line(
      [
        [-10, 1],
        [-3, 9],
        [11, -8],
      ],
      '#fff',
      6,
    );
  });
const clockFace = (x, y, s, k, a) =>
  box(x, y, s, a, () => {
    dot(0, 0, 70, C.white);
    g.fillStyle = C.hot;
    g.beginPath();
    g.moveTo(0, 0);
    g.arc(0, 0, 56, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - k));
    g.closePath();
    g.fill();
    dot(0, 0, 9, C.bg);
  });

// ---------- scenes: s = seconds into the chapter, K(i,delay,len) = eased 0..1 from the start of line i ----------
const scenes = {
  intro(s, K) {
    const m = K(1, 0, 1),
      n = K(2, 0, 1),
      ty = lerp(560, 300, m),
      ts = lerp(180, 104, m);
    if (m > 0 && n < 1)
      at((1 - n) * m, () => {
        g.fillStyle = C.panel;
        g.fillRect(0, 780, W, 120);
        for (let i = 0; i < 10; i++) {
          const p = (s * 0.16 + i * 0.137) % 1,
            L = i % 2;
          person(
            L ? lerp(-60, 790, p) : lerp(1980, 1130, p),
            812 + (i % 3) * 18,
            1.25,
            i % 3 ? C.sky : C.white,
            Math.min(1, (1 - p) * 8),
          );
        }
      });
    txt('Amazon EC2', 960, ty, ts, { f: D, w: 800, al: 'center', a: K(0, 0, 0.8) * (1 - n) });
    txt('in three minutes', 960, ty + ts * 0.52, lerp(62, 46, m), {
      al: 'center',
      w: 500,
      c: C.sky,
      a: K(0, 0.4, 0.8) * (1 - n),
    });
    shop(lerp(960, 300, n), lerp(640, 545, n), lerp(1.35, 1.1, n), { a: m });
    const names = ['Instance', 'Type', 'Price', 'Image', 'Scaling', 'Balancer', 'Auto Scaling'],
      px = (i) => 620 + i * 193;
    if (n > 0)
      line(
        [
          [480, 545],
          [lerp(480, px(6), K(2, 0.3, 2.6)), 545],
        ],
        C.line,
        6,
      );
    names.forEach((nm, i) => {
      const k = K(2, 0.4 + i * 0.33, 0.55),
        x = px(i);
      box(x, 545, back(k), k, () => {
        dot(0, 0, 74, C.panel2);
        if (i === 0) server(0, 0, 0.46);
        if (i === 1) txt('m5', 0, 18, 54, { f: D, w: 800, al: 'center' });
        if (i === 2) txt('$', 0, 24, 68, { f: D, w: 800, al: 'center' });
        if (i === 3) ami(0, 0, 0.3, { label: 0 });
        if (i === 4)
          [26, 46, 72].forEach((h, j) => {
            g.fillStyle = j === 2 ? C.white : C.sky;
            rr(-39 + j * 28, 36 - h, 20, h, 4);
            g.fill();
          });
        if (i === 5) lb(0, 0, 0.62);
        if (i === 6) {
          g.strokeStyle = C.white;
          g.lineWidth = 7;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(-44, 24);
          g.bezierCurveTo(-16, 24, -20, -34, 2, -34);
          g.bezierCurveTo(24, -34, 18, 24, 44, 24);
          g.stroke();
        }
      });
      txt(nm, x, 665, 29, { al: 'center', a: k });
    });
  },

  instance(s, K, L) {
    const out = K(0, 2.1, 1.1),
      racks = 1 - K(1, 0.2, 0.7),
      stop = clamp((s - lerp(L[3].start, L[3].end, 0.62)) / 0.4) * (1 - K(4, 0, 0.4)),
      q4 = K(4, 0, 0.7),
      q5 = K(5, 0, 0.8),
      x = lerp(1190, 960, out) - q5 * 330,
      y = lerp(560, 500, out),
      sc = lerp(0.62, 2.1, out) - q5 * 0.4;
    at(racks, () => {
      shop(360, 560, 1.35);
      for (let c = 0; c < 4; c++)
        for (let r = 0; r < 7; r++)
          if (!(c === 0 && r === 3 && s > L[0].start + 2.1)) server(1190 + c * 150, 262 + r * 88, 0.62, { on: 0 });
      txt('Amazon data center', 1415, 880, 34, { al: 'center', c: C.soft, w: 500 });
    });
    if (s > L[0].start + 2.1) server(x, y, sc, { on: 1 - stop > 0.5 ? 1 : 0, load: 0.3 + 0.1 * Math.sin(s * 2) });
    pill('instance', 960, 690, { a: K(1, 0.7, 0.5) * (1 - K(2, 0, 0.4)), size: 44 });
    const f = [0.27, 0.5, 0.68, 0.86],
      cs = [
        ['Operating system', 'Linux', 420, 330],
        ['Processor', '1 vCPU', 420, 640],
        ['Memory', '1 GB', 1500, 330],
        ['Disk', '8 GB', 1500, 640],
      ];
    cs.forEach(([a1, b1, cx, cy], i) => {
      const k = clamp((s - lerp(L[2].start, L[2].end, f[i])) / 0.45) * (1 - K(3, 0, 0.5));
      box(cx, cy, 1, k, () => {
        line(
          [
            [cx < 960 ? 190 : -190, 0],
            [cx < 960 ? 300 : -300, (500 - cy) * 0.42],
          ],
          C.line,
          5,
        );
        g.fillStyle = C.panel;
        rr(-200, -78, 400, 156, 20);
        g.fill();
        txt(a1, 0, -16, 32, { al: 'center', c: C.soft, w: 500 });
        txt(b1, 0, 44, 52, { al: 'center', f: D, w: 700 });
      });
    });
    const k3 = K(3, 0.1, 0.7) * (1 - K(4, 0, 0.5));
    if (k3 > 0) {
      flow(
        [
          [1175, 500],
          [1430, 500],
        ],
        stop > 0.5 ? 0 : s - L[3].start,
        { a: k3, v: 200, gap: 60 },
      );
      disk(1530, 500, 1.35, { a: k3, label: 'EBS volume', sub: stop > 0.3 ? 'data still there' : 'on the network' });
      txt('stopped', 960, 690, 40, { al: 'center', c: C.soft, a: stop * k3 });
    }
    if (q4 > 0) {
      const wx = x,
        gx = wx - (310 * sc) / 1.7,
        a = q4 * (1 - q5 * 0);
      at(a, () => {
        g.save();
        g.strokeStyle = C.white;
        g.lineWidth = 12;
        g.lineCap = 'round';
        const w = (560 * sc) / 2.1,
          h = (430 * sc) / 2.1,
          l = wx - w / 2,
          t0 = y - h / 2;
        g.beginPath();
        g.moveTo(l, y - 46);
        g.lineTo(l, t0 + 30);
        g.arcTo(l, t0, l + 30, t0, 30);
        g.lineTo(l + w - 30, t0);
        g.arcTo(l + w, t0, l + w, t0 + 30, 30);
        g.lineTo(l + w, t0 + h - 30);
        g.arcTo(l + w, t0 + h, l + w - 30, t0 + h, 30);
        g.lineTo(l + 30, t0 + h);
        g.arcTo(l, t0 + h, l, t0 + h - 30, 30);
        g.lineTo(l, y + 46);
        g.stroke();
        g.restore();
        const age = s - L[4].start - 0.3;
        flow(
          [
            [60, y],
            [l + 60, y],
          ],
          age,
          { wire: 0, r: 13, gap: 130, v: 300 },
        );
        for (let i = 0; i < 3; i++) {
          const p = (age * 0.42 + i / 3) % 1,
            sx = 60,
            ex = l - 26,
            ry = y + 118 * (sc / 2.1),
            bx = p < 0.72 ? lerp(sx, ex, p / 0.72) : lerp(ex, ex - 170, (p - 0.72) / 0.28),
            by = p < 0.72 ? ry : ry + (p - 0.72) * 330;
          if (age > 0) at(p > 0.72 ? 1 - (p - 0.72) / 0.28 : 1, () => dot(bx, by, 13, C.hot));
        }
        if (q5 < 0.5) {
          txt('port 80 open: visitors come in', l - 40, y - 150, 32, { al: 'right', a: 1 - q5 * 2 });
          txt('port 22 closed: refused', l - 40, y + 232, 32, { al: 'right', c: C.hot, w: 700, a: 1 - q5 * 2 });
        }
        txt('security group', wx, t0 - 24, 36, { al: 'center' });
      });
    }
    if (q5 > 0) {
      paper(
        1410,
        510,
        1.35,
        ['#!/bin/bash', 'dnf install -y httpd', 'systemctl enable --now httpd'],
        clamp((s - L[5].start - 0.7) / 2.6),
        { a: q5 },
      );
      pill('web server running', x, y + 250, { a: K(5, 3.4, 0.5), size: 36 });
    }
  },

  types(s, K, L) {
    const up = K(4, 0, 0.8),
      y = lerp(500, 262, up),
      z = lerp(1, 0.5, up),
      seg = [
        ['m', K(1, 0, 0.5), 'family', 'general purpose', C.blue],
        ['5', K(2, 0, 0.5), 'generation', 'fifth', C.panel2],
        ['.', 0, '', '', 0],
        ['2xlarge', K(3, 0, 0.5), 'size', '8 vCPU, 32 GB', C.hot],
      ];
    g.save();
    g.translate(960, y);
    g.scale(z, z);
    g.font = `800 210px "${D}"`;
    const ws = seg.map((q) => g.measureText(q[0]).width),
      op = K(1, 0, 0.6),
      pad = [26, 26, 8, 30].map((p, i) => lerp(i === 2 ? 0 : 0, p, op)),
      tot = ws.reduce((a, b) => a + b, 0) + pad.reduce((a, b) => a + 2 * b, 0);
    let x = -tot / 2;
    const a0 = K(0, 0.9, 0.8);
    seg.forEach((q, i) => {
      const w = ws[i] + pad[i] * 2;
      if (q[1] > 0) {
        g.save();
        g.globalAlpha *= q[1];
        g.fillStyle = q[4];
        rr(x + 5, -178, w - 10, 250, 22);
        g.fill();
        g.restore();
        const al = ['right', 'left', '', 'center'][i],
          lx = i === 0 ? x + w - 12 : i === 1 ? x + 12 : x + w / 2;
        txt(q[2], lx, 136, 46, { al, a: q[1] * (1 - up), w: 700 });
        txt(q[3], lx, 190, 34, { al, a: q[1] * (1 - up), w: 500, c: C.soft });
      }
      txt(q[0], x + w / 2, 0, 210, { f: D, w: 800, al: 'center', a: a0 });
      x += w;
    });
    g.restore();
    const cols = [
      ['T, M', 'm5.xlarge', 4, 16, 0, 'balanced'],
      ['C', 'c5.2xlarge', 8, 16, 0, 'more processor'],
      ['R', 'r5.xlarge', 4, 32, 0, 'more memory'],
      ['I', 'i3.xlarge', 4, 30.5, 1, 'fast local storage'],
    ];
    cols.forEach((c, i) => {
      const k = K(4 + i, 0, 0.55),
        cx = 270 + i * 460;
      box(cx, 628, lerp(0.92, 1, k), k, () => {
        g.fillStyle = C.panel;
        rr(-208, -240, 416, 480, 24);
        g.fill();
        txt(c[0], -176, -160, 72, { f: D, w: 800 });
        txt(c[1], 176, -166, 30, { al: 'right', c: C.soft, w: 500 });
        txt(c[2] + ' vCPU', -176, -98, 30, { w: 600 });
        for (let j = 0; j < 8; j++) {
          const on = j < c[2] * clamp(k * 1.4);
          g.fillStyle = on ? C.sky : C.panel2;
          rr(-176 + j * 44.5, -80, 38, 38, 6);
          g.fill();
        }
        txt(c[3] + ' GB memory', -176, 6, 30, { w: 600 });
        for (let j = 0; j < 8; j++) {
          g.fillStyle = C.panel2;
          rr(-176 + j * 44.5, 24, 38, 76, 6);
          g.fill();
          const f = clamp((c[3] / 4) * clamp(k * 1.4) - j);
          if (f > 0) {
            g.fillStyle = C.white;
            rr(-176 + j * 44.5, 24, 38 * f, 76, 6);
            g.fill();
          }
        }
        if (c[4]) {
          disk(-138, 166, 0.42);
          txt('950 GB local', -84, 182, 30);
        } else txt('disk: EBS', -176, 182, 30, { c: C.soft, w: 500 });
      });
      if (k > 0) pill(c[5], cx, 868, { a: k, size: 30 });
    });
  },

  pricing(s, K, L) {
    const X = 560,
      F = 1080,
      row = [
        ['On-Demand', 'no commitment', 1, '$0.10 an hour', C.white, 0],
        ['Reserved, Savings Plan', '1 or 3 years', 0.28, 'up to 72% less', C.blue, 1],
        ['Spot', 'can be interrupted', 0.1, 'up to 90% less', C.hot, 2],
      ];
    row.forEach(([n, sub, f, lab, c, i]) => {
      const k = K(i, i === 1 ? 1.9 : 0.5, 1),
        a = K(i, i === 1 ? 0.2 : 0, 0.5),
        y = 300 + i * 200;
      at(a, () => {
        txt(n, X - 40, y - 4, 42, { al: 'right', f: D, w: 700 });
        txt(sub, X - 40, y + 38, 30, { al: 'right', w: 500, c: C.soft });
        g.fillStyle = C.panel;
        rr(X, y - 42, F, 84, 12);
        g.fill();
        const w = lerp(F, F * f, i ? k : 1) * (i ? 1 : k);
        if (w > 4) {
          g.fillStyle = c;
          rr(X, y - 42, Math.max(16, w), 84, 12);
          g.fill();
        }
        txt(lab, i ? X + Math.max(16, w) + 28 : X + 30, y + 15, 42, {
          w: 700,
          c: i ? C.white : C.bg,
          a: i ? clamp((k - 0.5) * 2) : clamp((k - 0.4) * 2),
        });
      });
    });
    txt('Example: m4.large, best-case discounts', X, 845, 28, {
      c: C.soft,
      w: 500,
      a: K(0, 1, 0.5) * (1 - K(3, 0, 0.4)),
    });
    const k = K(3, 0, 0.6);
    if (k > 0) {
      const age = s - L[3].start,
        r = clamp((age - 1) / 3.2),
        gone = clamp((age - 4.1) / 0.5);
      clockFace(1230, 700, 0.95, r, k);
      const sec = Math.round(120 * (1 - r));
      txt(`${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`, 1320, 718, 58, { f: D, w: 800, a: k });
      server(1600 + gone * 260, 700, 1.05, { a: k * (1 - gone), load: 0.6 });
      txt('taken back', 1600, 718, 40, { al: 'center', c: C.hot, w: 700, a: gone });
    }
  },

  ami(s, K, L) {
    const z = K(3, 0, 0.9),
      k1 = K(1, 0.2, 1.5),
      k2 = K(1, 1.6, 1);
    zone(41, 308, 921, 359, 'Region 1', { a: z });
    g.save();
    g.translate(lerp(0, 56, z), lerp(0, 240, z));
    g.scale(lerp(1, 0.485, z), lerp(1, 0.485, z));
    server(360, 500, 1.75, { label: 'server 1', load: 0.35 });
    server(1560, 500, 1.75, { ghost: 1, a: K(0, 2, 0.6) * (1 - K(2, 0, 0.4)), label: 'server 2' });
    if (k1 > 0 && k1 < 1) {
      const lx = lerp(170, 550, k1);
      g.fillStyle = 'rgba(169,198,255,.22)';
      g.fillRect(170, 380, lx - 170, 240);
      line(
        [
          [lx, 365],
          [lx, 635],
        ],
        C.white,
        8,
      );
    }
    if (k2 > 0) ami(lerp(360, 930, k2), 500, lerp(0.6, 1.25, k2), { a: k2, rot: lerp(-0.12, 0, k2) });
    for (let i = 0; i < 6; i++) {
      const k = K(2, 0.5 + i * 0.34, 0.7),
        tx = 1360 + (i % 2) * 300,
        ty = 300 + Math.floor(i / 2) * 200;
      if (k > 0) server(lerp(930, tx, k), lerp(500, ty, k), lerp(0.4, 1.15, k), { a: clamp(k * 2) });
    }
    g.restore();
    if (z > 0) {
      zone(1000, 308, 880, 359, 'Region 2', { a: z });
      const c = K(3, 0.6, 0.9);
      if (c > 0) {
        ami(lerp(507, 1190, c), 482 - Math.sin(c * Math.PI) * 190, 0.62, { a: clamp(c * 3) });
        [0, 1, 2, 3].forEach((i) => {
          const k = K(3, 1.5 + i * 0.16, 0.5);
          server(
            lerp(1190, 1480 + (i % 2) * 210, k),
            lerp(500, 430 + Math.floor(i / 2) * 130, k),
            0.82 * clamp(k + 0.3),
            { a: k },
          );
        });
      }
    }
  },

  scaling(s, K, L) {
    const u0 = K(0, 1.3, 1),
      u1 = K(1, 0, 0.9),
      die = clamp((s - lerp(L[1].start, L[1].end, 0.6)) / 0.35),
      one = 1 - K(2, 0, 0.5),
      q2 = K(2, 0.2, 0.7),
      q3 = K(3, 0, 0.8),
      dark = clamp((s - lerp(L[3].start, L[3].end, 0.66)) / 0.4),
      open = s < L[1].start ? 1 : s < L[2].start + 0.4 ? (die > 0.3 ? 0 : 1) : 1;
    shop(360, 560, 1.3, { open });
    for (let i = 0; i < 9; i++) {
      const k = i < 2 ? 1 : K(0, 0.2 + i * 0.16, 0.4);
      person(
        112 + i * 62,
        846 + Math.sin(s * 3 + i * 1.7) * 3,
        1.05 * back(k),
        i % 2 ? C.sky : C.white,
        k * (open ? 1 : 0.35),
      );
    }
    if (one > 0) {
      const u = 1 + u0 * 2 + u1 * 3,
        yy = 820 - ((34 + 46 * u) * 1.35) / 2;
      server(1150, yy, 1.35, {
        u: Math.max(1, Math.round(u)),
        load: lerp(0.95, 0.55, u0) + u1 * 0.4 * (1 - die),
        dead: die,
        a: one,
      });
      txt(
        u1 > 0.4 ? 'the largest size there is' : u0 > 0.5 ? 't2.large' : 't2.micro',
        1330,
        u1 > 0.4 ? 300 : yy + 12,
        u1 > 0.4 ? 34 : 44,
        { a: one, c: u1 > 0.4 ? C.soft : C.white, w: 600 },
      );
      if (u1 > 0)
        line(
          [
            [960, 312],
            [1310, 312],
          ],
          C.soft,
          4,
          [14, 12],
        );
      flow(
        [
          [592, 600],
          [700, 600],
          [760, yy],
          [995, yy],
        ],
        s - L[0].start,
        { a: one * (1 - die), wire: C.line },
      );
    }
    if (q2 > 0) {
      const Y = [430, 650, 540, 760];
      zone(820, 290, 460, 580, 'Zone A', { a: q3 });
      zone(1380, 290, 460, 580, 'Zone B', { a: q3 });
      Y.forEach((y, i) => {
        const k = K(2, 0.25 + i * 0.3, 0.6),
          xx = lerp(i < 2 ? 1090 : 1500, i < 2 ? 1050 : 1610, q3);
        if (k > 0) {
          const cut = i < 2 && dark > 0;
          flow(
            [
              [592, 600],
              [700, 600],
              [740, y],
              [xx - 118, y],
            ],
            s - L[2].start - 0.6 - i * 0.3,
            { a: k * (cut ? 1 - dark : 1) * 0.9, v: 420 },
          );
          server(xx, y, back(k) * 1.05, { a: k, load: i < 2 ? 0.4 : 0.4 + dark * 0.35 });
        }
      });
      if (dark > 0) zoneDark(820, 290, 460, 580, dark);
    }
  },

  elb(s, K, L) {
    const cards = K(3, 0, 0.6),
      k1 = K(1, 0, 0.7),
      dead = K(2, 0.2, 0.4),
      sy = [250, 430, 610, 790];
    at(1 - cards, () => {
      for (let i = 0; i < 9; i++)
        person(170 + (i % 3) * 78, 430 + Math.floor(i / 3) * 110, 1.15, i % 2 ? C.sky : C.white);
      sy.forEach((y, i) => {
        const no = 1 - k1;
        if (no > 0)
          at(no * K(0, 0.6 + i * 0.2, 0.5), () =>
            line(
              [
                [430, 540],
                [1400, y],
              ],
              C.line,
              4,
              [14, 12],
            ),
          );
        const age = s - L[1].start - 1.1,
          cut = i === 2 && dead > 0;
        if (k1 > 0) {
          flow(
            [
              [985, 540],
              [1130, y],
              [1395, y],
            ],
            age - 0.7,
            { a: k1, c: C.sky, stop: cut ? s - L[2].start - 0.2 : -1 },
          );
        }
        server(1530, y, 1.1, { dead: i === 2 ? dead : 0, load: i === 2 ? 0.4 : 0.4 + dead * 0.14 });
        const h = K(1, 3.1 + i * 0.28, 0.4);
        if (!(i === 2 && dead > 0.1)) tick(1710, y, 1.1, h);
        if (i === 2) txt('no more traffic', 1530, y + 86, 32, { al: 'center', c: C.hot, w: 700, a: dead });
      });
      txt('?', 910, 300, 150, { f: D, w: 800, al: 'center', a: K(0, 1.2, 0.5) * (1 - k1) });
      if (k1 > 0) {
        flow(
          [
            [430, 540],
            [810, 540],
          ],
          s - L[1].start - 0.4,
          { a: k1, gap: 60 },
        );
        lb(900, 540, back(k1), { label: 'load balancer', a: k1 });
      }
    });
    const cd = [
      ['Application', 'websites: HTTP, HTTPS', 'reads the address asked for'],
      ['Network', 'extreme speed: TCP, UDP', 'one fixed IP per zone'],
      ['Gateway', 'firewalls, inspection', 'every packet is checked'],
    ];
    cd.forEach((c, i) => {
      const k = K(3 + i, 0, 0.6),
        x = 80 + i * 600,
        age = s - L[3 + i].start;
      box(x, 210, 1, k, () => {
        g.fillStyle = C.panel;
        rr(0, 0, 560, 640, 28);
        g.fill();
        txt(c[0], 44, 92, 60, { f: D, w: 800 });
        txt('Load Balancer', 44, 142, 34, { c: C.soft, w: 500 });
        if (i === 0) {
          flow(
            [
              [60, 330],
              [190, 330],
            ],
            age,
            { gap: 44, v: 170 },
          );
          lb(245, 330, 0.62);
          [
            ['/cart', 250],
            ['/images', 410],
          ].forEach(([p, y], j) => {
            flow(
              [
                [300, 330],
                [350, y],
                [380, y],
              ],
              age - 0.6 - j * 0.25,
              { gap: 40, v: 170 },
            );
            pill(p, 460, y, { size: 28, f: 'Red Hat Mono' });
          });
        }
        if (i === 1) {
          for (const y of [260, 330, 400])
            flow(
              [
                [60, y],
                [500, y],
              ],
              age - (y % 7) * 0.05,
              { gap: 70, v: 900, r: 8, c: y === 330 ? C.white : C.sky },
            );
          pill('203.0.113.7', 280, 330, { size: 32, f: 'Red Hat Mono' });
        }
        if (i === 2) {
          flow(
            [
              [60, 330],
              [200, 330],
              [200, 250],
              [360, 250],
              [360, 330],
              [500, 330],
            ],
            age,
            { gap: 62, v: 220 },
          );
          g.fillStyle = C.white;
          g.save();
          g.translate(280, 250);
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
            C.bg,
            10,
          );
          g.restore();
          pill('app', 470, 330, { size: 28 });
        }
        txt(c[1], 44, 530, 36, { w: 700 });
        txt(c[2], 44, 582, 32, { c: C.soft, w: 500 });
      });
    });
  },

  asg(s, K, L) {
    const X = 170,
      Wd = 1580,
      B = 800,
      U = 66,
      load = (h) => {
        const a = Math.exp(-Math.pow((h - 11.5) / 3.3, 2)),
          b = Math.exp(-Math.pow((h - 19) / 2.4, 2));
        return 1.25 + 4.6 * a + 5.4 * b;
      },
      x = (h) => X + (h / 24) * Wd,
      yy = (v) => B - v * U,
      p0 = K(0, 0.3, 3.4),
      prog = clamp((s - L[1].start - 0.2) / Math.max(1, L[1].end - L[1].start - 1.2)),
      m = K(2, 0.6, 0.6);
    line(
      [
        [X, B],
        [X + Wd, B],
      ],
      C.line,
      4,
    );
    ['midnight', '6:00', 'noon', '18:00', 'midnight'].forEach((t, i) =>
      txt(t, X + (Wd * i) / 4, B + 48, 28, { al: i === 0 ? 'left' : i === 4 ? 'right' : 'center', c: C.soft, w: 500 }),
    );
    const n = 16,
      w = Wd / n,
      cap = (i) =>
        clamp(
          Math.ceil(Math.max(load((i * 24) / n), load(((i + 1) * 24) / n), load(((i + 0.5) * 24) / n)) + 0.15),
          2,
          7,
        );
    for (let i = 0; i < n; i++) {
      const k0 = clamp(prog * n - i);
      if (k0 <= 0) continue;
      for (let j = 0; j < cap(i); j++) {
        const k = clamp(k0 * 2.2 - j * 0.16),
          fail = i === 12 && j === 3,
          fk = fail ? clamp((prog * n - 13) * 1.2) : 0;
        if (k <= 0) continue;
        const cx = X + i * w + w / 2,
          cy = B - j * U - U / 2;
        at(k, () => {
          const bad = fail && fk > 0 && fk < 0.75;
          g.fillStyle = bad ? C.hot : j < 2 ? C.white : C.sky;
          rr(cx - w / 2 + 6, cy - U / 2 + 5, w - 12, U - 10, 8);
          g.fill();
          g.fillStyle = C.deep;
          rr(cx - w / 2 + 14, cy - U / 2 + 13, w - 28, U - 32, 5);
          g.fill();
          dot(cx + w / 2 - 24, cy - 3, 5, bad ? C.hot : C.blue);
        });
      }
    }
    g.save();
    g.beginPath();
    g.rect(0, 0, X + Wd * p0, H);
    g.clip();
    g.beginPath();
    for (let h = 0; h <= 24; h += 0.2) h ? g.lineTo(x(h), yy(load(h))) : g.moveTo(x(h), yy(load(h)));
    g.strokeStyle = C.bg;
    g.lineWidth = 18;
    if (prog > 0) g.stroke();
    g.strokeStyle = C.hot;
    g.lineWidth = 9;
    g.lineJoin = 'round';
    g.stroke();
    g.restore();
    pill('visitors', x(11.5), yy(load(11.5)) - 60, { a: K(0, 2, 0.5) * (1 - m), bg: C.hot, c: C.white, size: 32 });
    if (m > 0) {
      const f = [0.36, 0.56, 0.86],
        P = [
          ['minimum: 2', 2, C.white],
          ['desired: follows the load', 5, C.sky],
          ['maximum: 7', 7, C.white],
        ];
      P.forEach(([t, v, c], i) => {
        const k = clamp((s - lerp(L[2].start, L[2].end, f[i])) / 0.4);
        at(k, () => {
          if (i === 1) {
            const pts = [];
            for (let j = 0; j < n; j++) pts.push([X + j * w, yy(cap(j))], [X + (j + 1) * w, yy(cap(j))]);
            line(pts, C.bg, 18);
            line(pts, C.white, 8);
          } else
            line(
              [
                [X, yy(v)],
                [X + Wd, yy(v)],
              ],
              c,
              5,
              [20, 14],
            );
        });
      });
      P.forEach(([t, v, c], i) =>
        pill(t, X + 18, yy(i === 1 ? 4.2 : v), {
          al: 'left',
          size: 32,
          bg: i === 1 ? C.white : c,
          a: clamp((s - lerp(L[2].start, L[2].end, f[i])) / 0.4),
        }),
      );
    }
  },

  outro(s, K, L) {
    const k1 = K(1, 0, 0.7),
      k2 = K(2, 0, 0.8),
      k3 = K(3, 0, 0.8),
      k4 = K(4, 0, 0.8),
      k5 = K(5, 0, 0.7);
    g.save();
    g.translate(0, lerp(0, -20, k5));
    zone(980, 220, 380, 620, 'Zone A', { a: k2 });
    zone(1420, 220, 380, 620, 'Zone B', { a: k2 });
    if (k4 > 0)
      at(k4, () => {
        g.save();
        g.setLineDash([22, 16]);
        g.lineDashOffset = -s * 30;
        g.strokeStyle = C.hot;
        g.lineWidth = 6;
        rr(946, 186, 888, 688, 34);
        g.stroke();
        g.restore();
        pill('Auto Scaling group', 1390, 186, { bg: C.hot, c: C.white, size: 32 });
      });
    const sx = [1170, 1610, 1170, 1610, 1170, 1610],
      sy = [340, 425, 510, 595, 680, 765];
    sx.forEach((x, i) => {
      const k = i === 0 ? 1 : i < 4 ? K(2, 0.3 + i * 0.2, 0.6) : K(4, 0.7 + (i - 4) * 0.35, 0.6);
      if (k <= 0) return;
      const fx = i === 0 ? lerp(960, x, k2) : lerp(660, x, k),
        fy = i === 0 ? lerp(520, sy[0], k2) : lerp(600, sy[i], k);
      server(fx, fy, i === 0 ? lerp(2, 1.12, k2) : 1.12 * k, { a: i === 0 ? 1 : k, load: 0.4 });
      if (k3 > 0)
        flow(
          [
            [730, 520],
            [860, 520],
            [905, sy[i]],
            [x - 128, sy[i]],
          ],
          s - L[3].start - 0.8 - (i > 3 ? 1.6 : 0),
          { a: k3 * k * (i > 3 ? k4 : 1), gap: 96 },
        );
    });
    if (k1 > 0)
      ami(
        lerp(lerp(960, 520, k1), 640, k2 * 0) - k3 * 0,
        lerp(520, k3 > 0 ? lerp(520, 775, k3) : 520, k1),
        lerp(0.7, 1.05 - k3 * 0.55, k1),
        { a: k1 },
      );
    if (k3 > 0) {
      lb(640, 520, back(k3) * 0.95, { a: k3, label: '' });
      flow(
        [
          [330, 520],
          [550, 520],
        ],
        s - L[3].start - 0.3,
        { a: k3, gap: 60 },
      );
      for (let i = 0; i < 6; i++)
        person(150 + (i % 2) * 84, 430 + Math.floor(i / 2) * 104, 1.1, i % 2 ? C.sky : C.white, k3);
    }
    g.restore();
  },
};

function caption(s, a) {
  if (!s) return;
  g.font = `500 38px "${T}"`;
  const ws = s.split(' ');
  let rows = [s];
  if (g.measureText(s).width > 1400) {
    let b = 1e9;
    for (let i = 1; i < ws.length; i++) {
      const p = [ws.slice(0, i).join(' '), ws.slice(i).join(' ')],
        m = Math.max(...p.map((q) => g.measureText(q).width)) - (/[,.]$/.test(p[0]) ? 120 : 0);
      if (m < b) {
        b = m;
        rows = p;
      }
    }
  }
  rows.forEach((r, i) => txt(r, 960, (rows.length > 1 ? 976 : 1002) + i * 50, 38, { al: 'center', w: 500, a }));
}
function frame(t) {
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalAlpha = 1;
  g.fillStyle = C.bg;
  g.fillRect(0, 0, W, H);
  const cs = TL.chapters;
  let i = cs.findIndex((c) => t < c.start + c.len);
  if (i < 0) i = cs.length - 1;
  const c = cs[i],
    s = t - c.start,
    L = c.lines,
    last = i === cs.length - 1;
  const K = (n, d = 0, len = 0.7) => io(clamp((s - L[n].start - d) / len)),
    fade = Math.min(clamp(s / 0.4), last ? 1 : clamp((c.len - s) / 0.35));
  at(fade, () => scenes[c.id](s, K, L));
  g.fillStyle = C.foot;
  g.fillRect(0, 910, W, 170);
  if (i > 0) {
    const n = cs.length - 1,
      w = (W - 192 - (n - 1) * 10) / n;
    for (let j = 1; j <= n; j++) {
      g.fillStyle = C.panel;
      rr(96 + (j - 1) * (w + 10), 44, w, 8, 4);
      g.fill();
      const p = j < i ? 1 : j === i ? clamp(s / c.len) : 0;
      if (p > 0) {
        g.fillStyle = C.sky;
        rr(96 + (j - 1) * (w + 10), 44, Math.max(8, w * p), 8, 4);
        g.fill();
      }
    }
    txt(c.title, 96, 128, 54, {
      f: D,
      w: 700,
      a: Math.min(clamp((s - 0.1) / 0.4), last ? 1 : clamp((c.len - s) / 0.35)),
    });
  }
  const l = L.findLast((q) => s >= q.start - 0.12);
  if (l && s < l.end + 0.38) caption(l.cap, clamp((s - l.start + 0.12) / 0.18) * clamp((l.end + 0.38 - s) / 0.18));
}
