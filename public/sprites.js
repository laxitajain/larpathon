// Pixel art, drawn from strings. Every sprite here is original and made in code.

export const PAL = {
  k: "#2b1b17", // outline
  h: "#4a2b22", H: "#74463a", // hair
  s: "#f5c9a6", S: "#e0a682", b: "#f29a9a", m: "#b44a4a", // skin, blush, mouth
  p: "#f4a9bd", P: "#d9819a", w: "#fff6f2", // pajamas
  c: "#f7f1e8", C: "#cfc4b6", n: "#2f3a5e", N: "#222a44", // office: blouse, blazer, trousers
  f: "#f5c9a6", W: "#f4f0ea", o: "#3b2622", // feet: bare, socks, shoes
  v: "#3a3150", V: "#524670", r: "#ff5d6c", // the voice
};

const HEAD = [
  "....kkkkkkkk....",
  "...khhhhhhhhk...",
  "..khhHHhhhhhhk..",
  ".khhHhhhhhhhhhk.",
  ".khhhhhhhhhhhhk.",
  ".khhhshhhhshhhk.",
  ".khhsssssssshhk.",
  ".khsskssssksshk.",
  ".khsskssssksshk.",
  ".khbssssssssbhk.",
  ".khhssssmsssshk.",
  "..khhssssssshk..",
  "....kkssssskk...",
];
const HEAD_SLEEP = HEAD.map((r, i) => (i === 7 ? ".khsssssssssshk." : i === 8 ? ".khskksssskkshk." : r));
const HEAD_WORRY = HEAD.map((r, i) => (i === 6 ? ".khskksssskkshk." : i === 10 ? ".khhsssmmsssshk." : r));

const BODY = {
  pj: [
    "....kppppppk....",
    "...kppwpppppk...",
    "..kpppppppwppk..",
    "..kpkpwppppkpk..",
    "..kpkppppwpkpk..",
    "..kpkppppppkpk..",
    "..kskpwppppksk..",
    "...kkPPPPPPkk...",
  ],
  office: [
    "....knccccnk....",
    "...knnccccnnk...",
    "..knnnccccnnnk..",
    "..knknccccnknk..",
    "..knknccCcnknk..",
    "..knknccccnknk..",
    "..ksknnccnnksk..",
    "...kkNNNNNNkk...",
  ],
};

const LEGS_STAND = [
  "....kLLLLLLk....",
  "....kLLLLLLk....",
  "....kLLkkLLk....",
  "....kLLkkLLk....",
  "....kLLkkLLk....",
  "....kFFkkFFk....",
  "....kkkkkkkk....",
];
const LEGS_STRIDE = [
  "....kLLLLLLk....",
  "....kLLLLLLk....",
  "....kLLkkLLk....",
  "...kLLk..kLLk...",
  "...kLLk..kLLk...",
  "...kFFk..kFFk...",
  "...kkkk..kkkk...",
];

export const VOICE = [
  "....kkkkkkkk....",
  "..kkvvvvvvvvkk..",
  ".kvvVVvvvvvvvvk.",
  "kvvVvvvvvvvvvvvk",
  "kvvvrrvvvvrrvvvk",
  "kvvvrrvvvvrrvvvk",
  "kvvvvvvvvvvvvvvk",
  "kvvvvvkkkkvvvvvk",
  "kvvvvvvvvvvvvvvk",
  ".kvvvvvvvvvvvvk.",
  "..kvvkvvvvkvvk..",
  "...kk.kkkk.kk...",
];

const cache = new Map();
function toCanvas(rows, pal = PAL) {
  const w = Math.max(...rows.map((r) => r.length)), h = rows.length;
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const x = c.getContext("2d");
  rows.forEach((row, y) => {
    for (let i = 0; i < row.length; i++) {
      const col = pal[row[i]];
      if (col) { x.fillStyle = col; x.fillRect(i, y, 1, 1); }
    }
  });
  return c;
}

