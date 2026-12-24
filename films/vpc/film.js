// Draws any single frame of the film: frame(t) with t in seconds. No state is kept between frames.
const W = 1920,
  H = 1080,
  TAU = Math.PI * 2,
  D = 'Red Hat Display',
  T = 'Red Hat Text',
  M = 'Red Hat Mono';
const C = {
  bg: '#22104f',
  foot: '#180a3a',
  panel: '#35217a',
  panel2: '#4a32a0',
  line: '#8f7ae0',
  soft: '#cfc3f7',
  white: '#ffffff',
  body: '#f7f4ff',
  shade: '#d8cdf6',
  deep: '#150930',
  slot: '#46328f',
  key: '#6a3fd4',
  lilac: '#cdbbff',
  hot: '#ff6b3d',
  pub: '#14684c',
  pubT: '#a9f0cf',
  priv: '#2350b0',
  privT: '#c5d9ff',
  shadow: 'rgba(12,4,38,.45)',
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
  const { w = 600, c = C.white, al = 'left', f = T, a = 1 } = o;
  if (a <= 0) return;
  g.save();
  g.globalAlpha *= a;
  g.font = `${w} ${size}px "${f}"`;
  g.fillStyle = c;
  g.textAlign = al;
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
  if (a <= 0 || s <= 0) return;
  g.save();
  g.globalAlpha *= clamp(a);
  g.translate(x, y);
  g.scale(s, s);
  fn();
  g.restore();
};
const line = (pts, c, w, dash, off = 0) => {
  g.save();
  g.strokeStyle = c;
  g.lineWidth = w;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  if (dash) {
    g.setLineDash(dash);
    g.lineDashOffset = off;
  }
  g.beginPath();
  pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p)));
  g.stroke();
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
// point at fraction k along a polyline
const along = (p, k) => {
  const seg = p.slice(1).map((q, i) => Math.hypot(q[0] - p[i][0], q[1] - p[i][1])),
    L = seg.reduce((a, b) => a + b, 0);
  let d = clamp(k) * L,
    i = 0;
  while (i < seg.length - 1 && d > seg[i]) {
    d -= seg[i];
    i++;
  }
  const f = seg[i] ? d / seg[i] : 0;
  return [lerp(p[i][0], p[i + 1][0], f), lerp(p[i][1], p[i + 1][1], f)];
};

