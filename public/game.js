// One More Check: a retro morning with OCD.
import { girl, headOnly, voiceSprite, drawWorld, drawSprite, drawArrow, drawKeyHint, drawEdgeArrow, ROOMS } from "./sprites.js";
import { initAudio, startMusic, setMuted, setMood, sfx } from "./audio.js";
import { drawCloseup, EMIT } from "./closeups.js";

const $ = (s) => document.querySelector(s);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const W = 256, H = 144, TOP_Y = 106; // sprite top when standing (28px tall, feet on y=134)
const MIN_PER_SEC = 0.5;             // in-game minutes per real second
const START = 7 * 60 + 30, LEAVE_BY = 8 * 60 + 45;
const SPEED = 72;

// ---------- The morning ----------
const OBJ = [
  {
    id: "wake", at: 40, ay: 54, label: "Get out of bed",
    task: { type: "press", title: "WAKE UP", instr: "The alarm is ringing.", verb: "GET UP" },
    done() { G.asleep = false; G.x = 50; G.dir = 1; },
  },
  {
    id: "brush", at: 356, ay: 50, label: "Brush your teeth", ocd: true,
    task: { type: "alternate", n: 6, title: "BRUSH", instr: "Alternate ◀ ▶ to brush both sides." },
    comp: { label: "BRUSH AGAIN", cost: 4, msg: "Again, from the start. Six left, six right. Exactly." },
    ok: "Maybe it was uneven. She rinsed and walked away.",
    chips: ["Maybe it was uneven. My teeth are fine.", "I counted, it was exactly six each side.", "Let me replay the strokes in my head.", "Just the voice. I'm allowed to feel off."],
  },
  {
    id: "hands", at: 356, ay: 50, label: "Wash your hands", ocd: true,
    task: { type: "hold", dur: 2.2, title: "WASH HANDS", instr: "Hold E (or the button) to scrub." },
    comp: { label: "WASH AGAIN", cost: 3, msg: "Soap. Scrub. Twenty seconds. Then the tap. Ugh, the tap. Again." },
    ok: "Not 'clean enough'. She dried her hands anyway, and the feeling faded.",
    chips: ["Maybe there's a germ. I can live with that.", "I scrubbed for twenty seconds, they're clean.", "I'll ask Mom if they look clean.", "That's OCD. I can feel gross and keep going."],
  },
  {
    id: "skincare", at: 445, ay: 30, label: "Do your skincare", ocd: true,
    task: { type: "sequence", title: "SKINCARE", instr: "Press 1 · 2 · 3 in order.", items: [["Cleanser", "#f29a9a"], ["Toner", "#7fc4d8"], ["Moisturiser", "#f6e7d0"]] },
    comp: { label: "REDO EVERY STEP", cost: 5, msg: "Wash it all off. Cleanser, toner, moisturiser. Pat. Pat evenly." },
    ok: "One cheek felt different. She left it different.",
    chips: ["It doesn't have to feel perfect.", "I did all three steps in order, I know it.", "I'll check my face in the mirror again.", "This 'not right' feeling can stay. I'm moving on."],
  },
  {
    id: "outfit", at: 188, ay: 20, label: "Get dressed for work",
    task: { type: "press", title: "WARDROBE", instr: "Pajamas off. Office clothes on.", verb: "CHANGE" },
    done() { G.outfit = "office"; fx("#f2c56b", 24); },
    after: [{ who: "LAX", text: "Blazer on. Hair done. Nobody at work can see the voice." }],
  },
  {
    id: "socks", at: 246, ay: 64, label: "Put on your socks", ocd: true,
    task: { type: "pair", title: "SOCKS", instr: "Press ◀ for the left sock, ▶ for the right." },
    done() { G.feet = "W"; G.socksOn = true; },
    comp: { label: "OFF & ON AGAIN", cost: 3, msg: "Off. On. Line up the seam. Off. On. Still not even." },
    ok: "The seam sat a little crooked. She survived it.",
    chips: ["Uneven socks are allowed.", "The seams are exactly lined up, I checked.", "Let me just feel them one more time.", "Uncomfortable, not dangerous. I'll walk."],
  },
  {
    id: "stove", at: 612, ay: 52, label: "Make tea, gas off", ocd: true,
    task: { type: "steps", title: "TEA", instr: "Press E for each step.", steps: ["Fill the kettle", "Turn the gas ON", "Pour the tea", "Turn the gas OFF"] },
    stepFx(i) { if (i === 1) G.gasOn = true; if (i === 3) G.gasOn = false; },
    done() { G.spill = true; G.spillLeft = 1; toast("OOPS. TEA ON THE FLOOR.", true); setTimeout(() => sfx.spill(), 250); },
    comp: { label: "CHECK THE KNOB", cost: 3, msg: "Knob: off. Sniff. Knob: off. Touch it. Off. Off. Off." },
    ok: "She didn't check the knob again. The kitchen stayed exactly as safe as before.",
    chips: ["Maybe it's on. Probably not. I'm going.", "I turned it off, I saw the flame go out.", "Let me take a photo of the knob to be sure.", "This is a 'what if', not a fact."],
  },
  {
    id: "mop", at: 656, ay: 100, label: "Mop up the spill", ocd: true,
    task: { type: "mash", n: 10, title: "MOP", instr: "Mash E to mop up the tea." },
    progressFx(p) { G.spillLeft = 1 - p; },
    done() { G.spill = false; },
    comp: { label: "MOP AGAIN", cost: 4, msg: "The whole floor this time. Corner to corner. Is that a streak?" },
    ok: "There might be a sticky spot. She let it be.",
    chips: ["It might be a bit sticky. That's okay.", "It's spotless, I mopped it properly.", "I'll check it with my bare foot.", "Good enough is good enough."],
  },
  {
    id: "keys", at: 900, ay: 26, label: "Bag, keys, shoes", ocd: true,
    task: { type: "steps", title: "KEYS", instr: "Press E for each step.", steps: ["Take your bag", "Put the keys in", "Zip it up"] },
    stepFx(i) { if (i === 0) G.bagTaken = true; if (i === 1) G.keysTaken = true; if (i === 2) G.zipped = true; },
    done() { G.shoesOn = true; G.feet = "o"; },
    comp: { label: "CHECK THE BAG", cost: 2, msg: "Unzip. Keys. Zip. Unzip. Still keys. Zip." },
    ok: "She didn't open the bag again. The keys were there all along.",
    chips: ["Maybe I'll be locked out. I'll handle it.", "I watched them go in, they're definitely there.", "Let me shake the bag and listen for them.", "Doubt isn't evidence. I'm leaving."],
  },
  {
    id: "door", at: 978, ay: 18, label: "Lock the door, go", ocd: true,
    task: { type: "steps", title: "FRONT DOOR", instr: "Press E for each step.", steps: ["Step outside", "Close the door", "Turn the key"] },
    stepFx(i) {
      if (i === 0) { G.outside = true; G.x = 1064; G.dir = -1; G.cam = 1040; G.doorOpen = true; }
      if (i === 1) G.doorOpen = false;
    },
    comp: { label: "RATTLE THE HANDLE", cost: 4, msg: "Back up the steps. Rattle. Locked. Rattle once more. Locked." },
    ok: "She walked to the bus stop without turning around.",
    chips: ["Maybe, maybe not. I'm going to work.", "I heard the click, it's 100% locked.", "I'll ask the neighbour to check.", "I'm anxious and I'm walking anyway."],
  },
];
const OCD_COUNT = OBJ.filter((o) => o.ocd).length;