// outfit: "pj" | "office"; feet: "f" | "W" | "o"; frame: 0 stand, 1 stride; face: "open" | "sleep" | "worry"
export function girl({ outfit = "pj", feet = "f", frame = 0, face = "open" } = {}) {
  const key = `${outfit}|${feet}|${frame}|${face}`;
  if (!cache.has(key)) {
    const head = face === "sleep" ? HEAD_SLEEP : face === "worry" ? HEAD_WORRY : HEAD;
    const leg = outfit === "pj" ? "p" : "N";
    const legs = (frame ? LEGS_STRIDE : LEGS_STAND).map((r) => r.replaceAll("L", leg).replaceAll("F", feet));
    cache.set(key, toCanvas([...head, ...BODY[outfit], ...legs]));
  }
  return cache.get(key);
}

export function headOnly(face = "open") {
  const key = `head|${face}`;
  if (!cache.has(key)) cache.set(key, toCanvas(face === "sleep" ? HEAD_SLEEP : face === "worry" ? HEAD_WORRY : HEAD));
  return cache.get(key);
}

export function voiceSprite() {
  if (!cache.has("voice")) cache.set("voice", toCanvas(VOICE));
  return cache.get("voice");
}

// ---------- World ----------
export const WORLD = { house: 1040, outsideStart: 1040, outsideEnd: 1320, floorY: 132 };

export const ROOMS = [
  { name: "Bedroom", x0: 0, x1: 288 },
  { name: "Bathroom", x0: 292, x1: 500 },
  { name: "Kitchen", x0: 504, x1: 820 },
  { name: "Hallway", x0: 824, x1: 1040 },
];