// ---------- things ----------
function server(x, y, s, o = {}) {
  const { on = 1, load = 0.35, a = 1, label, mono } = o,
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
    dot(X + w - 32, Y + 31, 7, on ? '#a78bff' : '#5b4c8c');
    g.fillStyle = '#ab9bd8';
    rr(X + 14, Y + h - 15, w - 28, 8, 4);
    g.fill();
    if (on && load > 0) {
      g.fillStyle = C.key;
      rr(X + 14, Y + h - 15, (w - 28) * load, 8, 4);
      g.fill();
    }
    if (label) txt(label, 0, h / 2 + 40, 30 / Math.max(1, s * 0.9), { al: 'center', f: mono ? M : T });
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
  box(x, y, s, o.a ?? 1, () => {
    const w = 320,
      h = 230;
    g.fillStyle = C.shadow;
    rr(-w / 2 + 10, -h / 2 + 16, w, h, 6);
    g.fill();
    g.fillStyle = C.body;
    rr(-w / 2, -h / 2, w, h, 6);
    g.fill();
    g.fillStyle = C.shade;
    g.fillRect(-w / 2, h / 2 - 20, w, 20);
    g.fillStyle = C.lilac;
    rr(-w / 2 + 24, -22, 150, 98, 5);
    g.fill();
    g.fillStyle = C.panel2;
    rr(w / 2 - 116, -22, 84, 137, 5);
    g.fill();
    g.fillStyle = C.lilac;
    rr(w / 2 - 104, -10, 60, 64, 4);
    g.fill();
    dot(w / 2 - 46, 68, 5, C.body);
    for (let i = 0; i < 8; i++) {
      const aw = (w + 36) / 8,
        ax = -w / 2 - 18 + i * aw;
      g.fillStyle = i % 2 ? C.body : C.key;
      g.beginPath();
      g.moveTo(ax, -h / 2 - 34);
      g.lineTo(ax + aw, -h / 2 - 34);
      g.lineTo(ax + aw, -h / 2 + 34);
      g.arc(ax + aw / 2, -h / 2 + 34, aw / 2, 0, Math.PI);
      g.closePath();
      g.fill();
    }
    g.fillStyle = C.key;
    rr(-w / 2 + 44, 4, 110, 42, 8);
    g.fill();
    txt('Open', -w / 2 + 99, 35, 28, { al: 'center', w: 700 });
  });
}
function database(x, y, s, o = {}) {
  const { a = 1, label } = o;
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
    for (const yy of [-18, 24]) {
      g.beginPath();
      g.ellipse(0, yy, w / 2 - 3, e, 0, Math.PI * 0.98, 0.02, true);
      g.stroke();
    }
    g.fillStyle = C.white;
    g.beginPath();
    g.ellipse(0, -h / 2, w / 2, e, 0, 0, TAU);
    g.fill();
    if (label) txt(label, 0, h / 2 + 70, 30, { al: 'center' });
  });
}
function cloud(x, y, s, o = {}) {
  const { a = 1, label = 'Internet', c = C.body } = o;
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
    if (label) txt(label, 0, 40, 34, { al: 'center', w: 700, c: C.bg });
  });
}
const disc = (r = 66, c = C.white) => {
  dot(6, 9, r, C.shadow);
  dot(0, 0, r, c);
};
function gate(x, y, s, o = {}) {
  const { a = 1, label } = o;
  box(x, y, s, a, () => {
    disc();
    g.strokeStyle = C.key;
    g.lineWidth = 11;
    g.beginPath();
    g.moveTo(-32, 38);
    g.lineTo(-32, -6);
    g.arc(0, -6, 32, Math.PI, 0);
    g.lineTo(32, 38);
    g.stroke();
    g.lineWidth = 7;
    g.beginPath();
    g.moveTo(-14, 38);
    g.lineTo(-14, -4);
    g.arc(0, -4, 14, Math.PI, 0);
    g.lineTo(14, 38);
    g.stroke();
    if (label) txt(label, 0, 108, 30, { al: 'center' });
  });
}
function nat(x, y, s, o = {}) {
  const { a = 1, label } = o;
  box(x, y, s, a, () => {
    disc();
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
    if (label) txt(label, 0, 108, 30, { al: 'center' });
  });
}
function hub(x, y, s, o = {}) {
  const { a = 1, label } = o;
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
    if (label) txt(label, 0, 134, 34, { al: 'center' });
  });
}
function shield(x, y, s, o = {}) {
  box(x, y, s, o.a ?? 1, () => {
    const p = (dx, dy, c) => {
      g.fillStyle = c;
      g.beginPath();
      g.moveTo(dx, -62 + dy);
      g.lineTo(50 + dx, -44 + dy);
      g.lineTo(50 + dx, 4 + dy);
      g.quadraticCurveTo(46 + dx, 44 + dy, dx, 66 + dy);
      g.quadraticCurveTo(-46 + dx, 44 + dy, -50 + dx, 4 + dy);
      g.lineTo(-50 + dx, -44 + dy);
      g.closePath();
      g.fill();
    };
    p(5, 8, C.shadow);
    p(0, 0, C.white);
    line(
      [
        [-20, 0],
        [-5, 16],
        [22, -16],
      ],
      C.key,
      11,
    );
  });
}
function bucket(x, y, s, o = {}) {
  const { a = 1, label } = o;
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
    txt('S3', 0, 28, 58, { f: D, w: 800, al: 'center', c: C.bg });
    if (label) txt(label, 0, 128, 24, { al: 'center' });
  });
}
function office(x, y, s, o = {}) {
  const { a = 1, label } = o;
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
    if (label) txt(label, 0, 186, 30 / Math.max(1, s * 0.9), { al: 'center' });
  });
}
function laptop(x, y, s, o = {}) {
  const { a = 1, label, on = 1 } = o;
  box(x, y, s, a, () => {
    g.fillStyle = C.shadow;
    rr(-92, -80, 200, 140, 12);
    g.fill();
    g.fillStyle = C.body;
    rr(-100, -92, 200, 140, 12);
    g.fill();
    g.fillStyle = on ? C.key : C.deep;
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
    if (label) txt(label, 0, 126, 30, { al: 'center' });
  });
}
function lock(x, y, s, o = {}) {
  const { a = 1, open = 0, c = C.white, k = C.key } = o;
  box(x, y, s, a, () => {
    g.strokeStyle = c;
    g.lineWidth = 11;
    g.beginPath();
    g.moveTo(-20, 0);
    g.lineTo(-20, -22);
    g.arc(0, -22, 20, Math.PI, open ? -0.35 : 0);
    if (!open) g.lineTo(20, 0);
    g.stroke();
    g.fillStyle = c;
    rr(-34, -6, 68, 54, 10);
    g.fill();
    dot(0, 16, 8, k);
    line(
      [
        [0, 18],
        [0, 32],
      ],
      k,
      6,
    );
  });
}
function mail(x, y, s, o = {}) {
  const { a = 1, c = C.white, e = C.key } = o;
  box(x, y, s, a, () => {
    g.fillStyle = C.shadow;
    rr(-29, -17, 68, 46, 7);
    g.fill();
    g.fillStyle = c;
    rr(-34, -24, 68, 46, 7);
    g.fill();
    line(
      [
        [-29, -17],
        [0, 6],
        [29, -17],
      ],
      e,
      5,
    );
  });
}
function net(x, y, w, h, label, o = {}) {
  const { a = 1, c = C.panel, t = C.soft, edge, size = 32, r = 24 } = o;
  at(a, () => {
    g.fillStyle = c;
    rr(x, y, w, h, r);
    g.fill();
    if (edge) {
      g.strokeStyle = edge;
      g.lineWidth = 6;
      rr(x, y, w, h, r);
      g.stroke();
    }
    if (label) txt(label, x + 30, y + 48, size, { c: t });
  });
}
const frameLine = (x, y, w, h, r, c, lw, dash, off = 0) => {
  g.save();
  g.strokeStyle = c;
  g.lineWidth = lw;
  g.lineCap = 'round';
  if (dash) {
    g.setLineDash(dash);
    g.lineDashOffset = off;
  }
  rr(x, y, w, h, r);
  g.stroke();
  g.restore();
};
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
// a route table: rows of [destination, target, alpha]
function table(x, y, w, rows, a = 1) {
  at(a, () => {
    g.fillStyle = 'rgba(21,9,48,.6)';
    rr(x, y, w, 30 + rows.length * 52, 14);
    g.fill();
    rows.forEach(([d, t, k = 1], i) =>
      at(k, () => {
        const yy = y + 52 + i * 52;
        if (!t) return txt(d, x + 24, yy, 30, { c: C.lilac });
        txt(d, x + 24, yy, 29, { f: M });
        line(
          [
            [x + 246, yy - 10],
            [x + 276, yy - 10],
          ],
          C.white,
          4,
        );
        head(x + 280, yy - 10, 9, 0, C.white);
        txt(t, x + 308, yy, 30, { w: 700 });
      }),
    );
  });
}
// dots travelling along a line; age = seconds since they started
function flow(p, age, o = {}) {
  const { v = 330, gap = 84, c = C.white, r = 9, a = 1, wire = C.line, wob = 0 } = o;
  if (a <= 0) return;
  const seg = p.slice(1).map((q, i) => Math.hypot(q[0] - p[i][0], q[1] - p[i][1])),
    len = seg.reduce((x, y) => x + y, 0);
  at(a, () => {
    if (wire) line(p, wire, 4);
    if (age <= 0) return;
    const n0 = Math.max(0, Math.ceil((v * age - len) / gap));
    let n = n0;
    for (let d = v * age - n0 * gap; d >= 0; d -= gap, n++) {
      let q = d + (wob ? Math.sin(n * 2.3 + age * 1.7) * wob : 0);
      if (q > len || q < 0) continue;
      let i = 0;
      while (i < seg.length - 1 && q > seg[i]) {
        q -= seg[i];
        i++;
      }
      const k = q / seg[i];
      dot(lerp(p[i][0], p[i + 1][0], k), lerp(p[i][1], p[i + 1][1], k), r, c);
    }
  });
}
// dots that hit a closed wall and fall
const knock = (x0, x1, y, age, c, a = 1) => {
  if (age <= 0) return;
  at(a, () => {
    for (let i = 0; i < 3; i++) {
      const p = (age * 0.42 + i / 3) % 1,
        k = clamp((p - 0.7) / 0.3),
        d = Math.sign(x1 - x0);
      at((1 - k) * clamp(p * 8) * (age * 0.42 + i / 3 > 1 || i === 2 || age > i * 0.8 ? 1 : 0), () =>
        dot(p < 0.7 ? lerp(x0, x1, p / 0.7) : x1 - d * 110 * k, y + 130 * k * k, 11, c),
      );
    }
  });
};
const tick = (x, y, s, a) =>
  box(x, y, s, a, () => {
    dot(0, 0, 26, C.white);
    line(
      [
        [-11, 1],
        [-3, 10],
        [12, -9],
      ],
      C.key,
      7,
    );
  });