// ---------- State ----------
let G, aiOnline = true, muted = false;
const keys = { left: false, right: false };

function newGame() {
  G = {
    mode: "dialog", x: 22, dir: 1, walkT: 0, moving: false, cam: 0,
    asleep: true, outfit: "pj", feet: "f", socksOn: false, gasOn: false, spill: false, spillLeft: 1,
    bagTaken: false, keysTaken: false, shoesOn: false, doorOpen: false, outside: false,
    obj: 0, clock: START, anx: 0, urge: 1, hearts: 5, comp: 0, res: 0, t: 0, et: 0,
    token: 0, busy: false, holdE: false, task: null, scene: null, dialog: null,
    samples: [], events: [], replies: [], perScene: [], parts: [], leftAt: null,
    view: "world", fadeT: 0, compAt: -99, zipped: false, lastTask: null,
  };
}

// ---------- Mode / deck ----------
function setMode(m) {
  G.mode = m;
  const pane = { explore: "explore", dialog: "dialog", task: "task", exposure: "exposure", relief: "exposure", passed: "exposure" }[m];
  for (const p of ["explore", "dialog", "task", "exposure"]) $(`#deck-${p}`).classList.toggle("hidden", p !== pane);
  $("#btn-compulse").disabled = m !== "exposure";
  if (m !== "exposure" && m !== "relief") $("#bubble").classList.add("hidden");
  if (m !== "exposure" && m !== "relief" && m !== "passed") $("#verdict").classList.add("hidden");
}

function show(id) {
  document.querySelectorAll(".screen").forEach((s) => s.classList.remove("active"));
  $(id).classList.add("active");
}

// ---------- Dialog ----------
function say(lines, then) {
  G.dialog = { lines, i: 0, shown: 0, then };
  setMode("dialog");
  renderDialog();
}
function renderDialog() {
  const d = G.dialog, line = d.lines[d.i];
  $("#dialog-who").textContent = line.who;
  $("#dialog-who").style.background = line.who === "THE VOICE" ? "#1b2740" : line.who === "ALARM" ? "#c8483a" : "";
  $("#dialog-text").textContent = line.text.slice(0, Math.floor(d.shown));
}
function advanceDialog() {
  const d = G.dialog, line = d.lines[d.i];
  if (d.shown < line.text.length) { d.shown = line.text.length; renderDialog(); return; }
  d.i++; d.shown = 0;
  blip();
  if (d.i >= d.lines.length) { const then = d.then; G.dialog = null; then ? then() : setMode("explore"); return; }
  renderDialog();
}

// ---------- Tasks ----------
function setView(v) { if (G.view !== v) { G.view = v; G.fadeT = 0.4; } }

function startTask() {
  const o = OBJ[G.obj];
  setView(o.id);
  G.task = { ...o.task, p: 0, l: 0, r: 0, c: 0, step: 0, last: null, L: false, R: false, msg: "", finished: false };
  setMode("task");
  renderTask();
}

function taskKey(k) {
  const t = G.task, o = OBJ[G.obj];
  if (!t || t.finished) return;
  t.msg = "";
  switch (t.type) {
    case "press": if (k === "E") setP(1); break;
    case "alternate":
      if (k !== "left" && k !== "right") return;
      if (t.last === k) { t.msg = "Other side!"; break; }
      t.last = k; G.dir = k === "left" ? -1 : 1;
      if (k === "left") t.l = Math.min(t.n, t.l + 1); else t.r = Math.min(t.n, t.r + 1);
      fx("#ffffff", 3);
      setP((t.l + t.r) / (2 * t.n));
      break;
    case "mash":
      if (k !== "E") return;
      t.c++; o.progressFx?.(Math.min(1, t.c / t.n));
      fx("#d9d0c3", 3);
      setP(t.c / t.n);
      break;
    case "sequence": {
      if (!["1", "2", "3"].includes(k)) return;
      const i = +k - 1;
      if (i === t.step) { t.step++; fx(t.items[i][1], 8); setP(t.step / t.items.length); }
      else { t.step = 0; t.msg = "Wrong order. Start over from 1."; setP(0); }
      break;
    }
    case "pair":
      if (k === "left") t.L = true; else if (k === "right") t.R = true; else return;
      setP((t.L + t.R) / 2);
      break;
    case "steps":
      if (k !== "E") return;
      o.stepFx?.(t.step); t.step++;
      setP(t.step / t.steps.length);
      break;
  }
  click();
  renderTask();
}