export function drawWorld(ctx, cam, st) {
  const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x - cam), Math.round(y), w, h); };
  const H = 144;

  // ---- bedroom ----
  R(0, 0, 292, 108, "#e9c9c6");
  for (let x = 0; x < 288; x += 12) R(x, 0, 6, 108, "#e3bfbc");
  // window + morning light
  R(98, 20, 46, 44, "#6b4535"); R(101, 23, 40, 38, "#bfe3f2"); R(101, 50, 40, 11, "#f7e2a8");
  R(128, 28, 8, 8, "#fff1a8"); R(120, 23, 2, 38, "#6b4535"); R(101, 41, 40, 2, "#6b4535");
  R(94, 18, 54, 4, "#9c6b52"); R(94, 18, 6, 50, "#c97b8e"); R(142, 18, 6, 50, "#c97b8e");
  ctx.fillStyle = "rgba(255,240,190,0.18)";
  ctx.beginPath(); ctx.moveTo(101 - cam, 61); ctx.lineTo(141 - cam, 61); ctx.lineTo(176 - cam, 132); ctx.lineTo(116 - cam, 132); ctx.fill();
  // poster
  R(196, 22, 22, 28, "#7a1f2b"); R(198, 24, 18, 24, "#f6e7d0"); R(202, 30, 10, 10, "#f29a9a");
  // bed
  R(6, 64, 8, 50, "#6b4535"); R(8, 62, 4, 4, "#8a5a44");
  R(14, 86, 80, 22, "#8a5a44"); R(14, 80, 80, 10, "#f6efe6");
  R(16, 74, 22, 10, "#ffffff"); R(16, 74, 22, 2, "#e8e0d6");
  R(36, 78, 58, 14, "#d97a93"); R(36, 78, 58, 3, "#f4a9bd");
  for (let x = 42; x < 92; x += 10) R(x, 84, 3, 3, "#f4a9bd");
  R(90, 92, 4, 22, "#6b4535");
  // rug
  R(100, 122, 70, 8, "#c97b8e"); R(104, 124, 62, 4, "#e9a3b4");
  // wardrobe
  R(166, 34, 44, 78, "#6b4535"); R(168, 36, 40, 74, "#8a5a44"); R(187, 36, 2, 74, "#6b4535");
  R(182, 70, 2, 6, "#f2c56b"); R(192, 70, 2, 6, "#f2c56b"); R(164, 30, 48, 5, "#5a3a2c");
  // chair with socks
  R(236, 70, 3, 42, "#6b4535"); R(236, 88, 22, 4, "#8a5a44"); R(255, 92, 3, 20, "#6b4535"); R(239, 92, 3, 20, "#6b4535");
  if (!st.socksOn) { R(242, 84, 5, 4, "#f4f0ea"); R(249, 84, 5, 4, "#f4f0ea"); R(242, 86, 3, 2, "#c9c2b8"); }
  // lamp/nightstand
  R(262, 92, 20, 20, "#8a5a44"); R(268, 80, 8, 12, "#f2c56b"); R(271, 74, 2, 6, "#6b4535");

  // wall between rooms
  wallSplit(R, 288); wallSplit(R, 500); wallSplit(R, 820);

  // ---- bathroom ----
  R(292, 0, 208, 108, "#cfe7e1");
  for (let x = 292; x < 500; x += 10) R(x, 0, 1, 108, "#b5d6ce");
  for (let y = 0; y < 108; y += 10) R(292, y, 208, 1, "#b5d6ce");
  // mirror
  R(338, 24, 36, 34, "#9c6b52"); R(341, 27, 30, 28, "#dff3f6"); R(345, 30, 6, 2, "#ffffff"); R(345, 33, 3, 2, "#ffffff");
  if (st.mirrorFog) { ctx.fillStyle = "rgba(255,255,255,0.5)"; ctx.fillRect(341 - cam, 27, 30, 28); }
  // sink
  R(340, 70, 32, 8, "#f7f7f5"); R(342, 78, 28, 4, "#dcdcd8"); R(352, 82, 8, 30, "#efefeb"); R(354, 64, 4, 7, "#a8b0b8"); R(354, 64, 8, 2, "#a8b0b8");
  R(366, 66, 3, 4, "#7fc4d8"); // toothbrush cup
  R(367, 60, 1, 6, "#f29a9a");
  // skincare shelf
  R(420, 60, 54, 4, "#9c6b52");
  R(424, 48, 8, 12, "#f29a9a"); R(425, 45, 6, 3, "#ffffff");
  R(438, 50, 8, 10, "#7fc4d8"); R(440, 47, 4, 3, "#2f3a5e");
  R(452, 46, 9, 14, "#f6e7d0"); R(453, 43, 7, 3, "#c97b8e");
  R(465, 52, 6, 8, "#b8e0b0");
  // towel
  R(400, 40, 4, 2, "#a8b0b8"); R(396, 42, 12, 26, "#f4a9bd"); R(396, 62, 12, 3, "#d97a93");
  // bath mat
  R(334, 124, 44, 6, "#7fc4d8");

  // ---- kitchen ----
  R(504, 0, 316, 108, "#f3e1b5");
  for (let x = 530; x < 690; x += 8) for (let y = 60; y < 84; y += 8) R(x + ((y / 8) % 2) * 4, y, 7, 7, "#e8d29c");
  // window
  R(700, 22, 42, 36, "#6b4535"); R(703, 25, 36, 30, "#bfe3f2"); R(720, 25, 2, 30, "#6b4535"); R(703, 39, 36, 2, "#6b4535");
  // counter + stove
  R(530, 84, 160, 6, "#9c6b52"); R(532, 90, 156, 22, "#c4895f");
  for (let x = 540; x < 688; x += 30) { R(x, 94, 24, 14, "#b07a52"); R(x + 10, 98, 4, 2, "#6b4535"); }
  R(590, 80, 40, 5, "#3b3b40"); R(594, 81, 10, 2, "#555"); R(614, 81, 10, 2, "#555");
  if (st.gasOn) { R(596, 78, 6, 2, "#5aa7ff"); R(616, 78, 6, 2, "#5aa7ff"); R(598, 76, 2, 2, "#9fd0ff"); }
  R(606, 86, 4, 3, st.gasOn ? "#ff5d6c" : "#2b1b17"); // knob
  R(612, 70, 12, 10, "#b8463a"); R(614, 68, 8, 2, "#b8463a"); R(624, 72, 3, 3, "#b8463a"); // kettle
  R(552, 74, 8, 10, "#f6efe6"); R(560, 77, 2, 4, "#f6efe6"); // mug
  // fridge
  R(760, 34, 42, 78, "#e8ecef"); R(760, 60, 42, 2, "#b9c0c6"); R(794, 44, 3, 10, "#9aa2a8"); R(794, 66, 3, 14, "#9aa2a8");
  R(768, 40, 6, 6, "#f29a9a"); R(778, 44, 5, 5, "#7fc4d8");
  // mop + bucket
  R(708, 62, 2, 50, "#9c6b52"); R(704, 108, 10, 4, "#d9d0c3"); R(714, 100, 14, 12, "#5b8fb8"); R(714, 100, 14, 2, "#7fb0d6");

  // ---- hallway ----
  R(824, 0, 216, 108, "#dcc4a3"); R(824, 70, 216, 38, "#b98e68");
  for (let x = 824; x < 1040; x += 16) R(x, 70, 1, 38, "#a67d59");
  R(824, 68, 216, 3, "#8a5a44");
  // coat hook + bag
  R(864, 36, 30, 3, "#6b4535"); R(870, 39, 2, 4, "#2b1b17");
  if (!st.bagTaken) { R(864, 43, 16, 18, "#b8463a"); R(866, 41, 12, 3, "#8a2f27"); R(866, 49, 12, 2, "#8a2f27"); }
  R(886, 39, 2, 4, "#2b1b17"); R(882, 43, 10, 24, "#2f3a5e");
  // side table + key bowl
  R(896, 86, 26, 4, "#6b4535"); R(898, 90, 3, 22, "#6b4535"); R(917, 90, 3, 22, "#6b4535");
  R(902, 81, 14, 5, "#7fc4d8");
  if (!st.keysTaken) { R(906, 78, 4, 4, "#f2c56b"); R(909, 80, 3, 1, "#f2c56b"); }
  // shoe rack
  R(930, 100, 22, 12, "#8a5a44");
  if (!st.shoesOn) { R(932, 96, 8, 4, "#3b2622"); R(942, 96, 8, 4, "#3b2622"); }
  // front door
  R(956, 28, 44, 84, "#5a3a2c");
  if (st.doorOpen) { R(960, 32, 36, 80, "#fff3c7"); R(960, 32, 8, 80, "#8a5a3c"); }
  else {
    R(960, 32, 36, 80, "#8a5a3c"); R(964, 38, 28, 26, "#7a4e34"); R(964, 70, 28, 36, "#7a4e34");
    R(990, 72, 3, 3, "#f2c56b"); R(990, 78, 3, 4, "#2b1b17");
  }
  R(954, 124, 48, 6, "#7a1f2b");
  R(1000, 0, 40, 108, "#dcc4a3"); R(1000, 70, 40, 38, "#b98e68");

  // ---- floors ----
  R(0, 108, 1040, 36, "#9c6b4e");
  for (let x = 0; x < 1040; x += 24) R(x, 108, 1, 36, "#87593f");
  for (let y = 116; y < 144; y += 9) R(0, y, 1040, 1, "#87593f");
  R(292, 108, 208, 36, "#e8ecef");
  for (let x = 292; x < 500; x += 12) for (let y = 108; y < 144; y += 12) if (((x - 292) / 12 + (y - 108) / 12) % 2 < 1) R(x, y, Math.min(12, 500 - x), 12, "#cfd6db");
  R(0, 104, 1040, 4, "#6b4535");
  // spill
  if (st.spill) {
    const a = st.spillLeft ?? 1;
    ctx.globalAlpha = 0.35 + 0.65 * a;
    R(640, 124, 30, 5, "#8a5a2c"); R(646, 122, 18, 2, "#8a5a2c"); R(668, 127, 6, 2, "#8a5a2c"); R(644, 125, 6, 1, "#b07a42");
    ctx.globalAlpha = 1;
  }

  // ---- outside ----
  R(1040, 0, 290, 144, "#9fd3ee");
  R(1040, 0, 290, 20, "#b8e0f4");
  R(1250, 14, 14, 14, "#fff1a8");
  for (const [bx, bw, bh, c] of [[1060, 40, 70, "#c9a7a0"], [1104, 30, 90, "#a8899c"], [1138, 50, 60, "#d4b896"], [1192, 36, 84, "#b79a8a"], [1232, 44, 66, "#c9a7a0"], [1280, 40, 80, "#a8899c"]]) {
    R(bx, 108 - bh, bw, bh, c);
    for (let y = 108 - bh + 6; y < 100; y += 12) for (let x = bx + 5; x < bx + bw - 6; x += 10) R(x, y, 5, 6, "#f6e7d0");
  }
  R(1040, 108, 290, 36, "#bdb3a8"); R(1040, 108, 290, 3, "#8f857b");
  for (let x = 1040; x < 1330; x += 20) R(x, 111, 1, 33, "#a69c91");
  // her building's front door
  R(1040, 10, 72, 98, "#d9b8a0"); R(1040, 10, 72, 4, "#8a5a44");
  for (let y = 20; y < 104; y += 8) R(1040, y, 72, 1, "#c9a48a");
  R(1052, 28, 44, 80, "#5a3a2c");
  if (st.doorOpen) { R(1056, 32, 36, 76, "#3b2622"); R(1056, 32, 8, 76, "#8a5a3c"); }
  else { R(1056, 32, 36, 76, "#8a5a3c"); R(1060, 38, 28, 24, "#7a4e34"); R(1060, 68, 28, 34, "#7a4e34"); R(1086, 70, 3, 3, "#f2c56b"); R(1086, 76, 3, 4, "#2b1b17"); }
  R(1048, 104, 52, 4, "#8f857b");
  // plant + bus stop
  R(1104, 92, 10, 16, "#b8463a"); R(1102, 82, 14, 10, "#5f9e6e"); R(1106, 76, 6, 6, "#79b885");
  R(1270, 56, 3, 52, "#5a5f66"); R(1262, 48, 20, 10, "#c8483a"); R(1266, 51, 12, 4, "#f6e7d0");
}

