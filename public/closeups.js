// Close-up "activity scenes": when Lax starts a task, the camera irises into one of these.
// All drawn in code at 256x144. `s` = { G, task, t, anx, mode, sinceComp }.
import { girl, headOnly, voiceSprite } from "./sprites.js";

const K = "#2b1b17", SKIN = "#f5c9a6", SKIN_D = "#e0a682";
let ctx;
const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
function ell(cx, cy, rx, ry, c) {
  ctx.fillStyle = c;
  for (let y = -ry; y <= ry; y++) {
    const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y / ry) ** 2)));
    ctx.fillRect(Math.round(cx - w), Math.round(cy + y), w * 2, 1);
  }
}
const oval = (cx, cy, rx, ry, fill, line = K) => { ell(cx, cy, rx + 1, ry + 1, line); ell(cx, cy, rx, ry, fill); };
const text = (str, x, y, c = K, size = 8, align = "left") => { ctx.fillStyle = c; ctx.font = `${size}px Silkscreen, monospace`; ctx.textAlign = align; ctx.fillText(str, Math.round(x), Math.round(y)); ctx.textAlign = "left"; };
const rand = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const line = (x0, y0, x1, y1, c, w = 1) => {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
  for (let i = 0; i <= n; i++) R(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, w, w, c);
};
const tiles = (c1, c2, size = 12, y0 = 0, y1 = 144) => { R(0, y0, 256, y1 - y0, c1); for (let x = 0; x < 256; x += size) R(x, y0, 1, y1 - y0, c2); for (let y = y0; y < y1; y += size) R(0, y, 256, 1, c2); };

function hand(x, y, mirror = false, sleeve = "#f4a9bd") {
  [10, 13, 13, 10].forEach((fh, i) => { const fx = x + 2 + i * 5; R(fx, y + 13 - fh, 5, fh + 3, K); R(fx + 1, y + 14 - fh, 3, fh + 2, SKIN); });
  R(x + 1, y + 13, 22, 16, K); R(x + 2, y + 13, 20, 15, SKIN); R(x + 2, y + 25, 20, 3, SKIN_D);
  const tx = mirror ? x - 5 : x + 20;
  R(tx, y + 16, 8, 8, K); R(tx + 1, y + 17, 6, 6, SKIN);
  R(x, y + 29, 24, 8, K); R(x + 1, y + 29, 22, 7, sleeve);
}

const handCache = new Map();
function handImg(mirror, sleeve) {
  const key = `${mirror}|${sleeve}`;
  if (!handCache.has(key)) {
    const c = document.createElement("canvas"); c.width = 34; c.height = 38;
    const prev = ctx; ctx = c.getContext("2d"); hand(5, 0, mirror, sleeve); ctx = prev;
    handCache.set(key, c);
  }
  return handCache.get(key);
}

function bigFace(x, y, scale, face, outfit) {
  const h = headOnly(face);
  const bw = 14 * scale;
  R(x + scale, y + 12 * scale, bw, 4 * scale, K);
  R(x + scale + 2, y + 12 * scale + 2, bw - 4, 4 * scale, outfit === "office" ? "#2f3a5e" : "#f4a9bd");
  if (outfit === "office") R(x + 5 * scale, y + 12 * scale + 2, 6 * scale, 4 * scale, "#f7f1e8");
  ctx.drawImage(h, Math.round(x), Math.round(y), 16 * scale, 13 * scale);
}

// the Voice: lurks in every close-up during the OCD moment, bigger when anxiety is high
function lurkingVoice(s) {
  if (!(s.mode === "exposure" || s.mode === "relief")) return;
  const a = s.anx / 100, sc = 2 + Math.round(a * 2);
  ctx.globalAlpha = 0.35 + 0.6 * a;
  const x = 252 - 16 * sc + Math.sin(s.t * 1.7) * 2, y = 28 + Math.sin(s.t * 2.5) * 3 + (1 - a) * 10;
  ctx.drawImage(voiceSprite(), Math.round(x), Math.round(y), 16 * sc, 12 * sc);
  ctx.globalAlpha = 1;
}

export const EMIT = {
  wake: [128, 70], brush: [128, 84], hands: [128, 96], skincare: [88, 74], outfit: [128, 90],
  socks: [128, 90], stove: [84, 50], mop: [128, 86], keys: [128, 60], door: [160, 80],
};

export function drawCloseup(c, id, s) {
  ctx = c;
  ctx.imageSmoothingEnabled = false;
  SCENES[id]?.(s);
  lurkingVoice(s);
}