function setP(p) {
  const t = G.task;
  t.p = clamp(p, 0, 1);
  if (t.p >= 1 && !t.finished) { t.finished = true; setTimeout(completeTask, 450); }
}

function renderTask() {
  const t = G.task;
  $("#task-title").textContent = t.title;
  $("#task-instr").textContent = t.instr;
  $("#task-fill").style.width = `${t.p * 100}%`;
  const box = $("#task-buttons");
  box.innerHTML = "";
  const btn = (label, key, extra = "") => {
    const b = document.createElement("button");
    b.className = `btn ${extra}`; b.innerHTML = label;
    if (key === "HOLD") {
      b.addEventListener("pointerdown", (e) => { e.preventDefault(); G.holdE = true; });
      for (const ev of ["pointerup", "pointerleave", "pointercancel"]) b.addEventListener(ev, () => (G.holdE = false));
    } else b.onclick = () => taskKey(key);
    box.appendChild(b);
    return b;
  };
  switch (t.type) {
    case "press": btn(`<span class="cap">E</span> ${t.verb}`, "E"); break;
    case "alternate":
      btn(`◀ LEFT`, "left"); btn(`RIGHT ▶`, "right");
      box.insertAdjacentHTML("beforeend", `<span class="count">L ${t.l}/${t.n} · R ${t.r}/${t.n}</span>`);
      break;
    case "hold": btn(`<span class="cap">E</span> HOLD TO SCRUB`, "HOLD"); break;
    case "mash": btn(`<span class="cap">E</span> MOP`, "E"); box.insertAdjacentHTML("beforeend", `<span class="count">${Math.min(t.c, t.n)}/${t.n}</span>`); break;
    case "sequence":
      t.items.forEach(([name, col], i) => btn(`<span class="item"><span class="cap">${i + 1}</span><i class="swatch" style="background:${col}"></i>${name}</span>`, String(i + 1), i < t.step ? "done" : ""));
      break;
    case "pair": btn(`◀ LEFT SOCK`, "left", t.L ? "done" : ""); btn(`RIGHT SOCK ▶`, "right", t.R ? "done" : ""); break;
    case "steps":
      t.steps.forEach((s, i) => box.insertAdjacentHTML("beforeend", `<span class="count ${i < t.step ? "done" : ""}">${i < t.step ? "✓" : i + 1 + "."} ${s}</span>`));
      if (t.step < t.steps.length) btn(`<span class="cap">E</span> ${t.steps[t.step].toUpperCase()}`, "E");
      break;
  }
  if (t.msg) box.insertAdjacentHTML("beforeend", `<span class="task-msg">${t.msg}</span>`);
}

function completeTask() {
  const o = OBJ[G.obj];
  o.done?.();
  G.lastTask = { ...G.task, p: 1, msg: "" };
  G.task = null;
  sfx.task();
  if (o.ocd) return startExposure();
  G.obj++;
  renderObjective();
  toast(`✓ ${o.label.toUpperCase()}`);
  setTimeout(() => { setView("world"); o.after ? say(o.after) : setMode("explore"); }, 1100);
}

// ---------- Exposure: the core ERP loop ----------
function startExposure() {
  const o = OBJ[G.obj];
  G.token++; G.busy = false;
  G.scene = { compulsions: 0, round: 0, thoughts: [], lastThought: "", peak: 0, spikeAt: G.et, lastThoughtAt: G.et, startEt: G.et };
  G.anx = clamp(35 + 15 * G.urge, 0, 90);
  G.scene.peak = G.anx;
  $("#compulse-label").textContent = o.comp.label;
  $("#compulse-cost").textContent = `+${o.comp.cost} min · −½ ♥`;
  $("#verdict").classList.add("hidden");
  $("#chips").innerHTML = "";
  const chips = [...o.chips].sort(() => Math.random() - 0.5); // shuffle so the "wrong" reply isn't always in the same spot
  for (const c of chips) {
    const b = document.createElement("button");
    b.type = "button"; b.textContent = c;
    b.onclick = () => { $("#reply").value = c; submitReply(); };
    $("#chips").appendChild(b);
  }
  setMode("exposure");
  $("#bubble").classList.remove("hidden");
  askVoice(null, true);
}

function compulse(forced = false) {
  if (G.mode !== "exposure") return;
  const o = OBJ[G.obj];
  G.comp++; G.scene.compulsions++;
  G.urge = clamp(G.urge + 0.3, 0.5, 2.5);
  G.clock += o.comp.cost;
  G.hearts = Math.max(0, G.hearts - 0.5);
  G.events.push({ t: G.et, type: "comp", anx: G.anx });
  G.token++; G.busy = false; $("#reply").disabled = false;
  G.anx = 18;
  G.compAt = G.t;
  setMode("relief");
  replayCompulsion(o.id);
  sfx.compulsion();
  verdict((forced ? "It got too loud. You gave in. " : "") + o.comp.msg, false, "↻ COMPULSION");
  $("#bubble").classList.add("hidden");
  setTimeout(() => {
    if (G.mode !== "relief") return;
    if (G.scene.compulsions >= 5) { verdict("She finally drags herself away. It took everything she had.", false, "EXHAUSTED"); return endScene(false); }
    setMode("exposure");
    G.anx = clamp(G.scene.peak + 6 + 4 * G.urge, 0, 90);
    G.scene.peak = G.anx; G.scene.spikeAt = G.et;
    $("#bubble").classList.remove("hidden");
    askVoice(null, false);
  }, 2300);
}

