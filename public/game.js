// One More Check: a day inside my OCD.
const $ = (s) => document.querySelector(s);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const GAME_MIN_PER_SEC = 0.4; // in-game minutes per real second
const COMMUTE_MIN = 25;

const SCENES = [
  {
    id: "hands", start: 7 * 60 + 50, deadline: 9 * 60 + 30, deadlineLabel: "Class at 9:30 AM",
    title: "Wash hands", time: "7:50 AM",
    inter: "Leaving for class soon. I've already washed my hands once. But did I do it properly?",
    art: "🚰", instr: "Hold the button (or Space) to scrub your hands", task: "hold",
    compLabel: "Wash again", compCost: 5,
    compMsg: "You wash them again. Soap, scrub, count to twenty. Relief… for now.",
    okMsg: "Your hands didn't feel 'clean enough'. You left anyway, and the feeling faded.",
    chips: [
      "Maybe they're not perfectly clean. I'm going anyway.",
      "I scrubbed for 20 seconds, I know they're clean.",
      "Let me picture washing them, step by step.",
      "That's just OCD talking. I can feel gross and still leave.",
    ],
  },
  {
    id: "drawer", deadline: 9 * 60 + 30, deadlineLabel: "Class at 9:30 AM",
    title: "Lock the drawer", time: "8:05 AM",
    inter: "Laptop and documents go in the drawer. I lock it. I always lock it. So why does it never feel locked?",
    art: "🗄️🔓", instr: "Tap to lock the drawer", task: "tap",
    compLabel: "Tug the lock again", compCost: 3,
    compMsg: "You go back and tug it. Locked. You tug it once more, just to be sure.",
    okMsg: "You walked away from the drawer without the click feeling 'right'. You survived it.",
    chips: [
      "Maybe it's unlocked. I can live with not knowing.",
      "I definitely heard the click, so it's locked.",
      "I'll ask my roommate to check it for me.",
      "This doubt is uncomfortable, and it's allowed to be here.",
    ],
  },
  {
    id: "door", deadline: 9 * 60 + 30, deadlineLabel: "Class at 9:30 AM",
    title: "Close the door", time: "8:15 AM",
    inter: "Last thing before I leave: close the door, lock it, go. Simple. It's never simple.",
    art: "🚪", instr: "Close the door, then lock it", task: "tap2",
    compLabel: "Walk back & check handle", compCost: 6,
    compMsg: "You walk back up the stairs and rattle the handle. It's locked. It was always locked.",
    okMsg: "You kept walking. The 'what if' got quieter with every step.",
    chips: [
      "Maybe, maybe not. I'm going to class.",
      "I remember turning the key twice, it's fine.",
      "Let me replay locking it in my head once more.",
      "I'm anxious, and I'm choosing to keep walking.",
    ],
  },
  {
    id: "reels", start: 23 * 60 + 20, deadline: 24 * 60, deadlineLabel: "Sleep by 12:00 AM",
    title: "One more reel", time: "11:20 PM",
    inter: "In bed. Phone in hand. One reel scrolls past too fast and now it feels unfinished, like an itch.",
    art: "phone", instr: "Scroll to the next reel", task: "scroll",
    compLabel: "Rewatch that reel", compCost: 2,
    compMsg: "You scroll back and watch it again. And again, until it feels 'just right'. It doesn't.",
    okMsg: "You let the reel stay 'unfinished'. The itch faded, and you put the phone down.",
    chips: [
      "It's okay if I never see it properly.",
      "I'll just rewatch it once so I can sleep.",
      "I know exactly what was in it, I saw enough.",
      "The 'not right' feeling is OCD. I'll let it sit.",
    ],
  },
];

// ---------- State ----------
let G;
let aiOnline = true;
let muted = false;
let audio;

function newGame() {
  G = {
    idx: 0, clock: SCENES[0].start, urge: 1.0, anx: 0, phase: "idle",
    comp: 0, res: 0, t: 0, token: 0, busy: false,
    samples: [], events: [], replies: [], perScene: [],
    arrival: null, sleepAt: null,
    scene: null,
  };
}

// ---------- Screens ----------
function show(id) {
  document.querySelectorAll(".screen").forEach((s) => s.classList.remove("active"));
  $(id).classList.add("active");
}

