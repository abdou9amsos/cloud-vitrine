// Runs inside the page: measures the contrast of every text against what is painted behind it (WCAG AA).
export const measureContrast = () => {
  const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true }),
    rgba = (c) => {
      cv.clearRect(0, 0, 1, 1);
      cv.fillStyle = c;
      cv.fillRect(0, 0, 1, 1);
      const d = cv.getImageData(0, 0, 1, 1).data;
      return [d[0], d[1], d[2], d[3] / 255];
    },
    lum = (c) => {
      const f = c.slice(0, 3).map((v) => {
        v /= 255;
        return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2];
    },
    over = (a, b) => [0, 1, 2].map((i) => a[i] * a[3] + b[i] * (1 - a[3])).concat(1);
  const bad = [];
  let n = 0;
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) {
    const e = w.currentNode.parentElement;
    if (!w.currentNode.textContent.trim() || e.closest('script,style,svg,video') || !e.offsetParent) continue;
    const cs = getComputedStyle(e);
    let L = [],
      q = e,
      op = 1;
    while (q) {
      const c = rgba(getComputedStyle(q).backgroundColor);
      op *= +getComputedStyle(q).opacity;
      L.push(c);
      if (c[3] === 1) break;
      q = q.parentElement;
    }
    let bg = [255, 255, 255, 1];
    for (const c of L.reverse()) bg = over(c, bg);
    let fg = over(rgba(cs.color), bg);
    fg = over([fg[0], fg[1], fg[2], op], bg);
    const a = lum(fg),
      b = lum(bg),
      r = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05),
      big = parseFloat(cs.fontSize) >= 24 || (parseFloat(cs.fontSize) >= 18.66 && +cs.fontWeight >= 700);
    n++;
    if (r < (big ? 3 : 4.5) && !e.closest(':disabled'))
      bad.push([w.currentNode.textContent.trim().slice(0, 40), +r.toFixed(2), cs.fontSize]);
  }
  return { n, bad };
};