function replayCompulsion(id) {
  if (id === "hands" || id === "brush") fx("#ffffff", 14);
  if (id === "skincare") fx("#f29a9a", 10);
  if (id === "stove") { G.gasOn = true; setTimeout(() => (G.gasOn = false), 600); }
  if (id === "mop") { G.spill = true; G.spillLeft = 0.25; fx("#d9d0c3", 10); setTimeout(() => (G.spill = false), 1600); }
  if (id === "socks") fx("#f4f0ea", 8);
  if (id === "door") { G.doorOpen = true; setTimeout(() => (G.doorOpen = false), 500); }
  if (id === "keys") fx("#f2c56b", 8);
  G.bob = 1.6;
}

function endScene(passed) {
  const o = OBJ[G.obj];
  G.token++;
  setMode("passed");
  $("#bubble").classList.add("hidden");
  G.perScene.push({ task: o.id, compulsions: G.scene.compulsions, secondsSittingWithIt: Math.round(G.et - G.scene.startEt), urgePassedOnItsOwn: passed });
  if (passed) {
    G.res++;
    G.urge = clamp(G.urge - 0.3, 0.5, 2.5);
    G.events.push({ t: G.et, type: "pass", anx: G.anx });
    verdict(o.ok, true, "✓ URGE PASSED");
    sfx.pass();
    toast("✓ URGE PASSED · VOICE QUIETER");
  }
  G.samples.push({ t: G.et, anx: G.anx, scene: G.obj }, { t: G.et, anx: null });
  G.et += 2; // visual gap between tasks on the chart
  setTimeout(() => {
    G.obj++;
    renderObjective();
    setView("world");
    if (o.id === "door") return outro();
    setMode("explore");
  }, 2600);
}

function verdict(text, good, tag) {
  const v = $("#verdict");
  v.className = `verdict ${good ? "good" : "bad"}`;
  v.innerHTML = tag ? `<b>${tag}</b>` : "";
  v.appendChild(document.createTextNode(text));
}