function fmt(min) {
  min = Math.round(min);
  const h24 = Math.floor(min / 60) % 24, m = min % 60;
  const h = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h}:${String(m).padStart(2, "0")} ${h24 < 12 ? "AM" : "PM"}`;
}

// ---------- Flow ----------
async function startScene(i) {
  G.idx = i;
  const s = SCENES[i];
  if (s.start) G.clock = s.start;
  G.token++;
  G.busy = false;
  G.scene = { compulsions: 0, round: 0, thoughts: [], lastThought: "", peak: 0, spikeAt: 0, lastThoughtAt: 0, startT: null };
  G.phase = "inter";

  $("#inter-time").textContent = fmt(G.clock);
  $("#inter-title").textContent = s.title;
  let pre = "";
  if (s.id === "reels" && G.arrival != null) {
    const late = Math.round(G.arrival - SCENES[0].deadline);
    pre = late > 0 ? `This morning you reached class at ${fmt(G.arrival)}, ${late} min late. ` : `This morning you reached class at ${fmt(G.arrival)}, on time. `;
    pre += "The day passes. ";
  }
  $("#inter-text").textContent = pre + s.inter;
  show("#screen-inter");
}

function enterScene() {
  const s = SCENES[G.idx];
  show("#screen-game");
  G.phase = "task";
  G.anx = Math.max(0, G.anx * 0.3);
  $("#hud-clock-label").textContent = s.deadlineLabel;
  $("#thought-wrap").classList.add("hidden");
  $("#exposure-controls").classList.add("hidden");
  $("#verdict").classList.add("hidden");
  $("#echoes").innerHTML = "";
  $("#scene-instruction").textContent = s.instr;
  $("#compulse-label").textContent = s.compLabel;
  $("#chips").innerHTML = "";
  for (const c of s.chips) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = c;
    b.onclick = () => { $("#reply").value = c; submitReply(); };
    $("#chips").appendChild(b);
  }
  renderTask(s);
}

function renderTask(s) {
  const art = $("#scene-art"), ctl = $("#task-controls");
  ctl.innerHTML = "";
  art.innerHTML = s.art === "phone" ? phoneHTML() : s.art;

  if (s.task === "hold") {
    const b = document.createElement("button");
    b.className = "hold-btn";
    b.innerHTML = `<div class="fill"></div><span>🧼 Hold to scrub</span>`;
    ctl.appendChild(b);
    let p = 0, holding = false, last = 0;
    const step = (ts) => {
      if (!holding || G.phase !== "task") return;
      const dt = last ? (ts - last) / 1000 : 0; last = ts;
      p = Math.min(1, p + dt / 2.5);
      b.querySelector(".fill").style.width = `${p * 100}%`;
      if (Math.random() < 0.25) spawnBubble();
      if (p >= 1) { holding = false; window.onkeyup = window.onkeydown = null; art.textContent = "🙌"; setTimeout(startExposure, 500); return; }
      requestAnimationFrame(step);
    };
    const down = (e) => { e.preventDefault(); if (!holding) { holding = true; last = 0; requestAnimationFrame(step); } };
    const up = () => { holding = false; };
    b.addEventListener("pointerdown", down);
    b.addEventListener("pointerup", up);
    b.addEventListener("pointerleave", up);
    window.onkeydown = (e) => { if (e.code === "Space" && document.activeElement.tagName !== "INPUT") down(e); };
    window.onkeyup = (e) => { if (e.code === "Space") up(); };
  } else if (s.task === "tap") {
    const b = button("🔒 Lock it", () => {
      b.disabled = true; art.innerHTML = `🗄️<span class="turn">🔒</span>`; click();
      setTimeout(startExposure, 700);
    });
    ctl.appendChild(b);
  } else if (s.task === "tap2") {
    const b = button("Close the door", () => {
      art.textContent = "🚪"; click(); b.remove();
      $("#scene-instruction").textContent = "Now lock it";
      const k = button("🔑 Lock it", () => { k.disabled = true; art.innerHTML = `🚪<span class="turn">🔑</span>`; click(); setTimeout(startExposure, 700); });
      ctl.appendChild(k);
    });
    ctl.appendChild(b);
  } else if (s.task === "scroll") {
    let n = 0;
    const b = button("⬇ Next reel", () => {
      n++; nextReel(n >= 3 ? 80 : 350);
      if (n >= 3) {
        b.disabled = true;
        $("#scene-instruction").textContent = "Wait. That one flew past. You didn't really see it.";
        setTimeout(startExposure, 900);
      }
    });
    ctl.appendChild(b);
  }
}

const REELS = ["🐈", "🍜", "🏏", "🎸", "🌧️", "🐕", "🎬", "🌄"];
function phoneHTML() {
  return `<div class="phone"><div class="reel" id="reel">${REELS[0]}</div></div>`;
}
let reelI = 0;
function nextReel(speed, dir = 1) {
  const r = $("#reel"); if (!r) return;
  r.style.transition = `transform ${speed}ms ease`;
  r.style.transform = `translateY(${-dir * 100}%)`;
  setTimeout(() => {
    reelI = (reelI + dir + REELS.length) % REELS.length;
    r.textContent = REELS[reelI];
    r.style.transition = "none";
    r.style.transform = `translateY(${dir * 100}%)`;
    requestAnimationFrame(() => { r.style.transition = `transform ${speed}ms ease`; r.style.transform = "translateY(0)"; });
  }, speed);
}

function button(label, fn) {
  const b = document.createElement("button");
  b.className = "primary"; b.textContent = label; b.onclick = fn;
  return b;
}

function spawnBubble() {
  const art = $("#scene-art");
  const el = document.createElement("span");
  el.className = "bubble"; el.textContent = "🫧";
  el.style.left = `${20 + Math.random() * 60}%`; el.style.top = "40%";
  art.appendChild(el);
  setTimeout(() => el.remove(), 1400);
}

// ---------- Exposure: the core loop ----------
function startExposure() {
  if (G.phase !== "task") return;
  const s = SCENES[G.idx];
  $("#task-controls").innerHTML = "";
  $("#scene-instruction").textContent = "Done. You can leave now. But…";
  G.phase = "exposure";
  G.scene.startT = G.t;
  G.anx = clamp(40 + 18 * G.urge, 0, 92);
  G.scene.peak = G.anx;
  G.scene.spikeAt = G.t;
  $("#thought-wrap").classList.remove("hidden");
  $("#exposure-controls").classList.remove("hidden");
  $("#resist-hint").innerHTML = "Not doing anything <em>is</em> resisting. Watch the meter.";
  askVoice(null, true);
}

function compulse(forced = false) {
  if (G.phase !== "exposure") return;
  const s = SCENES[G.idx];
  G.comp++;
  G.scene.compulsions++;
  G.urge = clamp(G.urge + 0.3, 0.5, 2.5);
  G.clock += s.compCost;
  G.events.push({ t: G.t, type: "comp" });
  G.phase = "relief";
  G.token++; // drop any in-flight thought
  G.busy = false;
  G.anx = 18;
  $("#verdict").classList.add("hidden");
  $("#scene-art").classList.add("shake");
  if (s.id === "hands") for (let i = 0; i < 8; i++) setTimeout(spawnBubble, i * 90);
  if (s.id === "reels") nextReel(250, -1);
  click();
  banner(forced ? `It got too loud. You gave in. ${s.compMsg}` : s.compMsg, true);
  setTimeout(() => {
    $("#scene-art").classList.remove("shake");
    if (G.scene.compulsions >= 6) {
      banner("You finally drag yourself away. It took everything, and you're late.", true);
      return endScene(false);
    }
    // the doubt comes back, stronger
    G.phase = "exposure";
    G.anx = clamp(G.scene.peak + 6 + 4 * G.urge, 0, 90);
    G.scene.peak = G.anx;
    G.scene.spikeAt = G.t;
    $("#resist-hint").textContent = "Relief lasted about two seconds. Notice how the doubt came back higher?";
    askVoice(null, false);
  }, 2300);
}

function endScene(passed) {
  const s = SCENES[G.idx];
  G.phase = "done";
  G.token++;
  G.perScene.push({ scene: s.id, compulsions: G.scene.compulsions, secondsInExposure: Math.round(G.t - (G.scene.startT ?? G.t)), urgePassedOnItsOwn: passed });
  if (passed) {
    G.res++;
    G.urge = clamp(G.urge - 0.3, 0.5, 2.5);
    G.events.push({ t: G.t, type: "pass" });
    banner(s.okMsg + " OCD got a little quieter.", false);
  }
  $("#exposure-controls").classList.add("hidden");
  setTimeout(() => {
    if (s.id === "door") G.arrival = G.clock + COMMUTE_MIN;
    if (s.id === "reels") G.sleepAt = G.clock;
    if (G.idx + 1 < SCENES.length) startScene(G.idx + 1);
    else endGame();
  }, 3000);
}

function banner(text, bad) {
  const v = $("#verdict");
  v.className = `verdict ${bad ? "bad" : "good"}`;
  v.innerHTML = "";
  v.textContent = text;
}

// ---------- The AI voice ----------
async function askVoice(reply, opening) {
  if (G.busy) return;
  const s = SCENES[G.idx];
  const token = G.token;
  G.busy = true;
  G.scene.round++;
  const th = $("#thought");
  if (!reply) { th.classList.add("loading"); }
  $("#reply").disabled = true;

  const payload = {
    scene: s.id, round: G.scene.round, compulsions: G.scene.compulsions,
    anxiety: G.anx, recentThoughts: G.scene.thoughts, lastThought: G.scene.lastThought, reply,
  };
  let out = null;
  if (aiOnline) {
    try {
      const r = await fetch("/api/voice", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) });
      if (r.ok) out = await r.json();
      else if (r.status === 503) setAi(false);
    } catch { /* network: fall back */ }
  }
  if (!out) { await sleep(500); out = localVoice(payload); }
  if (token !== G.token) return; // scene moved on
  G.busy = false;
  $("#reply").disabled = false;
  th.classList.remove("loading");

  const v = out.verdict;
  const good = v && ["acceptance", "self_compassion"].includes(v.kind);
  if (reply && v && v.kind !== "none") {
    G.anx = clamp(G.anx + v.anxietyDelta, 0, 100);
    if (v.anxietyDelta > 0) G.scene.spikeAt = G.t - 1.5; // brief re-rise
    G.replies.push({ scene: s.id, text: reply, kind: v.kind });
    const el = $("#verdict");
    el.className = `verdict ${good ? "good" : "bad"}`;
    el.innerHTML = `<b>${v.kind.replace(/_/g, " ")} ${v.anxietyDelta > 0 ? "+" : ""}${v.anxietyDelta}</b>`;
    el.appendChild(document.createTextNode(v.coachNote));
  } else if (!opening) {
    G.anx = Math.min(Math.max(G.anx, 94), G.anx + 4 * G.urge);
  }

  if (G.scene.lastThought) echo(G.scene.lastThought);
  G.scene.lastThought = out.thought;
  G.scene.thoughts.push(out.thought);
  G.scene.lastThoughtAt = G.t;
  $("#thought-text").textContent = out.thought;
  th.classList.toggle("weak", good);
  th.style.animation = "none"; th.offsetHeight; th.style.animation = "";
}

function submitReply(e) {
  e?.preventDefault();
  const text = $("#reply").value.trim();
  if (!text || G.phase !== "exposure" || G.busy) return;
  $("#reply").value = "";
  $("#thought").classList.add("loading");
  askVoice(text, false);
}

function echo(text) {
  const el = document.createElement("span");
  el.textContent = text;
  el.style.left = `${Math.random() * 60}%`;
  el.style.top = `${10 + Math.random() * 75}%`;
  $("#echoes").appendChild(el);
  setTimeout(() => el.remove(), 7000);
}

function setAi(on) {
  aiOnline = on;
  $("#ai-status").textContent = on ? "· AI voice: live" : "· AI voice: offline (built-in thoughts)";
}

// ---------- Offline fallback (game always works) ----------
const BANK = {
  hands: ["What if there's still soap residue you missed between your fingers?", "You touched the tap AFTER washing. So they're dirty again.", "Twenty seconds? Did you actually count, or just feel like you did?", "You'll touch your face in class. Think about what's on your hands.", "The left hand got less scrubbing. You know it did.", "Just once more. Properly this time. Then you'll feel fine."],
  drawer: ["Did the lock actually catch, or did it just sound like it?", "What if someone opens it while you're gone? Your laptop, your documents…", "You were distracted when you locked it. You weren't paying attention.", "Tug it once. Just once. It takes two seconds.", "The key turned, but did it turn all the way?", "If something's stolen, it'll be your fault for not checking."],
  door: ["Did you hear the click, or are you remembering yesterday's click?", "The handle might look locked but not be locked.", "Your roommate's stuff is in there too. Imagine telling them.", "You're halfway down the stairs. Going back takes one minute.", "What if the latch didn't catch because you pulled it too fast?", "You'll think about this all through class unless you check."],
  reels: ["That reel didn't feel finished. It'll bother you all night.", "What if you missed something important in it?", "Watch it once more, properly, and then you can sleep.", "It went too fast. It doesn't count as watched.", "The feeling won't go away until it feels right.", "Just one rewatch. What's the harm?"],
};
const WEAK = ["…but maybe it's fine.", "Whatever. Maybe.", "…are you sure? …fine.", "…"];

function localVoice(p) {
  let verdict = { kind: "none", anxietyDelta: 0, coachNote: "" };
  if (p.reply) {
    const t = p.reply.toLowerCase();
    if (/(ask|check|photo|confirm|text (my|him|her)|call)/.test(t)) verdict = { kind: "reassurance_seeking", anxietyDelta: 10, coachNote: "Asking someone else to check is the compulsion in disguise: relief now, more doubt later." };
    else if (/(rewatch|wash (it|them) again|once more so|just once)/.test(t)) verdict = { kind: "giving_in", anxietyDelta: 5, coachNote: "Planning the compulsion feeds the urge. Try letting it be unfinished." };
    else if (/(picture|replay|remember|think back|in my head|step by step)/.test(t)) verdict = { kind: "mental_checking", anxietyDelta: 10, coachNote: "Replaying it in your head is checking, just invisible. The doubt will find a gap." };
    else if (/(definitely|i know|i heard|i saw|for sure|100|already|clean|it's locked|it is locked|exactly)/.test(t)) verdict = { kind: "arguing_logic", anxietyDelta: 8, coachNote: "Arguing with OCD keeps you in the debate. It always has one more 'but what if'." };
    else if (/(ocd|thought|feeling|allowed|anxious|uncomfortable|choos|kind)/.test(t)) verdict = { kind: "self_compassion", anxietyDelta: -15, coachNote: "Naming it without obeying it. You let the feeling exist and kept going." };
    else verdict = { kind: "acceptance", anxietyDelta: -18, coachNote: "You accepted not knowing. That's exactly what starves the doubt." };
  }
  const good = ["acceptance", "self_compassion"].includes(verdict.kind);
  const pool = BANK[p.scene].filter((x) => !p.recentThoughts.includes(x));
  const thought = good ? WEAK[Math.floor(Math.random() * WEAK.length)] : (pool[Math.floor(Math.random() * pool.length)] ?? BANK[p.scene][0]);
  return { verdict, thought, tactic: "doubt" };
}

// ---------- Main loop ----------
let lastTick = performance.now();
function tick(now) {
  const dt = Math.min(0.25, (now - lastTick) / 1000);
  lastTick = now;
  if (G && ["task", "exposure", "relief"].includes(G.phase)) {
    G.t += dt;
    G.clock += GAME_MIN_PER_SEC * dt;
    if (G.phase === "exposure") {
      const since = G.t - G.scene.spikeAt;
      if (since < 2.0) G.anx = Math.min(Math.max(G.anx, 94), G.anx + 4 * G.urge * dt); // the spike (natural rise caps at 94)
      else G.anx -= (2.8 / (0.6 + 0.4 * G.urge)) * dt; // habituation: slower when OCD is loud
      G.anx = clamp(G.anx, 0, 100);
      G.scene.peak = Math.max(G.scene.peak, G.anx);
      if (G.anx >= 100) compulse(true);
      else if (G.anx <= 15) endScene(true);
      else if (!G.busy && G.t - G.scene.lastThoughtAt > 9) askVoice(null, false);
    }
    if (!G.samples.length || G.t - G.samples[G.samples.length - 1].t > 0.25) G.samples.push({ t: G.t, anx: G.anx, scene: G.idx });
    renderHUD();
  }
  requestAnimationFrame(tick);
}

function renderHUD() {
  const a = G.anx / 100, s = SCENES[G.idx];
  document.documentElement.style.setProperty("--anx", a.toFixed(3));
  $("#anx-fill").style.width = `${G.anx}%`;
  $("#anx-fill").style.backgroundPosition = `${100 - G.anx}% 0`;
  $("#anx-num").textContent = Math.round(G.anx);
  $("#hud-clock").textContent = fmt(G.clock);
  const projected = s.id === "reels" ? G.clock : G.clock + COMMUTE_MIN;
  $("#hud-clock").classList.toggle("late", projected > s.deadline);
  const dots = Math.round(((G.urge - 0.5) / 2) * 4) + 1;
  $("#hud-urge").textContent = "●".repeat(dots) + "○".repeat(5 - dots);
  $("#hud-comp").textContent = G.comp;
  $("#hud-res").textContent = G.res;
  $("#btn-compulse").style.setProperty("--urge", ((G.urge - 0.5) / 2).toFixed(2));
  $("#scene-art").classList.toggle("shake", G.anx > 82 || $("#scene-art").classList.contains("shake") && G.phase === "relief");
  document.body.classList.toggle("blur", G.anx > 60);
}

// ---------- Heartbeat ----------
function initAudio() {
  if (audio) return;
  try { audio = new AudioContext(); } catch { return; }
  const beat = () => {
    const active = G && ["exposure", "relief", "task"].includes(G.phase);
    if (active && !muted && audio.state === "running") { thump(0); thump(0.16); }
    const bpm = 55 + (G ? G.anx : 0) * 0.85;
    setTimeout(beat, 60000 / bpm);
  };
  beat();
}
function thump(delay) {
  const t = audio.currentTime + delay;
  const o = audio.createOscillator(), g = audio.createGain();
  o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.12);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25 + 0.35 * (G.anx / 100), t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);
  o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 0.2);
}
function click() {
  if (!audio || muted) return;
  const t = audio.currentTime, o = audio.createOscillator(), g = audio.createGain();
  o.type = "square"; o.frequency.setValueAtTime(900, t);
  g.gain.setValueAtTime(0.08, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
  o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 0.06);
}

// ---------- End ----------
async function endGame() {
  G.phase = "end";
  document.documentElement.style.setProperty("--anx", "0");
  document.body.classList.remove("blur");
  show("#screen-end");
  const late = Math.round(G.arrival - SCENES[0].deadline);
  const lateSleep = Math.round(G.sleepAt - SCENES[3].deadline);
  $("#end-title").textContent = G.comp === 0 ? "You didn't check once today." : G.res >= 3 ? "Harder than it looks, and you did it." : "OCD was loud today.";
  $("#end-stats").innerHTML = `
    <div><b>${fmt(G.arrival)}</b><small>${late > 0 ? `reached class, ${late} min late` : "reached class on time"}</small></div>
    <div><b>${fmt(G.sleepAt)}</b><small>${lateSleep > 0 ? `asleep, ${lateSleep} min past midnight` : "asleep before midnight"}</small></div>
    <div><b>${G.comp}</b><small>compulsions (~${totalCost()} min lost)</small></div>
    <div><b>${G.res} / 4</b><small>urges that passed on their own</small></div>`;
  drawChart();
  const stats = {
    arrivedAtClass: fmt(G.arrival), minutesLateToClass: Math.max(0, late),
    fellAsleepAt: fmt(G.sleepAt), compulsionsTotal: G.comp, urgesThatPassedWithoutCompulsion: G.res,
    perScene: G.perScene, playerReplies: G.replies.slice(-12), ocdVolumeAtEndOfDay: +G.urge.toFixed(2),
  };
  let r = null;
  if (aiOnline) {
    try {
      const res = await fetch("/api/recap", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(stats) });
      if (res.ok) r = await res.json();
    } catch {}
  }
  r ??= localRecap(stats);
  $("#recap").innerHTML = "";
  const h = document.createElement("h3"); h.textContent = r.title;
  const p1 = document.createElement("p"); p1.textContent = r.reflection;
  const p2 = document.createElement("p"); p2.innerHTML = "<b>Your strongest moment:</b> "; p2.appendChild(document.createTextNode(r.strongestMoment));
  const p3 = document.createElement("p"); p3.className = "tip"; p3.innerHTML = "<b>Try tomorrow:</b> "; p3.appendChild(document.createTextNode(r.tipForTomorrow));
  $("#recap").append(h, p1, p2, p3);
}

function totalCost() {
  let m = 0;
  G.perScene.forEach((p, i) => (m += p.compulsions * SCENES[i].compCost));
  return m;
}

function localRecap(s) {
  const best = s.playerReplies.find((r) => ["acceptance", "self_compassion"].includes(r.kind));
  return {
    title: s.compulsionsTotal ? "A loud day, still survived" : "A quiet win",
    reflection: `You did ${s.compulsionsTotal} compulsions and let ${s.urgesThatPassedWithoutCompulsion} urges pass on their own. Every check bought a few seconds of relief and a louder voice. Every time you sat with it, the wave peaked and fell without your help.`,
    strongestMoment: best ? `"${best.text}": you stopped debating the doubt and let it be uncertain.` : "Each time you waited instead of checking, even for a few seconds, counts.",
    tipForTomorrow: "Lock the door once, say “maybe, maybe not” out loud, and walk away without looking back.",
  };
}

function drawChart() {
  const c = $("#chart"), x = c.getContext("2d");
  const W = c.width, H = c.height, P = 30;
  x.clearRect(0, 0, W, H);
  const pts = G.samples;
  if (!pts.length) return;
  const T = pts[pts.length - 1].t || 1;
  const X = (t) => P + (t / T) * (W - 2 * P), Y = (a) => H - P - (a / 100) * (H - 2 * P);
  x.strokeStyle = "#262b36"; x.lineWidth = 1;
  for (const a of [0, 50, 100]) { x.beginPath(); x.moveTo(P, Y(a)); x.lineTo(W - P, Y(a)); x.stroke(); }
  x.fillStyle = "#9097a6"; x.font = "12px system-ui";
  x.fillText("anxiety", 4, 14);
  // scene labels
  let lastScene = -1;
  for (const p of pts) if (p.scene !== lastScene) { lastScene = p.scene; x.fillText(SCENES[p.scene].title, X(p.t) + 4, H - 8); x.strokeStyle = "#262b36"; x.beginPath(); x.moveTo(X(p.t), P); x.lineTo(X(p.t), H - P); x.stroke(); }
  const grad = x.createLinearGradient(0, Y(100), 0, Y(0));
  grad.addColorStop(0, "#ff5d6c"); grad.addColorStop(0.5, "#f2b84b"); grad.addColorStop(1, "#5fd3a5");
  x.strokeStyle = grad; x.lineWidth = 2.5; x.beginPath();
  pts.forEach((p, i) => (i ? x.lineTo(X(p.t), Y(p.anx)) : x.moveTo(X(p.t), Y(p.anx))));
  x.stroke();
  for (const e of G.events) {
    const near = pts.reduce((b, p) => (Math.abs(p.t - e.t) < Math.abs(b.t - e.t) ? p : b), pts[0]);
    x.fillStyle = e.type === "comp" ? "#ff5d6c" : "#5fd3a5";
    x.beginPath(); x.arc(X(e.t), Y(e.type === "comp" ? Math.max(near.anx, 60) : near.anx), 6, 0, 7); x.fill();
  }
}

// ---------- Wire up ----------
$("#btn-start").onclick = () => { initAudio(); audio?.resume(); newGame(); startScene(0); };
$("#btn-inter").onclick = () => enterScene();
$("#btn-compulse").onclick = () => compulse(false);
$("#reply-form").onsubmit = submitReply;
$("#btn-replay").onclick = () => { newGame(); startScene(0); };
$("#btn-mute").onclick = () => { muted = !muted; $("#btn-mute").textContent = muted ? "🔇" : "🔊"; };
setAi(true);
requestAnimationFrame(tick);