const cross = (x, y, s, a) =>
  box(x, y, s, a, () => {
    dot(0, 0, 26, C.hot);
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
  });

// ---------- scenes: s = seconds into the chapter, K(i,delay,len) = eased 0..1 from the start of line i, F(i,f,len) = the same from fraction f of line i ----------
const scenes = {
  intro(s, K, L, F) {
    const m = K(1, 0, 1),
      n = K(2, 0, 0.8),
      ty = lerp(560, 290, m),
      ts = lerp(180, 104, m);
    txt('Amazon VPC', 960, ty, ts, { f: D, w: 800, al: 'center', a: K(0, 0, 0.8) * (1 - n) });
    txt('in three minutes', 960, ty + ts * 0.52, lerp(62, 46, m), {
      al: 'center',
      w: 500,
      c: C.lilac,
      a: K(0, 0.4, 0.8) * (1 - n),
    });
    at(m * (1 - n), () => {
      shop(420, 660, 1.2);
      [860, 1130, 1400].forEach((x, i) => {
        const k = K(1, 0.3 + i * 0.2, 0.6);
        server(x, 672, 1.05 * back(k), { a: k, load: 0.3 + i * 0.1 });
      });
      const q = K(1, 2, 1.9);
      if (q > 0) frameLine(690, 520, 900, 300, 30, C.lilac, 8, [2350 * q, 2500]);
      txt('a network', 1140, 566, 34, { al: 'center', c: C.lilac, a: K(1, 3.4, 0.5) });
    });
    const f = [0.6, 0.72, 0.82, 0.92],
      N = [
        ['Walls', 'VPC, subnets'],
        ['Doors', 'gateways'],
        ['Guards', 'network ACL, security group'],
        ['Roads', 'peering, VPN, Direct Connect'],
      ];
    N.forEach(([a1, b1], i) => {
      const x = 300 + i * 440,
        q = K(2, 0.35 + i * 0.14, 0.5),
        k = F(2, f[i], 0.45);
      at(q * (1 - k), () => frameLine(x - 140, 340, 280, 280, 140, C.line, 5, [16, 14]));
      box(x, 480, back(k), k, () => {
        dot(0, 0, 140, C.panel2);
        if (i === 0) {
          g.strokeStyle = C.white;
          g.lineWidth = 12;
          rr(-72, -64, 144, 128, 14);
          g.stroke();
          line(
            [
              [0, -64],
              [0, 64],
            ],
            C.white,
            10,
          );
          line(
            [
              [-72, 0],
              [72, 0],
            ],
            C.white,
            10,
          );
        }
        if (i === 1) gate(0, 0, 1.3);
        if (i === 2) shield(0, 0, 1.25);
        if (i === 3) {
          g.fillStyle = C.white;
          g.beginPath();
          g.moveTo(-24, -78);
          g.lineTo(24, -78);
          g.lineTo(78, 78);
          g.lineTo(-78, 78);
          g.closePath();
          g.fill();
          line(
            [
              [0, -58],
              [0, 72],
            ],
            C.panel2,
            11,
            [26, 24],
          );
        }
      });
      txt(a1, x, 700, 54, { f: D, w: 800, al: 'center', a: k });
      txt(b1, x, 752, 30, { al: 'center', w: 500, c: C.soft, a: k });
    });
  },

  vpc(s, K, L, F) {
    const z = K(1, 0, 0.9),
      cut = K(2, 0, 0.9),
      vx = lerp(640, 210, z),
      vy = lerp(330, 262, z),
      vw = lerp(640, 1500, z),
      vh = lerp(400, 578, z),
      alone = F(0, 0.72, 0.6);
    at(K(0, -0.3, 0.6), () => {
      frameLine(110, 178, 1700, 704, 30, C.line, 5, [4, 14]);
      txt('AWS Region', 150, 232, 34, { c: C.soft });
    });
    [
      [170, 290, 390, 230],
      [170, 570, 390, 250],
      [1360, 290, 390, 230],
      [1360, 570, 390, 250],
    ].forEach(([x, y, w, h], i) => {
      const k = K(0, 0.1 + i * 0.14, 0.5) * (1 - z) * (1 - 0.55 * alone);
      net(x, y, w, h, 'another customer', { a: k, size: 30 });
      server(x + w / 2, y + h / 2 + 24, 0.85, { a: k, on: 0 });
    });
    net(vx, vy, vw, vh, 'Your VPC', { a: K(0, 0.8, 0.7), edge: C.white, size: 38, t: C.white });
    at((1 - z) * K(0, 1.2, 0.6), () => {
      server(960, 500, 1.25);
      server(960, 625, 1.25);
    });
    lock(vx + vw - 56, vy + 42, 0.6, { a: alone });
    const ca = K(1, 0.3, 0.5) * (1 - cut);
    if (ca > 0) {
      const cols = 30,
        rows = 9,
        x0 = vx + 34,
        y0 = vy + 84,
        cw = (vw - 68) / cols,
        ch = (vh - 116) / rows,
        q = clamp((s - L[1].start - 0.5) / 1.1);
      for (let r = 0; r < rows; r++)
        for (let c = 0; c < cols; c++)
          at(ca * clamp((q * 1.7 - (r / rows + c / cols) * 0.42) * 4), () => {
            g.fillStyle = C.panel2;
            rr(x0 + c * cw + 3, y0 + r * ch + 3, cw - 6, ch - 6, 5);
            g.fill();
          });
      pill('10.0.0.0/16', 960, 530, { f: M, size: 88, a: ca * K(1, 0.7, 0.5) });
      pill('65,536 addresses', 960, 656, { size: 40, bg: C.bg, c: C.white, a: ca * K(1, 1.1, 0.5) });
    }
    [0, 1].forEach((q) => {
      const x = 244 + q * 724,
        w = 708,
        k = F(2, 0.42 + q * 0.12, 0.6),
        on = K(2, 0.3 + q * 0.25, 0.6);
      at(k, () => {
        frameLine(x, 338, w, 482, 20, C.soft, 4, [14, 12]);
        txt('Availability Zone ' + 'AB'[q], x + 24, 382, 30, { c: C.soft });
      });
      [
        ['Public subnet', C.pub, C.pubT, 1],
        ['Private subnet', C.priv, C.privT, 2],
      ].forEach(([n, c, t, i], j) => {
        const kk = K(2, 0.2 + q * 0.22 + j * 0.35, 0.6),
          y = lerp(410, 404, kk) + j * 206;
        net(x + 20, y, w - 40, 194, n, { a: kk, c, t });
        txt(`10.0.${i + q * 10}.0/24`, x + w - 46, y + 48, 30, { al: 'right', f: M, c: t, a: kk });
        if (j) database(x + w / 2, y + 116, 0.62, { a: kk });
        else server(x + w / 2, y + 118, 0.95, { a: kk });
      });
    });
  },

  routes(s, K, L, F) {
    const ig = F(1, 0.13, 0.5),
      rt = F(1, 0.33, 0.5),
      pb = F(1, 0.5, 0.7),
      fl = lerp(L[1].start, L[1].end, 0.7),
      pv = F(2, 0.12, 0.6),
      nt = F(3, 0.38, 0.5),
      ng = lerp(L[3].start, L[3].end, 0.55),
      t0 = 1 - K(1, 0, 0.4),
      a = K(0, -0.35, 0.6);
    net(500, 190, 1340, 690, '', { edge: C.white, a });
    txt('Your VPC', 540, 240, 34, { a });
    net(600, 264, 1200, 276, '', { c: C.priv, a });
    net(600, 264, 1200, 276, '', { c: C.pub, a: a * pb });
    net(600, 576, 1200, 276, '', { c: C.priv, a });
    txt('Subnet 1', 1200, 318, 34, { c: C.privT, a: a * (1 - pb) });
    txt('Public subnet', 1200, 318, 34, { c: C.pubT, a: pb, w: 700 });
    txt('Subnet 2', 1200, 630, 34, { c: C.privT, a: a * (1 - pv) });
    txt('Private subnet', 1200, 630, 34, { c: C.privT, a: pv, w: 700 });
    table(
      1200,
      346,
      576,
      [
        ['10.0.0.0/16', 'local'],
        ['0.0.0.0/0', 'internet gateway', rt],
      ],
      a,
    );
    table(
      1200,
      658,
      576,
      [
        ['10.0.0.0/16', 'local'],
        ...(nt > 0 ? [['0.0.0.0/0', 'NAT gateway', nt]] : [['no route to the internet', 0, F(2, 0.42, 0.5)]]),
      ],
      a,
    );
    cloud(230, 405, 1.35, { a });
    for (let i = 0; i < 3; i++) person(160 + i * 70, 566, 1.15, i === 1 ? C.lilac : C.white, a);
    knock(400, 486, 388, s - 0.5, C.white, t0 * a);
    knock(690, 514, 432, s - 0.9, C.lilac, t0 * a);
    if (s > fl)
      flow(
        [
          [395, 405],
          [500, 405],
          [715, 405],
        ],
        s - fl,
        {},
      );
    if (nt > 0) {
      flow(
        [
          [1070, 700],
          [1070, 484],
        ],
        s - ng,
        { c: C.lilac, a: nt },
      );
      flow(
        [
          [1070, 336],
          [1070, 298],
          [590, 298],
          [590, 405],
          [395, 405],
        ],
        s - ng - 0.6,
        { c: C.lilac, a: nt },
      );
    }
    server(815, 405, 1.08, { a, label: 'web server' });
    database(880, 700, 0.95, { a, label: 'database' });
    if (nt > 0)
      line(
        [
          [960, 700],
          [1070, 700],
        ],
        C.line,
        4,
      );
    nat(1070, 405, 1.08 * back(nt), { a: nt });
    gate(500, 405, 1.05 * back(ig), { a: ig });
    pill('internet gateway', 500, 520, { a: ig * (1 - F(1, 0.62, 0.4)), size: 32 });
    pill('NAT gateway', 1070, 522, { a: nt * (1 - F(3, 0.8, 0.4)), size: 32 });
    const st = K(2, 0.2, 0.6);
    if (st > 0) {
      person(230, 790, 1.7, C.hot, st);
      knock(300, 486, 768, s - L[2].start - 0.4, C.hot, st);
    }
  },

  security(s, K, L, F) {
    const a = K(0, -0.35, 0.6),
      na = F(0, 0.34, 0.4),
      sg = F(0, 0.72, 0.4),
      y1 = 440,
      y2 = 606,
      y3 = 780,
      tm = (i, f) => lerp(L[i].start, L[i].end, f),
      run = (p, a0, b0) => along(p, io(clamp((s - a0) / (b0 - a0)))),
      late = K(3, 0, 0.5);
    net(800, 232, 1040, 640, '', { c: C.pub, a });
    txt('Public subnet', 1808, 286, 34, { al: 'right', c: C.pubT, a });
    line(
      [
        [270, y1],
        [1330, y1],
      ],
      C.line,
      4,
    );
    line(
      [
        [270, y2],
        [1330, y2],
      ],
      C.line,
      4,
    );
    at(sg, () => {
      g.fillStyle = 'rgba(21,9,48,.35)';
      rr(1330, 356, 420, 330, 26);
      g.fill();
      frameLine(1330, 356, 420, 330, 26, C.white, 8);
    });
    at(na, () =>
      line(
        [
          [800, 250],
          [800, 854],
        ],
        C.white,
        12,
      ),
    );
    pill('network ACL', 800, 232, { a: na, size: 38 });
    pill('security group', 1540, 356, { a: sg, size: 38 });
    server(1540, 522, 1.5, { a });
    person(180, 540, 2.1, C.white, a);
    txt('customer', 180, 640, 30, { al: 'center', c: C.soft, a });
    // the request goes in
    if (s < L[1].start) {
      let p = run(
        [
          [280, y1],
          [740, y1],
        ],
        0.7,
        tm(0, 0.34),
      );
      if (s > tm(0, 0.5))
        p = run(
          [
            [740, y1],
            [1270, y1],
          ],
          tm(0, 0.5),
          tm(0, 0.7),
        );
      if (s > tm(0, 0.86))
        p = run(
          [
            [1270, y1],
            [1420, y1],
          ],
          tm(0, 0.86),
          tm(0, 0.96),
        );
      mail(p[0], p[1], 1.15, { a: s > tm(0, 0.96) ? 1 - clamp((s - tm(0, 0.96)) / 0.3) : K(0, 0.1, 0.3) });
    }
    const gone = 1 - K(1, 0, 0.4);
    tick(800, y1, 1.15, F(0, 0.42, 0.3) * gone);
    tick(1330, y1, 1.15, F(0, 0.8, 0.3) * gone);
    // the answer comes back
    const note = F(1, 0.1, 0.5);
    pill('remembers this customer', 1540, 760, { a: note * (1 - K(2, 0, 0.4)), size: 32, bg: C.lilac });
    tick(1330, y2, 1.15, F(1, 0.68, 0.3) * (1 - K(2, 0.2, 0.4)));
    if (s > tm(1, 0.45) && s < L[3].start) {
      let p = run(
        [
          [1420, y2],
          [1040, y2],
        ],
        tm(1, 0.45),
        tm(1, 0.95),
      );
      if (s > L[2].start)
        p = run(
          [
            [1040, y2],
            [862, y2],
          ],
          L[2].start,
          tm(2, 0.16),
        );
      if (s > tm(2, 0.2))
        p = run(
          [
            [862, y2],
            [930, y2],
          ],
          tm(2, 0.2),
          tm(2, 0.3),
        );
      if (s > tm(2, 0.8))
        p = run(
          [
            [930, y2],
            [290, y2],
          ],
          tm(2, 0.8),
          tm(2, 1.06),
        );
      mail(p[0], p[1], 1.15, { c: C.lilac, a: clamp((s - tm(1, 0.45)) / 0.3) * (1 - clamp((s - tm(2, 1.08)) / 0.2)) });
    }
    const rule = F(2, 0.5, 0.4);
    cross(800, y2, 1.25, F(2, 0.17, 0.25) * (1 - F(2, 0.7, 0.2)));
    tick(800, y2, 1.15, F(2, 0.72, 0.3));
    pill('answers: allow', 1030, 700, { a: rule * (1 - late), size: 34 });
    if (rule > 0)
      line(
        [
          [812, 628],
          [880, 676],
        ],
        C.white,
        5 * rule * (1 - late) + 0.01,
      );
    if (late > 0) {
      person(180, 806, 1.9, C.hot, late);
      line(
        [
          [270, y3],
          [760, y3],
        ],
        C.line,
        4,
      );
      const p = run(
        [
          [270, y3],
          [742, y3],
        ],
        tm(3, 0.1),
        tm(3, 0.6),
      );
      mail(p[0], p[1], 1.15, { c: C.hot, e: '#fff', a: late });
      cross(800, y3, 1.25, F(3, 0.6, 0.25));
      pill('198.51.100.9: deny', 1062, y3, { a: F(3, 0.42, 0.4), bg: C.hot, c: '#2a0d02', size: 36 });
    }
  },

  logs(s, K, L, F) {
    const a = K(0, 0, 0.7),
      R = [
        ['203.0.113.25', '10.0.1.10', '443', 1],
        ['10.0.1.10', '10.0.2.30', '3306', 1],
        ['198.51.100.9', '10.0.1.10', '22', 0],
        ['198.51.100.9', '10.0.1.10', '3389', 0],
        ['10.0.2.30', '192.0.2.80', '443', 1],
      ],
      col = [
        [-660, 'who'],
        [-230, 'to whom'],
        [190, 'port'],
        [400, 'result'],
      ],
      mark = [
        [F(1, 0.1, 0.3) * (1 - F(1, 0.42, 0.3)), -684, 870],
        [F(1, 0.42, 0.3) * (1 - F(1, 0.6, 0.3)), 168, 196],
        [F(1, 0.6, 0.3), 376, 306],
      ];
    box(960, lerp(600, 532, a), 1, a, () => {
      g.fillStyle = C.shadow;
      rr(-690, -324, 1400, 680, 18);
      g.fill();
      g.fillStyle = C.white;
      rr(-702, -340, 1404, 680, 18);
      g.fill();
      g.fillStyle = C.shade;
      g.beginPath();
      g.roundRect(-702, -340, 1404, 92, [18, 18, 0, 0]);
      g.fill();
      mark.forEach(([k, x, w]) =>
        at(k * 0.55, () => {
          g.fillStyle = C.lilac;
          rr(x, -340, w, 680, 14);
          g.fill();
        }),
      );
      col.forEach(([x, n]) => txt(n, x, -280, 40, { c: C.bg, w: 700 }));
      R.forEach(([p, q, r, ok], i) => {
        const k = K(0, 0.9 + i * 0.3, 0.4),
          y = -162 + i * 106,
          c = ok ? C.bg : '#b83208';
        txt(p, -660, y, 44, { f: M, c, a: k });
        txt(q, -230, y, 44, { f: M, c, a: k });
        txt(r, 190, y, 44, { f: M, c, a: k });
        txt(ok ? 'accepted' : 'rejected', 462, y, 42, { w: 700, c, a: k });
        box(426, y - 15, 0.82, k, () => {
          dot(0, 0, 26, ok ? C.key : '#c93a0d');
          if (ok)
            line(
              [
                [-11, 1],
                [-3, 10],
                [12, -9],
              ],
              '#fff',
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
        if (i)
          at(k * 0.8, () =>
            line(
              [
                [-672, y - 68],
                [672, y - 68],
              ],
              C.shade,
              2,
            ),
          );
      });
    });
  },

  connect(s, K, L, F) {
    const q = K(1, 0, 0.9),
      o1 = 1 - K(2, 0, 0.6),
      hb = K(2, 0.1, 0.7),
      o2 = 1 - K(3, 0, 0.6),
      e = K(3, 0.1, 0.7),
      x = [lerp(520, 330, q), lerp(1400, 960, q), 1590],
      y = 470;
    if (o1 > 0)
      at(o1, () => {
        const w = 400,
          h = 320,
          lk = F(0, 0.42, 0.6);
        flow(
          [
            [x[0] + w / 2, y],
            [lerp(x[0] + w / 2, x[1] - w / 2, lk), y],
          ],
          lk < 1 ? 0 : s - lerp(L[0].start, L[0].end, 0.42) - 0.6,
          { a: K(0, 0, 0.5), v: 240 },
        );
        const l2 = F(1, 0.4, 0.6);
        if (l2 > 0)
          flow(
            [
              [x[1] + w / 2, y],
              [lerp(x[1] + w / 2, x[2] - w / 2, l2), y],
            ],
            l2 < 1 ? 0 : s - lerp(L[1].start, L[1].end, 0.4) - 0.6,
            { a: l2, v: 240 },
          );
        x.forEach((X, i) => {
          const k = i === 2 ? q : K(0, -0.3 + i * 0.3, 0.6);
          net(X - w / 2, y - h / 2, w, h, 'VPC ' + (i + 1), { a: k, edge: C.white, t: C.white, size: 36 });
          server(X, y + 30, 1.35, { a: k });
        });
        pill('peering', (x[0] + x[1]) / 2, y - 62, { a: lk, size: 34 });
        pill('peering', (x[1] + x[2]) / 2, y - 62, { a: l2, size: 34 });
        // the refused trip from 1 to 3
        const ar = F(1, 0.68, 0.8);
        if (ar > 0) {
          const X = (k) => lerp(330, 1590, k),
            Y = (k) => 640 + Math.sin(k * Math.PI) * 130,
            P = [];
          for (let i = 0; i <= 40 * ar; i++) P.push([X(i / 40), Y(i / 40)]);
          line(P, C.hot, 6, [20, 16]);
          cross(960, 770, 1.9, F(1, 0.86, 0.3));
          txt('no road from 1 to 3', 960, 862, 36, { al: 'center', w: 700, c: '#ff9a78', a: F(1, 0.8, 0.4) });
        }
      });
    if (hb > 0 && o2 > 0)
      at(o2, () => {
        const N = 8;
        for (let i = 0; i < N; i++) {
          const r = ((i + 0.5) / N) * TAU,
            X = 960 + Math.cos(r) * 650,
            Y = 520 + Math.sin(r) * 262,
            k = K(2, 0.2 + i * 0.12, 0.5);
          flow(
            i % 2
              ? [
                  [X, Y],
                  [960, 520],
                ]
              : [
                  [960, 520],
                  [X, Y],
                ],
            s - L[2].start - 1.3 - i * 0.09,
            { a: k, v: 260, gap: 96 },
          );
          net(X - 105, Y - 68, 210, 136, '', { a: k, edge: C.white, r: 18 });
          server(X, Y, 0.72, { a: k });
        }
        hub(960, 520, 1.15 * back(hb), { a: hb });
        pill('transit gateway', 960, 652, { a: F(2, 0.5, 0.4), size: 32 });
      });
    if (e > 0)
      at(e, () => {
        net(150, 206, 1010, 660, 'Your VPC', { edge: C.white, t: C.white, size: 36 });
        net(214, 300, 880, 510, 'Private subnet', { c: C.priv, t: C.privT });
        server(560, 560, 1.6);
        const k = F(3, 0.12, 0.5);
        flow(
          [
            [735, 560],
            [1160, 560],
            [1440, 560],
          ],
          s - lerp(L[3].start, L[3].end, 0.4),
          { v: 300 },
        );
        gate(1160, 560, 1.25 * back(k), { a: k });
        pill('VPC endpoint', 1160, 686, { a: k, size: 36 });
        bucket(1570, 550, 1.75, { label: 'Amazon S3', a: F(3, 0.3, 0.5) });
        const n = F(3, 0.62, 0.5);
        at(n, () =>
          line(
            [
              [1160, 268],
              [1455, 268],
            ],
            C.line,
            4,
            [14, 14],
          ),
        );
        cloud(1570, 268, 0.85, { a: n * 0.55 });
        cross(1310, 268, 1.3, n);
      });
  },

  hybrid(s, K, L, F) {
    const a = K(0, -0.3, 0.6),
      v = K(1, 0.1, 0.8),
      d = K(2, 0.1, 0.8),
      p = K(3, 0.1, 0.6),
      y1 = 370,
      y2 = 720;
    office(250, 540, 1.55, { a, label: 'your office' });
    net(1430, 230, 400, 620, 'Your VPC', { a, edge: C.white, t: C.white, size: 36 });
    server(1630, y1 + 30, 1.3, { a });
    server(1630, y2 - 40, 1.3, { a });
    if (v > 0)
      at(v, () => {
        cloud(910, y1 - 6, 2.3, { label: '', c: '#5a43a8' });
        txt('Internet', 910, y1 - 88, 38, { al: 'center', c: C.soft, w: 700 });
        const X = lerp(398, 1430, F(1, 0.2, 0.9));
        line(
          [
            [398, y1 + 40],
            [X, y1 + 40],
          ],
          C.lilac,
          50,
        );
        line(
          [
            [398, y1 + 40],
            [X, y1 + 40],
          ],
          C.panel2,
          34,
        );
        if (X > 1425)
          flow(
            [
              [404, y1 + 40],
              [1426, y1 + 40],
            ],
            s - lerp(L[1].start, L[1].end, 0.2) - 0.9,
            { wire: 0, v: 250, gap: 92, wob: 30 },
          );
        lock(910, y1 + 34, 1.05, { a: F(1, 0.34, 0.4) * (1 - p) });
        pill('VPN: encrypted, ready in minutes', 910, y1 + 140, { a: F(1, 0.62, 0.5) * (1 - p), size: 34 });
      });
    if (d > 0)
      at(d, () => {
        const X = lerp(398, 1430, F(2, 0.04, 0.9));
        line(
          [
            [398, y2],
            [X, y2],
          ],
          C.white,
          20,
        );
        line(
          [
            [398, y2],
            [X, y2],
          ],
          C.key,
          8,
        );
        if (X > 1425)
          flow(
            [
              [404, y2],
              [1426, y2],
            ],
            s - lerp(L[2].start, L[2].end, 0.04) - 0.9,
            { wire: 0, v: 430, gap: 92, r: 11 },
          );
        pill('Direct Connect: private, steady speed, takes weeks', 910, y2 + 86, {
          a: F(2, 0.3, 0.5) * (1 - p),
          size: 34,
        });
      });
    if (p > 0)
      at(p, () => {
        [
          [y1 + 40, 'x7#Kq9 v2R!t', 'unreadable', 0],
          [y2, 'invoice 1042', 'readable', 1],
        ].forEach(([y, m, n, o], i) =>
          box(910, y + (i ? -2 : 0), 1, F(3, 0.1 + i * 0.3, 0.4), () => {
            g.fillStyle = C.shadow;
            rr(-262, -52, 540, 120, 18);
            g.fill();
            g.fillStyle = o ? '#ffd9cb' : C.white;
            rr(-270, -62, 540, 120, 18);
            g.fill();
            lock(-208, -2, 1, { open: o, c: o ? '#c93a0d' : C.key, k: '#fff' });
            txt(m, -150, 14, 48, { f: M, w: 700, c: C.bg });
            pill(n, 0, 104, { size: 32, bg: o ? C.hot : C.white, c: o ? '#2a0d02' : C.bg });
          }),
        );
      });
  },

  client(s, K, L, F) {
    const a = K(0, -0.3, 0.6),
      t = K(1, 0.1, 0.9),
      y = 520;
    g.save();
    g.globalAlpha *= a;
    line(
      [
        [90, 470],
        [270, 300],
        [450, 470],
      ],
      C.line,
      10,
    );
    line(
      [
        [120, 455],
        [120, 690],
        [420, 690],
        [420, 455],
      ],
      C.line,
      10,
    );
    g.restore();
    net(1190, 210, 640, 650, 'Your VPC', { a, edge: C.white, t: C.white, size: 36 });
    net(1300, 330, 480, 460, 'Private subnet', { a, c: C.priv, t: C.privT });
    cloud(800, 500, 2, { a, label: '', c: '#5a43a8' });
    txt('Internet', 800, 410, 38, { al: 'center', c: C.soft, w: 700, a });
    if (t <= 0) {
      const st = lerp(L[0].start, L[0].end, 0.5),
        p = along(
          [
            [400, y],
            [690, y],
          ],
          io(clamp((s - st) / 0.9)),
        );
      if (s > st) mail(p[0], p[1], 1.2);
      cross(790, y, 1.6, clamp((s - st - 0.9) / 0.25));
      txt('nobody here knows 10.0.2.30', 800, 800, 36, {
        al: 'center',
        w: 700,
        c: '#ff9a78',
        a: clamp((s - st - 1) / 0.3),
      });
    }
    if (t > 0) {
      const X = lerp(400, 1190, t);
      line(
        [
          [400, y],
          [X, y],
        ],
        C.lilac,
        54,
      );
      line(
        [
          [400, y],
          [X, y],
        ],
        C.panel2,
        38,
      );
      if (t >= 1)
        flow(
          [
            [404, y],
            [1190, y],
            [1400, y],
          ],
          s - L[1].start - 1,
          { wire: 0, v: 300, gap: 88 },
        );
      lock(800, y - 8, 1.1, { a: F(1, 0.2, 0.4) });
    }
    laptop(270, 560, 1.15, { a, on: 1 });
    txt('employee at home', 270, 752, 32, { al: 'center', c: C.soft, a });
    server(1540, y, 1.5, { a });
    txt('10.0.2.30', 1540, 640, 42, { al: 'center', f: M, w: 700, a });
    if (t > 0) {
      gate(1190, y, 1.15 * back(t), { a: t });
      pill('Client VPN', 1190, 656, { a: t, size: 36 });
      tick(1700, 430, 1.3, F(1, 0.72, 0.35));
    }
  },

  outro(s, K, L, F) {
    const w = F(0, 0.42, 0.6),
      sb = F(0, 0.72, 0.6),
      e = K(4, 0, 0.9),
      dr = F(1, 0.12, 0.5),
      dn = F(1, 0.6, 0.5),
      g1 = F(2, 0.22, 0.4),
      g2 = F(2, 0.62, 0.4),
      r = [F(3, 0.14, 0.6), F(3, 0.44, 0.6), F(3, 0.72, 0.6)],
      age = (i) => s - lerp(L[3].start, L[3].end, [0.14, 0.44, 0.72][i]) - 0.5;
    at(1 - e * 0.82, () => {
      const gh = (x, y, w, h, k, r = 24) =>
        at(K(0, -0.3, 0.6) * (1 - k), () => frameLine(x, y, w, h, r, C.line, 4, [14, 14]));
      gh(560, 196, 800, 680, w);
      gh(620, 266, 680, 270, sb);
      gh(620, 572, 680, 270, sb);
      gh(80, 320, 270, 170, dr, 80);
      gh(1540, 210, 300, 240, r[0]);
      gh(1580, 520, 220, 320, r[1], 10);
      gh(100, 610, 220, 160, r[2], 14);
      net(560, 196, 800, 680, 'Your VPC', { a: w, edge: C.white, t: C.white, size: 34 });
      net(620, 266, 680, 270, 'Public subnet', { a: sb, c: C.pub, t: C.pubT, size: 28 });
      net(620, 572, 680, 270, 'Private subnet', { a: sb, c: C.priv, t: C.privT, size: 28 });
      if (dr > 0) {
        cloud(210, 410, 1.25, { a: dr });
        flow(
          [
            [362, 418],
            [560, 418],
            [830, 418],
          ],
          s - L[1].start - 1,
          { a: dr },
        );
      }
      if (dn > 0) {
        flow(
          [
            [1010, 720],
            [1180, 720],
            [1180, 480],
          ],
          s - lerp(L[1].start, L[1].end, 0.6) - 0.5,
          { a: dn, c: C.lilac },
        );
        flow(
          [
            [1180, 350],
            [1180, 338],
            [618, 338],
            [618, 418],
            [362, 418],
          ],
          s - lerp(L[1].start, L[1].end, 0.6) - 1,
          { a: dn, c: C.lilac, wire: 0 },
        );
      }
      if (r[0] > 0)
        flow(
          [
            [1360, 330],
            [1540, 330],
          ],
          age(0),
          { a: r[0] },
        );
      if (r[1] > 0)
        flow(
          [
            [1360, 680],
            [1580, 680],
          ],
          age(1),
          { a: r[1] },
        );
      if (r[2] > 0)
        flow(
          [
            [330, 720],
            [560, 720],
          ],
          age(2),
          { a: r[2] },
        );
      server(940, 424, 1, { a: sb });
      database(940, 716, 0.85, { a: sb });
      gate(560, 418, 0.95 * back(dr), { a: dr });
      nat(1180, 418, 0.95 * back(dn), { a: dn });
      if (g1 > 0) {
        shield(690, 536, 0.62 * back(g1), { a: g1 });
        shield(690, 842, 0.62 * back(g1), { a: g1 });
      }
      if (g2 > 0)
        at(g2, () => {
          frameLine(820, 368, 240, 112, 20, C.white, 6);
          frameLine(852, 622, 176, 192, 20, C.white, 6);
        });
      if (r[0] > 0) {
        net(1540, 210, 300, 240, 'other VPC', { a: r[0], edge: C.white, size: 30 });
        server(1690, 350, 0.95, { a: r[0] });
      }
      office(1690, 680, 1.1, { a: r[1], label: 'office' });
      laptop(210, 700, 0.85, { a: r[2], label: 'laptop' });
    });
    txt('Amazon VPC', 960, 580, 170, { f: D, w: 800, al: 'center', a: e });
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
    F = (n, f, len = 0.6) => io(clamp((s - lerp(L[n].start, L[n].end, f)) / len)),
    fade = Math.min(clamp(s / 0.4), last ? 1 : clamp((c.len - s) / 0.35));
  at(fade, () => scenes[c.id](s, K, L, F));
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
        g.fillStyle = C.lilac;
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