const SCENES = {
  // ---------------- WAKE: the alarm ----------------
  wake(s) {
    const T = s.task ?? { p: 1 };
    R(0, 0, 256, 144, "#e9c9c6");
    for (let x = 0; x < 256; x += 12) R(x, 0, 6, 104, "#e3bfbc");
    ctx.fillStyle = "rgba(255,240,190,0.25)"; ctx.beginPath(); ctx.moveTo(150, 0); ctx.lineTo(256, 0); ctx.lineTo(256, 104); ctx.lineTo(210, 104); ctx.fill();
    R(0, 100, 256, 44, "#8a5a44"); R(0, 100, 256, 4, "#a8735a"); R(0, 104, 256, 2, "#6b4535");
    // lamp
    R(26, 50, 34, 22, K); R(28, 52, 30, 18, "#f2c56b"); R(40, 72, 6, 28, "#6b4535"); R(32, 96, 22, 5, "#6b4535");
    // phone
    R(188, 92, 36, 10, K); R(190, 93, 32, 8, "#3a4152"); R(192, 94, 18, 6, "#7fc4d8");
    const ringing = T.p < 1;
    const sh = ringing ? Math.round(Math.sin(s.t * 60) * 2) : 0;
    const cx = 128 + sh;
    // bells + hammer
    oval(cx - 18, 52, 9, 7, "#c8483a"); oval(cx + 18, 52, 9, 7, "#c8483a");
    R(cx - 2, 42, 4, 10, K);
    // body
    oval(cx, 76, 26, 23, "#c8483a"); oval(cx, 76, 19, 17, "#f6e7d0");
    R(cx - 1, 61, 2, 3, K); R(cx - 1, 89, 2, 3, K); R(cx - 17, 75, 3, 2, K); R(cx + 15, 75, 3, 2, K);
    line(cx, 76, cx, 87, K, 2); line(cx, 76, cx - 7, 82, "#7a1f2b", 2);
    R(cx - 20, 97, 5, 6, K); R(cx + 15, 97, 5, 6, K);
    if (ringing) {
      for (const [dx, dy] of [[-34, 40], [34, 40], [-38, 56], [38, 56]]) R(cx + dx + (s.t * 20 % 2 > 1 ? 1 : -1), dy, dx < 0 ? -6 : 6, 2, K);
      if (Math.floor(s.t * 4) % 2) { text("BEEP!", cx - 70, 40, "#7a1f2b", 10); text("BEEP!", cx + 40, 36, "#7a1f2b", 10); }
    } else {
      hand(cx - 12, 30, false);
      text("7:30", cx, 124, "#f6e7d0", 10, "center");
    }
  },

  // ---------------- BRUSH: the mirror ----------------
  brush(s) {
    const T = s.task ?? { p: 1, l: 6, r: 6, n: 6, last: null };
    tiles("#cfe7e1", "#b5d6ce", 10);
    R(52, 6, 152, 110, "#9c6b52"); R(56, 10, 144, 102, "#dff3f6");
    ctx.fillStyle = "rgba(181,214,206,0.5)"; for (let x = 56; x < 200; x += 10) ctx.fillRect(x, 10, 1, 102);
    const face = s.anx > 60 ? "worry" : "open";
    bigFace(80, 22, 6, face, s.G.outfit);
    R(64, 16, 10, 3, "#ffffff"); R(64, 21, 5, 3, "#ffffff");
    // foam around mouth
    const foam = Math.floor(T.p * 9) + (s.sinceComp < 1.5 ? 6 : 0);
    for (let i = 0; i < foam; i++) ell(122 + rand(i) * 20, 84 + rand(i + 9) * 8, 2 + Math.round(rand(i + 3) * 2), 2, "#ffffff");
    // toothbrush
    const target = T.last === "left" ? 114 : T.last === "right" ? 142 : 128;
    s.G.brushX = (s.G.brushX ?? 128) + (target - (s.G.brushX ?? 128)) * 0.35;
    const bx = Math.round(s.G.brushX) + (s.sinceComp < 1.5 ? Math.round(Math.sin(s.t * 30) * 10) : 0);
    R(bx - 6, 82, 12, 7, K); R(bx - 5, 83, 10, 3, "#ffffff"); R(bx - 5, 86, 10, 2, "#7fc4d8");
    R(bx + 6, 84, 70, 4, K); R(bx + 6, 85, 70, 2, "#7fc4d8"); R(bx + 40, 85, 20, 2, "#5ea8bd");
    // tally marks on the mirror (fogged)
    text("L", 62, 106, "#7a8f8b"); for (let i = 0; i < T.l; i++) R(70 + i * 3, 99, 1, 7, "#7a8f8b");
    text("R", 168, 106, "#7a8f8b"); for (let i = 0; i < T.r; i++) R(176 + i * 3, 99, 1, 7, "#7a8f8b");
    if (s.mode === "exposure" && s.anx > 35) { // the voice insists there was one extra stroke
      ctx.globalAlpha = Math.min(1, s.anx / 80) * (0.5 + 0.5 * Math.sin(s.t * 8));
      R(70 + T.l * 3, 99, 1, 7, "#c8483a"); text("?", 74 + T.l * 3, 106, "#c8483a");
      ctx.globalAlpha = 1;
    }
    // counter + cup
    R(0, 116, 256, 28, "#f7f7f5"); R(0, 116, 256, 3, "#dcdcd8");
    R(20, 96, 16, 20, K); R(21, 97, 14, 18, "#7fc4d8"); R(26, 86, 2, 12, "#f29a9a"); R(30, 88, 2, 10, "#f2c56b");
    R(220, 104, 26, 10, K); R(221, 105, 24, 8, "#ffffff"); R(240, 105, 6, 8, "#c8483a");
  },

  // ---------------- HANDS: the basin ----------------
  hands(s) {
    const T = s.task ?? { p: 1 };
    tiles("#cfe7e1", "#b5d6ce", 10, 0, 92);
    R(60, 0, 136, 22, "#9c6b52"); R(64, 0, 128, 18, "#dff3f6");
    R(0, 88, 256, 56, "#e8ecef"); R(0, 88, 256, 3, "#ffffff");
    oval(128, 116, 86, 24, "#f7f7f5"); ell(128, 118, 74, 18, "#dcdcd8"); ell(128, 120, 66, 14, "#e9eef0"); ell(128, 122, 4, 2, "#8a9096");
    // tap
    R(118, 60, 20, 30, K); R(120, 62, 16, 28, "#b9c1c8"); R(122, 62, 3, 26, "#e4e9ed");
    R(122, 52, 12, 10, K); R(124, 53, 8, 8, "#b9c1c8");
    R(110, 50, 36, 5, K); R(112, 51, 32, 3, "#d0d6db");
    R(124, 88, 8, 6, K); R(125, 88, 6, 5, "#b9c1c8");
    const running = (s.mode === "task" && s.G.holdE) || s.sinceComp < 1.6;
    if (running) { R(126, 94, 4, 22, "#7fc4d8"); for (let y = 94; y < 116; y += 4) R(127, y + ((s.t * 40) % 4), 1, 2, "#e6f6ff"); }
    // handwash pump
    R(36, 52, 26, 40, K); R(38, 54, 22, 36, "#f4a9bd"); R(41, 64, 16, 14, "#fff6f2"); ell(49, 71, 4, 4, "#f29a9a");
    R(44, 44, 10, 10, K); R(45, 45, 8, 9, "#ffffff"); R(40, 38, 22, 6, K); R(41, 39, 20, 4, "#ffffff"); R(58, 40, 10, 3, K);
    // towel
    R(206, 30, 30, 3, "#a8b0b8"); R(208, 33, 26, 52, K); R(209, 33, 24, 51, "#f4a9bd"); R(209, 76, 24, 4, "#d97a93");
    // hands rubbing
    const rub = (s.mode === "task" && s.G.holdE) || s.sinceComp < 1.6 ? Math.round(Math.sin(s.t * 26) * 5) : 0;
    const sleeve = s.G.outfit === "office" ? "#2f3a5e" : "#f4a9bd";
    ctx.drawImage(handImg(false, sleeve), 52 + rub, 66, 68, 76); ctx.drawImage(handImg(true, sleeve), 136 - rub, 66, 68, 76);
    // foam
    const foam = Math.floor(T.p * 16) + (s.sinceComp < 1.6 ? 10 : 0);
    for (let i = 0; i < foam; i++) oval(74 + rand(i) * 108, 74 + rand(i + 5) * 40, 2 + Math.round(rand(i + 2) * 3), 2 + Math.round(rand(i + 2) * 2), "#ffffff", "#cfe0ea");
    // germs: the contamination fear, drawn on her hands
    if (s.mode === "exposure" || s.mode === "relief") {
      const n = Math.floor(s.anx / 7);
      for (let i = 0; i < n; i++) {
        const gx = 72 + rand(i + 40) * 112 + Math.sin(s.t * 3 + i) * 2, gy = 70 + rand(i + 70) * 46;
        R(gx - 1, gy - 1, 7, 6, "#2d5a1f"); R(gx, gy, 5, 4, "#7ac74f"); R(gx + 1, gy + 1, 1, 1, K); R(gx + 3, gy + 1, 1, 1, K); R(gx - 2, gy + 4, 1, 2, "#2d5a1f"); R(gx + 6, gy + 4, 1, 2, "#2d5a1f");
      }
    }
  },

  // ---------------- SKINCARE: the vanity ----------------
  skincare(s) {
    const T = s.task ?? { p: 1, step: 3, items: [["Cleanser", "#f29a9a"], ["Toner", "#7fc4d8"], ["Moisturiser", "#f6e7d0"]], msg: "" };
    R(0, 0, 256, 144, "#f2d5cf");
    for (let y = 0; y < 144; y += 8) R(0, y, 256, 1, "#ebc6bf");
    oval(88, 66, 62, 60, "#9c6b52"); ell(88, 66, 56, 54, "#e8f4f6");
    bigFace(40, 24, 6, s.anx > 60 ? "worry" : "open", s.G.outfit);
    // product on cheeks
    for (let i = 0; i < T.step; i++) {
      ctx.globalAlpha = 0.55; ell(62, 80, 7 - i, 5 - i, T.items[i][1]); ell(114, 80, 7 - i, 5 - i, T.items[i][1]); ctx.globalAlpha = 1;
    }
    if (T.step >= 3) for (let i = 0; i < 6; i++) if (Math.floor(s.t * 3 + i) % 3 === 0) R(50 + rand(i) * 76, 40 + rand(i + 4) * 50, 2, 2, "#ffffff");
    if ((s.mode === "exposure" || s.mode === "relief") && s.anx > 30) { // "this cheek feels different"
      ctx.globalAlpha = (s.anx / 100) * (0.4 + 0.4 * Math.sin(s.t * 6)); ell(114, 80, 10, 7, "#c8483a"); ctx.globalAlpha = 1;
      text("?", 128, 74, "#c8483a", 10);
    }
    if (T.msg) { ctx.globalAlpha = 0.25; R(0, 0, 256, 144, "#c8483a"); ctx.globalAlpha = 1; }
    // shelf + bottles
    R(156, 100, 96, 6, "#6b4535"); R(156, 106, 96, 3, "#4a2f24");
    const bob = (i) => (i === T.step && s.mode === "task" ? Math.round(Math.sin(s.t * 6) * 2) - 2 : 0);
    let y0 = bob(0); R(164, 60 + y0, 20, 40, K); R(166, 62 + y0, 16, 37, "#f29a9a"); R(168, 70 + y0, 12, 12, "#fff6f2"); R(168, 54 + y0, 12, 7, K); R(169, 55 + y0, 10, 6, "#ffffff");
    y0 = bob(1); R(192, 56 + y0, 20, 44, K); R(194, 58 + y0, 16, 41, "#7fc4d8"); R(196, 68 + y0, 12, 14, "#e6f6ff"); R(198, 48 + y0, 8, 9, K); R(199, 49 + y0, 6, 8, "#2f3a5e");
    y0 = bob(2); R(218, 76 + y0, 30, 24, K); R(220, 78 + y0, 26, 21, "#f6e7d0"); R(218, 70 + y0, 30, 8, K); R(220, 71 + y0, 26, 6, "#c97b8e");
    ["1", "2", "3"].forEach((n, i) => {
      const x = [174, 202, 233][i];
      R(x - 6, 112, 12, 12, K); R(x - 5, 113, 10, 9, i < T.step ? "#6fbf8e" : "#f6e7d0"); text(n, x, 121, K, 8, "center");
    });
  },

  // ---------------- OUTFIT: the wardrobe ----------------
  outfit(s) {
    const T = s.task ?? { p: 1 };
    R(0, 0, 256, 144, "#e9c9c6");
    for (let x = 0; x < 256; x += 12) R(x, 0, 6, 144, "#e3bfbc");
    R(0, 132, 256, 12, "#9c6b4e");
    R(36, 6, 184, 130, K); R(40, 10, 176, 124, "#6b4535"); R(46, 16, 164, 114, "#3b2622");
    R(14, 8, 26, 126, K); R(16, 10, 22, 122, "#8a5a44"); R(216, 8, 26, 126, K); R(218, 10, 22, 122, "#8a5a44");
    R(32, 66, 3, 10, "#f2c56b"); R(221, 66, 3, 10, "#f2c56b");
    R(50, 26, 156, 3, "#a8b0b8");
    const dressed = s.G.outfit === "office";
    const hang = (x, w, h, c, c2) => { R(x + w / 2 - 1, 22, 2, 6, "#a8b0b8"); R(x, 29, w, 3, "#a8b0b8"); R(x, 32, w, h, K); R(x + 1, 32, w - 2, h - 1, c); if (c2) R(x + w / 2 - 3, 32, 6, h - 1, c2); };
    if (!dressed) hang(54, 26, 46, "#2f3a5e", "#f7f1e8");
    hang(86, 22, 60, "#f29a9a");
    hang(160, 24, 40, "#e0a640");
    hang(188, 16, 56, "#5f9e6e");
    if (dressed) hang(54, 26, 40, "#f4a9bd", "#fff6f2"); // pajamas hung up
    const g = girl({ outfit: s.G.outfit, feet: s.G.feet, face: "open" });
    ctx.drawImage(g, 104, 50, 48, 84);
    if (T.p >= 1) for (let i = 0; i < 10; i++) if (Math.floor(s.t * 6 + i) % 2) { const x = 96 + rand(i) * 64, y = 50 + rand(i + 3) * 80; R(x, y, 2, 2, "#f2c56b"); R(x - 2, y + 0.5, 6, 1, "#fff1a8"); }
  },

  // ---------------- SOCKS: her feet ----------------
  socks(s) {
    const T = s.task ?? { L: true, R: true };
    R(0, 0, 256, 144, "#9c6b4e");
    for (let y = 0; y < 144; y += 11) R(0, y, 256, 1, "#87593f");
    for (let i = 0; i < 12; i++) R(rand(i) * 256, Math.floor(rand(i + 1) * 13) * 11, 1, 11, "#87593f");
    R(0, 0, 256, 20, "#d97a93"); for (let x = 0; x < 256; x += 8) R(x, 20, 5, 4, "#f4a9bd");
    R(150, 100, 120, 44, "#c97b8e"); R(154, 104, 112, 36, "#e9a3b4");
    const replay = s.sinceComp < 0.8;
    const foot = (x, on, mirror, crooked) => {
      R(x - 4, 20, 38, 32, K); R(x - 3, 20, 36, 31, "#222a44"); R(x - 3, 48, 36, 3, "#2f3a5e");
      const c = on ? "#f4f0ea" : SKIN, cx = x + 15;
      // heel (top) -> arch -> ball (bottom), drawn outline first
      ell(cx, 62, 12, 10, K); ell(cx + (mirror ? -1 : 1), 98, 16, 14, K); R(cx - 12, 62, 25, 36, K);
      ell(cx, 62, 11, 9, c); ell(cx + (mirror ? -1 : 1), 98, 15, 13, c); R(cx - 11, 62, 23, 36, c);
      if (!on) {
        const toes = mirror ? [[-11, 3, 3], [-5, 4, 3], [1, 4, 3], [7, 5, 3], [12, 6, 4]] : [[-12, 6, 4], [-7, 5, 3], [-1, 4, 3], [5, 4, 3], [11, 3, 3]];
        for (const [dx, dy, r] of toes) oval(cx + dx, 110 - dy + 4, r, r, SKIN);
        R(cx - 8, 76, 16, 1, SKIN_D); R(cx + (mirror ? -12 : 8), 84, 3, 10, SKIN_D);
      } else {
        ell(cx + (mirror ? -1 : 1), 104, 14, 7, "#cfc9c0"); ell(cx, 60, 9, 6, "#cfc9c0"); // toe + heel patches
        R(cx - 12, 50, 25, 8, K); R(cx - 11, 50, 23, 7, "#f4f0ea"); R(cx - 11, 53, 23, 2, "#f29a9a");
        if (crooked) { R(cx - 11, 98, 11, 2, "#c8483a"); R(cx, 102, 12, 2, "#c8483a"); }
        else R(cx - 11, 100, 23, 1, "#a8a196");
      }
    };
    const anxious = (s.mode === "exposure" || s.mode === "relief") && s.anx > 30 && Math.sin(s.t * 6) > -0.3;
    foot(82, T.L && !replay, false, anxious);
    foot(142, T.R && !replay, true, false);
    if (!T.L || replay) { oval(40, 104, 14, 6, "#f4f0ea"); R(26, 100, 6, 8, "#e0dcd5"); }
    if (!T.R || replay) { oval(214, 104, 14, 6, "#f4f0ea"); R(224, 100, 6, 8, "#e0dcd5"); }
    if (anxious) text("UNEVEN", 74, 128, "#c8483a", 8);
  },

  // ---------------- STOVE: tea + the gas knob ----------------
  stove(s) {
    const T = s.task ?? { step: 4 };
    R(0, 0, 256, 40, "#f3e1b5");
    for (let x = 0; x < 256; x += 8) for (let y = 0; y < 40; y += 8) R(x + ((y / 8) % 2) * 4, y, 7, 7, "#e8d29c");
    R(0, 36, 256, 6, "#9c6b52");
    R(12, 42, 232, 80, K); R(14, 44, 228, 76, "#3b3b40"); R(14, 44, 228, 2, "#55555c");
    for (const bx of [84, 172]) { oval(bx, 76, 32, 15, "#222226"); ell(bx, 76, 24, 11, "#4a4a50"); ell(bx, 76, 18, 8, "#222226"); ell(bx, 76, 7, 3, "#2f2f33"); }
    const gas = s.G.gasOn;
    if (gas) for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2, fx = 84 + Math.cos(a) * 21, fy = 76 + Math.sin(a) * 9, h = 3 + Math.round(Math.abs(Math.sin(s.t * 20 + i)) * 3); R(fx - 1, fy - h, 3, h, "#5aa7ff"); R(fx, fy - h + 1, 1, h - 1, "#cfe6ff"); }
    // kettle
    const kx = 84, ky = 54;
    R(kx + 18, ky - 2, 16, 5, K); R(kx + 19, ky - 1, 14, 3, "#b8463a");
    oval(kx, ky, 22, 16, "#b8463a"); R(kx - 16, ky - 2, 32, 2, "#d65d50");
    R(kx - 12, ky - 30, 24, 4, K); R(kx - 13, ky - 30, 2, 14, K); R(kx + 11, ky - 30, 2, 14, K);
    R(kx - 8, ky - 17, 16, 4, K); R(kx - 7, ky - 16, 14, 2, "#8a2f27"); R(kx - 2, ky - 20, 4, 3, K);
    if (gas && T.step >= 2) for (let i = 0; i < 6; i++) { const t = (s.t * 0.8 + i / 6) % 1; R(kx + 30 + Math.sin(t * 9 + i) * 3, ky - 6 - t * 40, 3, 3, `rgba(255,255,255,${1 - t})`); }
    // mug
    if (T.step >= 3) { R(196, 44, 26, 26, K); R(198, 46, 22, 23, "#f6efe6"); R(198, 46, 22, 5, "#8a5a2c"); R(220, 52, 6, 10, K); R(221, 54, 3, 6, "#f6efe6"); }
    // control panel + knobs
    R(12, 120, 232, 24, K); R(14, 122, 228, 22, "#cfd3d8");
    const knob = (cx, on, wob) => {
      oval(cx, 132, 9, 9, "#f4f6f8"); ell(cx, 132, 6, 6, "#dfe3e7");
      const a = (on ? -Math.PI : -Math.PI / 2) + wob;
      line(cx, 132, cx + Math.cos(a) * 8, 132 + Math.sin(a) * 8, "#c8483a", 2);
    };
    const wob = (s.mode === "exposure" || s.mode === "relief") && s.anx > 50 ? Math.sin(s.t * 14) * 0.25 : 0;
    knob(84, gas, wob); knob(172, false, 0);
    text("OFF", 84, 121, K, 6, "center"); text("ON", 66, 135, K, 6, "center");
    // imagined gas
    if (s.mode === "exposure" || s.mode === "relief") {
      const a = s.anx / 100;
      for (let i = 0; i < Math.floor(a * 7); i++) {
        const t = (s.t * 0.5 + i / 7) % 1;
        ctx.globalAlpha = a * (1 - t);
        for (let k = 0; k < 10; k++) R(96 + i * 8 + Math.sin(t * 8 + k * 0.6) * 4, 120 - t * 70 - k * 2, 2, 2, "#8fd16a");
      }
      ctx.globalAlpha = 1;
      if (s.anx > 55) text("sss…", 120, 104, "#8fd16a", 8);
    }
    if (s.sinceComp < 1.5) hand(72, 110, false, s.G.outfit === "office" ? "#2f3a5e" : "#f4a9bd");
  },

  // ---------------- MOP: the spill ----------------
  mop(s) {
    const T = s.task ?? { c: 10 };
    for (let x = 0; x < 256; x += 16) for (let y = 0; y < 144; y += 16) R(x, y, 16, 16, ((x + y) / 16) % 2 ? "#f3e1b5" : "#e2cc98");
    const left = s.G.spill ? s.G.spillLeft ?? 1 : 0;
    if (left > 0) {
      const k = 0.25 + 0.75 * left;
      ctx.globalAlpha = 0.4 + 0.6 * left;
      ell(124, 84, 58 * k, 24 * k, "#8a5a2c"); ell(176, 96, 16 * k, 8 * k, "#8a5a2c"); ell(80, 70, 12 * k, 6 * k, "#8a5a2c");
      ell(112, 78, 22 * k, 6 * k, "#b07a42"); R(96, 76, 10 * k, 2, "#d8a868");
      ctx.globalAlpha = 1;
    }
    if ((s.mode === "exposure" || s.mode === "relief") && s.anx > 20) { // streaks that might not be there
      const n = Math.floor(s.anx / 9);
      for (let i = 0; i < n; i++) if (Math.floor(s.t * 3 + i) % 3) { const x = 70 + rand(i + 20) * 120, y = 60 + rand(i + 31) * 50; line(x, y, x + 6, y - 3, "#fff6d8"); R(x + 2, y - 2, 1, 1, "#ffffff"); }
      ctx.globalAlpha = s.anx / 250; ell(124, 84, 58, 24, "#8a5a2c"); ctx.globalAlpha = 1;
    }
    // bucket
    oval(226, 120, 28, 20, "#5b8fb8"); ell(226, 120, 22, 15, "#3f6f94"); ell(222, 116, 8, 4, "#7fb0d6");
    // mop swings with each press
    const target = (T.c ?? 0) % 2 ? 150 : 104;
    s.G.mopX = (s.G.mopX ?? 104) + (target - (s.G.mopX ?? 104)) * 0.3;
    const mx = Math.round(s.G.mopX) + (s.sinceComp < 1.6 ? Math.round(Math.sin(s.t * 18) * 30) : 0);
    line(mx + 6, 80, mx + 70, 0, "#9c6b52", 3);
    oval(mx, 88, 20, 10, "#d9d0c3"); for (let i = -18; i < 18; i += 3) R(mx + i, 90, 2, 8, "#bfb5a6");
    hand(mx + 40, 22, false, s.G.outfit === "office" ? "#2f3a5e" : "#f4a9bd");
  },

  // ---------------- KEYS: the bag ----------------
  keys(s) {
    const T = s.task ?? { step: 3 };
    R(0, 0, 256, 144, "#dcc4a3"); R(0, 70, 256, 74, "#b98e68");
    for (let x = 0; x < 256; x += 16) R(x, 70, 1, 74, "#a67d59");
    R(0, 112, 256, 32, "#6b4535"); R(0, 112, 256, 4, "#8a5a44");
    const bagTaken = s.G.bagTaken, zipped = s.G.zipped && !(s.sinceComp < 1.6);
    // key bowl
    oval(214, 112, 26, 8, "#7fc4d8"); ell(214, 110, 20, 5, "#5ea8bd");
    const keysInBowl = !s.G.keysTaken;
    const drawKeys = (x, y) => { oval(x, y, 6, 6, "#f2c56b"); ell(x, y, 3, 3, "#6b4535"); R(x + 5, y - 1, 18, 4, K); R(x + 6, y, 16, 2, "#f2c56b"); R(x + 18, y + 2, 2, 4, "#f2c56b"); R(x + 14, y + 2, 2, 3, "#f2c56b"); R(x + 2, y + 6, 4, 14, K); R(x + 3, y + 6, 2, 13, "#d9dde2"); };
    if (keysInBowl) drawKeys(204, 104);
    // bag
    const bx = 64, by = bagTaken ? 44 : 30;
    if (!bagTaken) { R(124, 6, 8, 6, K); R(127, 12, 2, 18, K); }
    R(bx + 18, by - 22, 6, 26, K); R(bx + 104, by - 22, 6, 26, K); R(bx + 18, by - 24, 92, 6, K); R(bx + 20, by - 22, 88, 3, "#8a2f27");
    R(bx, by, 128, 70, K); R(bx + 2, by + 2, 124, 66, "#b8463a"); R(bx + 2, by + 54, 124, 14, "#9c3a30");
    if (bagTaken && !zipped) {
      ell(bx + 64, by + 6, 58, 9, "#4a1a16");
      R(bx + 20, by - 2, 22, 10, "#6b4535"); R(bx + 50, by - 6, 14, 14, "#3a4152"); R(bx + 52, by - 4, 10, 8, "#7fc4d8"); R(bx + 70, by - 4, 20, 12, "#f6e7d0"); R(bx + 96, by - 8, 5, 14, "#c8483a");
      if (s.G.keysTaken) drawKeys(bx + 34, by - 8);
    }
    if (zipped) { R(bx + 4, by + 3, 120, 3, "#f2c56b"); for (let x = bx + 6; x < bx + 122; x += 3) R(x, by + 2, 1, 5, "#c89a3a"); R(bx + 112, by + 4, 6, 9, "#f2c56b"); }
    // the doubt: are they really in there?
    if ((s.mode === "exposure" || s.mode === "relief") && zipped) {
      const a = s.anx / 100;
      ctx.globalAlpha = a * (Math.sin(s.t * 7) > 0 ? 0.8 : 0.15);
      for (let i = 0; i < 26; i += 2) { R(bx + 40 + i, by + 22, 1, 1, "#f6e7d0"); R(bx + 40 + i, by + 34, 1, 1, "#f6e7d0"); }
      for (let i = 0; i < 12; i += 2) { R(bx + 40, by + 22 + i, 1, 1, "#f6e7d0"); R(bx + 66, by + 22 + i, 1, 1, "#f6e7d0"); }
      text("?", bx + 53, by + 33, "#f6e7d0", 10, "center");
      ctx.globalAlpha = 1;
    }
    if (s.sinceComp < 1.6) hand(bx + 80, by - 30, true, "#2f3a5e");
  },

  // ---------------- DOOR: the lock ----------------
  door(s) {
    const T = s.task ?? { step: 3 };
    const shake = s.sinceComp < 1.4 ? Math.round(Math.sin(s.t * 50) * 2) : 0;
    R(0, 0, 256, 144, "#d9b8a0"); for (let y = 6; y < 144; y += 9) R(0, y, 256, 1, "#c9a48a");
    R(36, 0, 184, 144, K); R(40, 0, 176, 144, "#5a3a2c");
    if (s.G.doorOpen) {
      R(44, 0, 168, 144, "#2b1b17"); R(70, 40, 60, 70, "#3b2622");
      R(44, 0, 40, 144, "#8a5a3c"); R(48, 10, 30, 50, "#7a4e34"); R(48, 70, 30, 60, "#7a4e34");
      return;
    }
    const dx = 44 + shake;
    R(dx, 0, 168, 144, "#8a5a3c");
    R(dx + 14, 10, 62, 56, "#7a4e34"); R(dx + 92, 10, 62, 56, "#7a4e34"); R(dx + 14, 78, 62, 62, "#7a4e34"); R(dx + 92, 78, 62, 62, "#7a4e34");
    R(dx + 14, 10, 62, 2, "#9a6a4a"); R(dx + 92, 10, 62, 2, "#9a6a4a");
    // lock plate
    const lx = dx + 108, ly = 64;
    R(lx, ly, 22, 40, K); R(lx + 2, ly + 2, 18, 36, "#f2c56b"); R(lx + 2, ly + 2, 3, 36, "#ffe39a");
    // handle
    R(lx + 6, ly - 12, 46, 8, K); R(lx + 7, ly - 11, 44, 6, "#f2c56b"); oval(lx + 11, ly - 8, 6, 6, "#f2c56b");
    const locked = T.step >= 3;
    const unsure = (s.mode === "exposure" || s.mode === "relief") && s.anx > 30 && Math.sin(s.t * 9) > 0.2;
    const keyAngleLocked = locked && !unsure;
    R(lx + 9, ly + 22, 4, 8, K);
    if (T.step >= 2 || locked) { // key in the lock
      if (keyAngleLocked) { R(lx + 4, ly + 24, 14, 4, "#d9dde2"); R(lx - 12, ly + 20, 18, 12, K); R(lx - 11, ly + 21, 16, 10, "#d9dde2"); }
      else { R(lx + 9, ly + 12, 4, 14, "#d9dde2"); R(lx + 5, ly - 2, 12, 16, K); R(lx + 6, ly - 1, 10, 14, "#d9dde2"); }
    }
    if (locked && T.p >= 1 && s.mode === "task") text("CLICK!", lx + 30, ly + 34, "#2b1b17", 10);
    if (unsure) { text("?", lx + 30, ly + 30, "#c8483a", 14); ctx.globalAlpha = 0.5; R(dx + 166, 0, 2, 144, "#fff3c7"); ctx.globalAlpha = 1; }
    R(0, 132, 256, 12, "#8f857b");
    if (s.sinceComp < 1.4) hand(lx + 30, ly - 22, true, "#2f3a5e");
  },
};