function wallSplit(R, x) {
  R(x - 2, 0, 8, 108, "#7a5340");
  R(x - 1, 28, 6, 80, "#3b2622");
}

export function drawSprite(ctx, img, x, y, flip = false) {
  if (!flip) return ctx.drawImage(img, Math.round(x), Math.round(y));
  ctx.save();
  ctx.translate(Math.round(x) + img.width, Math.round(y));
  ctx.scale(-1, 1);
  ctx.drawImage(img, 0, 0);
  ctx.restore();
}

// bouncing pixel arrow over the active objective
export function drawArrow(ctx, x, y, t) {
  const b = Math.round(Math.sin(t * 6) * 2);
  ctx.fillStyle = "#2b1b17";
  ctx.fillRect(x - 4, y + b - 1, 9, 6); ctx.fillRect(x - 2, y + b + 5, 5, 2); ctx.fillRect(x - 1, y + b + 7, 3, 2);
  ctx.fillStyle = "#f2c56b";
  ctx.fillRect(x - 3, y + b, 7, 4); ctx.fillRect(x - 1, y + b + 4, 3, 2); ctx.fillRect(x, y + b + 6, 1, 1);
}

// arrow pinned to the screen edge when the next task is off-screen
export function drawEdgeArrow(ctx, dir, t) {
  const W = 256, y = 62, b = Math.round(Math.sin(t * 7) * 3);
  const tip = dir < 0 ? 4 + b : W - 5 - b;
  const s = -dir; // shaft goes away from the tip
  ctx.fillStyle = "#2b1b17";
  for (let i = 0; i < 9; i++) ctx.fillRect(tip + s * i, y - i - 1, 1, 2 * i + 3);
  ctx.fillRect(Math.min(tip + s * 8, tip + s * 22), y - 4, 15, 9);
  ctx.fillStyle = "#f2c56b";
  for (let i = 1; i < 8; i++) ctx.fillRect(tip + s * i, y - i + 1, 1, 2 * i - 1);
  ctx.fillRect(Math.min(tip + s * 8, tip + s * 21), y - 3, 14, 7);
}

export function drawKeyHint(ctx, x, y, label = "E") {
  ctx.fillStyle = "#2b1b17"; ctx.fillRect(x - 6, y, 12, 11);
  ctx.fillStyle = "#f6e7d0"; ctx.fillRect(x - 5, y + 1, 10, 8);
  ctx.fillStyle = "#2b1b17"; ctx.font = "8px Silkscreen, monospace"; ctx.textAlign = "center";
  ctx.fillText(label, x, y + 8); ctx.textAlign = "left";
}