// ---------- The AI voice ----------
async function askVoice(reply, opening) {
  if (G.busy) return;
  const o = OBJ[G.obj], token = G.token;
  G.busy = true;
  G.scene.round++;
  $("#bubble").classList.add("loading");
  if (!reply) $("#bubble-text").textContent = "…";
  $("#reply").disabled = true;
  const payload = {
    scene: o.id, round: G.scene.round, compulsions: G.scene.compulsions, anxiety: G.anx,
    recentThoughts: G.scene.thoughts, lastThought: G.scene.lastThought, reply, clock: fmt(G.clock),
  };
  let out = null;
  if (aiOnline) {
    try {
      const r = await fetch("/api/voice", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) });
      if (r.ok) out = await r.json();
      else if (r.status === 503) setAi(false);
    } catch { /* fall back */ }
  }
  if (!out) { await sleep(450); out = localVoice(payload); }
  if (token !== G.token) return;
  G.busy = false;
  $("#reply").disabled = false;
  $("#bubble").classList.remove("loading");

  const v = out.verdict;
  const good = v && ["acceptance", "self_compassion"].includes(v.kind);
  if (reply && v && v.kind !== "none") {
    G.anx = clamp(G.anx + v.anxietyDelta, 0, 100);
    if (v.anxietyDelta > 0) G.scene.spikeAt = G.et - 1.2;
    G.replies.push({ task: o.id, text: reply, kind: v.kind });
    verdict(String(v.coachNote || "").replace(/[\s"'`\]\[{},]+$/, ""), good, `${v.kind.replace(/_/g, " ")} ${v.anxietyDelta > 0 ? "+" : ""}${v.anxietyDelta}`);
  } else if (!opening) {
    G.anx = Math.min(Math.max(G.anx, 94), G.anx + 3 * G.urge);
  }
  if (G.scene.lastThought) echo(G.scene.lastThought);
  G.scene.lastThought = out.thought;
  G.scene.thoughts.push(out.thought);
  G.scene.lastThoughtAt = G.et;
  $("#bubble-text").textContent = out.thought;
  if (!good) sfx.thought();
  $("#bubble").classList.toggle("weak", good);
  const b = $("#bubble"); b.style.animation = "none"; b.offsetHeight; b.style.animation = "";
}

function submitReply(e) {
  e?.preventDefault();
  const text = $("#reply").value.trim();
  if (!text || G.mode !== "exposure" || G.busy) return;
  $("#reply").value = "";
  $("#bubble").classList.add("loading");
  askVoice(text, false);
}

function echo(text) {
  const el = document.createElement("span");
  el.textContent = text;
  el.style.left = `${4 + Math.random() * 50}%`;
  el.style.top = `${30 + Math.random() * 30}%`;
  $("#echoes").appendChild(el);
  setTimeout(() => el.remove(), 6000);
}

function setAi(on) {
  aiOnline = on;
  $("#ai-status").textContent = on ? "· AI voice: live" : "· AI voice: offline mode";
}

// ---------- Offline fallback (the game always runs) ----------
const BANK = {
  brush: ["Seven strokes on the left. Six on the right. Feel that?", "You missed the back molar. You always miss it.", "Uneven. It'll bug you all day.", "Start over. Properly this time."],
  hands: ["You touched the tap after rinsing.", "Was the towel clean? When was it washed?", "Twenty seconds? Or did you rush to nineteen?", "You'll touch your face at work. Think about that."],
  skincare: ["The left cheek got less. It feels different.", "Did you pat, or did you rub? It matters.", "Toner before cleanser? Are you sure?", "Wash it off. Do it right."],
  socks: ["The left seam is higher. You can feel it.", "One is tighter. It's going to bother you.", "They're not even. Nothing will feel right today.", "Off and on. Just once more."],
  stove: ["Did the flame actually go out?", "What if there's a tiny leak?", "You'll be at work when it happens.", "Just look at the knob. Two seconds."],
  mop: ["There's a streak by the counter.", "Sticky. You'll step in it tonight.", "Did you get under the edge?", "Mop it all. Corner to corner."],
  keys: ["Did they go in, or did you just think it?", "You'll be locked out at 9 PM.", "Feel for them. Just through the bag.", "Unzip it. One look."],
  door: ["Did you hear the click, or remember yesterday's?", "What if it didn't catch?", "Someone could walk right in.", "One rattle. Then you can go."],
};
const WEAK = ["…maybe it's fine.", "…whatever.", "…are you sure? …fine.", "…"];

function localVoice(p) {
  let v = { kind: "none", anxietyDelta: 0, coachNote: "" };
  if (p.reply) {
    const t = p.reply.toLowerCase();
    if (/\b(ask|photo|neighbou?r|mirror|shake|listen|foot|check (it|my|the|again))\b/.test(t)) v = { kind: "reassurance_seeking", anxietyDelta: 10, coachNote: "Asking or checking for proof is the compulsion in disguise: relief now, more doubt later." };
    else if (/(replay|picture|remember|in my head|think back)/.test(t)) v = { kind: "mental_checking", anxietyDelta: 10, coachNote: "Replaying it in your head is checking, just invisible. The voice will find a gap." };
    else if (/(one more|let me just|again)/.test(t)) v = { kind: "giving_in", anxietyDelta: 5, coachNote: "Planning the compulsion feeds the urge. Try letting it stay unfinished." };
    else if (/(definitely|i know|i heard|i saw|exactly|spotless|100|i counted|i checked|i watched|they're clean|properly|turned it off|in order)/.test(t)) v = { kind: "arguing_logic", anxietyDelta: 8, coachNote: "Arguing keeps you in the debate. OCD always has one more 'but what if'." };
    else if (/(ocd|voice|allowed|anxious|uncomfortable|feeling|what if|not a fact|evidence)/.test(t)) v = { kind: "self_compassion", anxietyDelta: -15, coachNote: "You named it without obeying it, and let the feeling exist while you kept going." };
    else v = { kind: "acceptance", anxietyDelta: -18, coachNote: "You accepted not knowing. That's exactly what starves the doubt." };
  }
  const good = ["acceptance", "self_compassion"].includes(v.kind);
  const pool = BANK[p.scene].filter((x) => !p.recentThoughts.includes(x));
  const thought = good ? WEAK[Math.floor(Math.random() * WEAK.length)] : pool[Math.floor(Math.random() * pool.length)] ?? BANK[p.scene][0];
  return { verdict: v, thought, tactic: "doubt" };
}

// ---------- Outro / end ----------
async function outro() {
  G.leftAt = G.clock;
  setMode("cutscene");
  for (const p of ["explore", "dialog", "task", "exposure"]) $(`#deck-${p}`).classList.add("hidden");
  G.dir = 1;
  G.autoWalk = 1320;
  sfx.win();
  await sleep(2600);
  const late = Math.round(G.leftAt - LEAVE_BY);
  G.autoWalk = null;
  say([{ who: "LAX", text: late > 0 ? `${fmt(G.leftAt)}. ${late} minutes late. But I'm out the door.` : `${fmt(G.leftAt)}. Out the door. On time.` }], endGame);
}

async function endGame() {
  G.mode = "end";
  document.documentElement.style.setProperty("--anx", "0");
  show("#screen-end");
  const late = Math.round(G.leftAt - LEAVE_BY);
  const lost = G.perScene.reduce((m, p) => m + p.compulsions * OBJ.find((o) => o.id === p.task).comp.cost, 0);
  $("#end-title").textContent = G.comp === 0 ? "NOT ONE EXTRA CHECK" : G.res >= 6 ? "LOUD MORNING. YOU STILL WON." : "THE VOICE WAS LOUD TODAY";
  $("#end-sub").textContent = late > 0 ? `Out the door at ${fmt(G.leftAt)}, ${late} min late.` : `Out the door at ${fmt(G.leftAt)}, on time.`;
  $("#end-stats").innerHTML = `
    <div><b>${fmt(G.leftAt)}</b><small>${late > 0 ? `left ${late} min late` : "left on time"}</small></div>
    <div><b>${G.comp}</b><small>compulsion${G.comp === 1 ? "" : "s"} (~${lost} min lost)</small></div>
    <div><b>${G.res} / ${OCD_COUNT}</b><small>urges that passed on their own</small></div>
    <div><b>${heartsHTML(G.hearts, 18)}</b><small>energy left for work</small></div>`;
  drawChart();
  const stats = {
    leftHomeAt: fmt(G.leftAt), minutesLate: Math.max(0, late), compulsionsTotal: G.comp, minutesLostToCompulsions: lost,
    urgesThatPassedWithoutCompulsion: G.res, outOf: OCD_COUNT, energyHeartsLeft: G.hearts,
    perTask: G.perScene, playerReplies: G.replies.slice(-12), ocdVolumeAtEnd: +G.urge.toFixed(2),
  };
  let r = null;
  if (aiOnline) {
    try {
      const res = await fetch("/api/recap", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(stats) });
      if (res.ok) r = await res.json();
    } catch {}
  }
  r ??= localRecap(stats);
  const box = $("#recap"); box.innerHTML = "";
  const add = (tag, cls, label, text) => { const el = document.createElement(tag); if (cls) el.className = cls; if (label) el.innerHTML = `<b>${label}</b> `; el.appendChild(document.createTextNode(text)); box.appendChild(el); };
  add("h3", "", "", r.title); add("p", "", "", r.reflection); add("p", "", "STRONGEST MOMENT:", r.strongestMoment); add("p", "tip", "TRY TOMORROW:", r.tipForTomorrow);
}

function localRecap(s) {
  const best = s.playerReplies.find((r) => ["acceptance", "self_compassion"].includes(r.kind));
  return {
    title: s.compulsionsTotal ? "A loud morning, still survived" : "A quiet win",
    reflection: `You did ${s.compulsionsTotal} compulsions and let ${s.urgesThatPassedWithoutCompulsion} urges pass on their own. Every check bought a few seconds of relief and a louder voice. Every time you let it be, the wave peaked and fell without your help.`,
    strongestMoment: best ? `"${best.text}": you stopped debating the doubt and let it stay uncertain.` : "Every second you waited instead of checking counts.",
    tipForTomorrow: "Lock the door once, say “maybe, maybe not” out loud, and walk to the bus without looking back.",
  };
}

function drawChart() {
  const c = $("#chart"), x = c.getContext("2d");
  const Wc = c.width, Hc = c.height, P = 30;
  x.clearRect(0, 0, Wc, Hc);
  const pts = G.samples;
  if (pts.length < 2) return;
  const T = pts[pts.length - 1].t || 1, T0 = pts[0].t;
  const X = (t) => P + ((t - T0) / (T - T0 || 1)) * (Wc - 2 * P), Y = (a) => Hc - P - (a / 100) * (Hc - 2 * P);
  x.strokeStyle = "#d8c0a0"; x.lineWidth = 2;
  for (const a of [0, 50, 100]) { x.beginPath(); x.moveTo(P, Y(a)); x.lineTo(Wc - P, Y(a)); x.stroke(); }
  x.fillStyle = "#5a3a31"; x.font = "16px VT323, monospace";
  x.fillText("ANXIETY", 6, 18);
  const grad = x.createLinearGradient(0, Y(100), 0, Y(0));
  grad.addColorStop(0, "#c8483a"); grad.addColorStop(0.55, "#e0a040"); grad.addColorStop(1, "#4f9a6e");
  x.strokeStyle = grad; x.lineWidth = 4; x.lineJoin = "round";
  x.beginPath();
  let pen = false, lastScene = -1;
  for (const p of pts) {
    if (p.anx == null) { pen = false; continue; }
    if (!pen) { x.moveTo(X(p.t), Y(p.anx)); pen = true; } else x.lineTo(X(p.t), Y(p.anx));
  }
  x.stroke();
  for (const p of pts) if (p.scene != null && p.scene !== lastScene) {
    lastScene = p.scene;
    x.fillStyle = "#5a3a31"; x.fillText(OBJ[p.scene].id.toUpperCase(), X(p.t) + 2, Hc - 8);
  }
  for (const e of G.events) {
    x.fillStyle = e.type === "comp" ? "#c8483a" : "#4f9a6e"; x.strokeStyle = "#2b1b17"; x.lineWidth = 2;
    x.fillRect(X(e.t) - 5, Y(e.anx) - 5, 10, 10); x.strokeRect(X(e.t) - 5, Y(e.anx) - 5, 10, 10);
  }
}

// ---------- Particles ----------
function fx(color, n) {
  const [x, y] = G.view === "world" ? [G.x + 8, TOP_Y + 10] : EMIT[G.view] ?? [128, 72];
  burst(x, y, color, n);
}
function burst(x, y, color, n) {
  for (let i = 0; i < n; i++) G.parts.push({ view: G.view, x, y, vx: (Math.random() - 0.5) * 40, vy: -10 - Math.random() * 30, life: 0.8 + Math.random() * 0.5, color });
}

// ---------- HUD ----------
function fmt(min) {
  min = Math.round(min);
  const h24 = Math.floor(min / 60) % 24, m = min % 60;
  const h = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h}:${String(m).padStart(2, "0")} ${h24 < 12 ? "AM" : "PM"}`;
}

const HEART = [".XX.XX.", "XXXXXXX", "XXXXXXX", ".XXXXX.", "..XXX..", "...X..."];
function heartSVG(fill, size = 26) {
  let rects = "";
  HEART.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch !== "X") return;
    const col = fill >= 1 || (fill > 0 && x <= 3) ? (x + y < 3 ? "#ffc2cf" : "#f08aa0") : "#6b4a50";
    rects += `<rect x="${x}" y="${y}" width="1" height="1" fill="${col}"/>`;
  }));
  return `<svg viewBox="-0.5 -0.5 8 7" width="${size}" height="${size * 0.92}" shape-rendering="crispEdges"><path d="M0.5 0.5h3v1h-3zM3.5 0.5h3" fill="none"/>${rects}</svg>`;
}
function heartsHTML(h, size) {
  let s = "";
  for (let i = 0; i < 5; i++) s += heartSVG(clamp(h - i, 0, 1), size);
  return s;
}

let lastHearts = -1;
function renderHUD() {
  const a = G.anx / 100;
  document.documentElement.style.setProperty("--anx", a.toFixed(3));
  $("#anx-fill").style.height = `${G.anx}%`;
  $("#urge-fill").style.height = `${((G.urge - 0.5) / 2) * 100}%`;
  const [hm, ap] = fmt(G.clock).split(" ");
  $("#clock").textContent = hm; $("#ampm").textContent = ap;
  $(".clockbox").classList.toggle("late", G.clock > LEAVE_BY);
  if (G.hearts !== lastHearts) { $("#hearts").innerHTML = heartsHTML(G.hearts); lastHearts = G.hearts; }
  $("#btn-compulse").style.setProperty("--urge", ((G.urge - 0.5) / 2).toFixed(2));
  $("#viewport").classList.toggle("shake", G.anx > 82 && (G.mode === "exposure" || G.mode === "relief"));
  const pc = $("#portrait").getContext("2d");
  pc.clearRect(0, 0, 16, 13);
  pc.drawImage(headOnly(G.asleep ? "sleep" : G.anx > 60 ? "worry" : "open"), 0, 0);
}
function renderObjective() {
  const o = OBJ[G.obj];
  $("#obj-label").textContent = o ? o.label : "Go to work";
}

function toast(text, bad = false) {
  const t = $("#toast");
  t.textContent = text; t.className = bad ? "bad" : "";
  clearTimeout(toast.h);
  toast.h = setTimeout(() => t.classList.add("hidden"), 1800);
}

// ---------- Main loop ----------
const ctx = $("#world").getContext("2d");
ctx.imageSmoothingEnabled = false;
let last = performance.now();

function tick(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (G && G.mode !== "end" && $("#screen-game").classList.contains("active")) {
    update(dt);
    render();
  }
  requestAnimationFrame(tick);
}

function update(dt) {
  if (helpOpen) return; // paused while reading the help
  G.t += dt;
  const timed = ["explore", "task", "exposure", "relief", "passed"].includes(G.mode);
  if (timed) G.clock += MIN_PER_SEC * dt;

  // dialog typewriter
  if (G.mode === "dialog" && G.dialog) {
    const line = G.dialog.lines[G.dialog.i];
    if (G.dialog.shown < line.text.length) {
      const before = Math.floor(G.dialog.shown);
      G.dialog.shown = Math.min(line.text.length, G.dialog.shown + 50 * dt);
      if (Math.floor(G.dialog.shown) !== before && before % 3 === 0) blip();
      renderDialog();
    }
  }

  // walking
  G.moving = false;
  if (G.mode === "explore" && !G.asleep) {
    const dir = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    if (dir) {
      G.dir = dir; G.moving = true;
      G.x = clamp(G.x + dir * SPEED * dt, 4, 992);
    }
    G.anx = Math.max(0, G.anx - 8 * dt);
  }
  if (G.mode === "cutscene" && G.autoWalk) { G.moving = true; G.x += SPEED * 0.8 * dt; }
  if (G.moving) G.walkT += dt;

  // hold-to-scrub
  if (G.mode === "task" && G.task?.type === "hold" && G.holdE && !G.task.finished) {
    if (Math.random() < 0.3) fx("#e6f6ff", 1);
    setP(G.task.p + dt / G.task.dur);
    $("#task-fill").style.width = `${G.task.p * 100}%`;
  }

  // anxiety dynamics
  if (G.mode === "exposure" || G.mode === "relief") {
    G.et += dt;
    if (G.mode === "exposure") {
      const since = G.et - G.scene.spikeAt;
      if (since < 2) G.anx = Math.min(Math.max(G.anx, 94), G.anx + 4 * G.urge * dt);
      else G.anx -= (3.6 / (0.6 + 0.4 * G.urge)) * dt; // habituation: slower when the voice is loud
      G.anx = clamp(G.anx, 0, 100);
      G.scene.peak = Math.max(G.scene.peak, G.anx);
      if (G.anx >= 100) compulse(true);
      else if (G.anx <= 15) endScene(true);
      else if (!G.busy && G.et - G.scene.lastThoughtAt > 8) askVoice(null, false);
    }
    const lastS = G.samples[G.samples.length - 1];
    if (!lastS || G.et - lastS.t > 0.2) G.samples.push({ t: G.et, anx: G.anx, scene: G.obj });
  }

  // particles
  for (const p of G.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 40 * dt; p.life -= dt; }
  G.parts = G.parts.filter((p) => p.life > 0);
  if (G.bob) G.bob = Math.max(0, G.bob - dt);
  if (G.fadeT > 0) G.fadeT = Math.max(0, G.fadeT - dt);

  // camera
  const [lo, hi] = G.outside ? [1040, 1064] : [0, 1040 - W];
  const target = clamp(G.x + 8 - W / 2, lo, hi);
  G.cam += (target - G.cam) * Math.min(1, dt * 8);
  if (Math.abs(target - G.cam) > 300) G.cam = target;

  setMood(G.anx, G.mode === "exposure" || G.mode === "relief");
  renderHUD();
}

function roomOf(x) { return ROOMS.find((r) => x <= r.x1 + 2)?.name; }

function nearActive() {
  const o = OBJ[G.obj];
  return o && G.mode === "explore" && Math.abs(G.x + 8 - o.at) < 16 && (!G.asleep || o.id === "wake");
}

function render() {
  const cam = Math.round(G.cam);
  ctx.clearRect(0, 0, W, H);
  if (G.view !== "world") renderCloseup();
  else renderWorld(cam);

  // anxiety tint + static
  const a = G.anx / 100;
  if (a > 0.05) {
    ctx.fillStyle = `rgba(45, 10, 45, ${0.4 * a})`; ctx.fillRect(0, 0, W, H);
    if (a > 0.55) { ctx.fillStyle = "rgba(0,0,0,0.5)"; for (let i = 0; i < 60 * a; i++) ctx.fillRect((Math.random() * W) | 0, (Math.random() * H) | 0, 1, 1); }
  }

  // iris transition between the house and a close-up
  if (G.fadeT > 0) {
    const r = Math.max(0, (1 - G.fadeT / 0.4) * 150);
    ctx.fillStyle = "#1a0e0c"; ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.arc(W / 2, H / 2, r, 0, Math.PI * 2, true); ctx.fill("evenodd");
  }

  // bubble: over her head in the house, top-centre in a close-up
  if (!$("#bubble").classList.contains("hidden")) {
    const b = $("#bubble");
    if (G.view !== "world") { b.style.left = "46%"; b.style.top = "30%"; }
    else { b.style.left = `${clamp(((G.x + 8 - cam) / W) * 100, 26, 74)}%`; b.style.top = `${((TOP_Y - 6) / H) * 100}%`; }
  }
}

function renderCloseup() {
  const task = G.task ?? G.lastTask;
  drawCloseup(ctx, G.view, { G, task, t: G.t, anx: G.anx, mode: G.mode, sinceComp: G.t - G.compAt });
  for (const p of G.parts) if (p.view === G.view) { ctx.fillStyle = p.color; ctx.fillRect(Math.round(p.x), Math.round(p.y), 2, 2); }
}

function renderWorld(cam) {
  drawWorld(ctx, cam, G);

  const o = OBJ[G.obj];
  if (o && G.mode === "explore" && !nearActive()) drawArrow(ctx, o.at - cam, o.ay, G.t);
  if (o && G.mode === "explore" && !G.asleep && !G.outside) { // faded pointer when she's in the wrong room
    const here = roomOf(G.x + 8), there = roomOf(o.at);
    if (here && there && here !== there) { ctx.globalAlpha = 0.35; drawEdgeArrow(ctx, o.at < G.x + 8 ? -1 : 1, G.t); ctx.globalAlpha = 1; }
  }

  // Lax
  if (G.asleep) {
    drawSprite(ctx, headOnly("sleep"), 18 - cam, 66);
    ctx.fillStyle = "#d97a93"; ctx.fillRect(30 - cam, 78, 8, 14);
    if (Math.floor(G.t * 2) % 2) { ctx.fillStyle = "#2b1b17"; ctx.font = "8px Silkscreen, monospace"; ctx.fillText("z", 38 - cam, 64); ctx.fillText("Z", 44 - cam, 58); }
  } else {
    const frame = G.moving ? Math.floor(G.walkT * 8) % 2 : 0;
    const jitter = G.anx > 70 && G.mode === "exposure" ? Math.round(Math.random() * 2 - 1) : 0;
    const bob = G.bob ? Math.round(Math.sin(G.t * 30)) : 0;
    const face = G.anx > 60 ? "worry" : "open";
    drawSprite(ctx, girl({ outfit: G.outfit, feet: G.feet, frame, face }), G.x - cam + jitter, TOP_Y + bob, G.dir < 0);
  }
  for (const p of G.parts) if (p.view === "world") { ctx.fillStyle = p.color; ctx.fillRect(Math.round(p.x - cam), Math.round(p.y), 2, 2); }
  if (nearActive()) drawKeyHint(ctx, (G.asleep ? 30 : G.x + 8) - cam, (G.asleep ? 50 : TOP_Y - 14), "E");

}

// ---------- Audio ----------
const click = () => sfx.click();
const blip = () => sfx.blip();

// ---------- Input ----------
function onKey(k) {
  if (!G || helpOpen) return;
  if (G.mode === "dialog" && k === "E") return advanceDialog();
  if (G.mode === "explore" && k === "E") {
    if (nearActive()) { click(); startTask(); }
    return;
  }
  if (G.mode === "task") taskKey(k);
}
addEventListener("keydown", (e) => {
  if (e.key === "Escape" && helpOpen) return toggleHelp(false);
  if (helpOpen) return;
  if (document.activeElement === $("#reply")) return;
  const k = e.key.toLowerCase();
  const map = { arrowleft: "left", a: "left", arrowright: "right", d: "right", e: "E", " ": "E", enter: "E", 1: "1", 2: "2", 3: "3" };
  const m = map[k];
  if (!m) return;
  e.preventDefault();
  if (m === "left") keys.left = true;
  if (m === "right") keys.right = true;
  if (m === "E") G && (G.holdE = true);
  if (!e.repeat) onKey(m);
});
addEventListener("keyup", (e) => {
  const k = e.key.toLowerCase();
  if (k === "arrowleft" || k === "a") keys.left = false;
  if (k === "arrowright" || k === "d") keys.right = false;
  if (k === "e" || k === " " || k === "enter") G && (G.holdE = false);
});
document.querySelectorAll("[data-hold]").forEach((b) => {
  const dir = b.dataset.hold;
  b.addEventListener("pointerdown", (e) => { e.preventDefault(); keys[dir] = true; });
  for (const ev of ["pointerup", "pointerleave", "pointercancel"]) b.addEventListener(ev, () => (keys[dir] = false));
});
document.querySelectorAll("[data-tap]").forEach((b) => (b.onclick = () => onKey("E")));
$(".dialog").onclick = () => onKey("E");
$("#btn-compulse").onclick = () => compulse(false);
let helpOpen = false;
function toggleHelp(open) {
  helpOpen = open;
  $("#help").classList.toggle("hidden", !open);
  keys.left = keys.right = false;
  if (G) G.holdE = false;
  if (open) $(".help-body").scrollTop = 0;
}
$("#btn-help").onclick = () => toggleHelp(true);
$("#help-close").onclick = () => toggleHelp(false);
$("#help").onclick = (e) => { if (e.target.id === "help") toggleHelp(false); };
$("#reply-form").onsubmit = submitReply;
$("#btn-mute").onclick = () => { muted = !muted; setMuted(muted); $("#btn-mute").textContent = muted ? "×" : "♪"; };

function start() {
  initAudio(); startMusic();
  newGame();
  show("#screen-game");
  renderObjective();
  lastHearts = -1;
  say([
    { who: "ALARM", text: "BEEP. BEEP. BEEP. 7:30 AM." },
    { who: "LAX", text: "Okay. Normal morning. Brush, wash, skincare, dress, tea, keys, door. Out by 8:45." },
    { who: "THE VOICE", text: "Normal? Sure. We'll see." },
  ]);
}
$("#btn-start").onclick = start;
$("#btn-replay").onclick = start;

// title art
$("#title-girl").getContext("2d").drawImage(girl({ outfit: "pj" }), 0, 0);
$("#title-voice").getContext("2d").drawImage(voiceSprite(), 0, 0);
$("#voice-face").getContext("2d").drawImage(voiceSprite(), 0, 0);
setAi(!new URLSearchParams(location.search).has("offline")); // ?offline = built-in thoughts, no API credits
requestAnimationFrame(tick);
window.__G = () => G; window.__OBJ = OBJ;
