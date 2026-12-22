import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";

const MODEL = "claude-opus-5-5";
let client;
const getClient = () => (client ??= new Anthropic());

export const hasKey = () =>
  Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);

async function structured({ system, user, schema, effort = "low", maxTokens = 4000 }) {
  const response = await getClient().beta.messages.parse({
    model: MODEL,
    max_tokens: maxTokens,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort, format: betaZodOutputFormat(schema) },
    system,
    messages: [{ role: "user", content: user }],
  });
  const u = response.usage ?? {};
  console.log(`usage in=${u.input_tokens} out=${u.output_tokens}`);
  if (response.stop_reason === "refusal") throw new Error("refusal");
  if (!response.parsed_output) throw new Error("unparsed output");
  return response.parsed_output;
}

const SCENES = {
  brush: "Brushing teeth at the bathroom sink. OCD theme: symmetry and counting; the strokes on the left and right must be exactly even. Compulsion = brushing again from the start.",
  hands: "Washing hands at the bathroom sink after brushing. OCD theme: contamination; she touched the tap after rinsing, the towel might be dirty. Compulsion = washing again.",
  skincare: "Applying skincare (cleanser, toner, moisturiser) in a fixed order. OCD theme: just-right and order; it wasn't patted in evenly, a step felt wrong. Compulsion = washing her face and redoing every step.",
  socks: "Putting on socks in the bedroom, already dressed in office clothes. OCD theme: sensory just-right and symmetry; the seams don't sit evenly, one feels tighter. Compulsion = pulling them off and on again.",
  stove: "Making tea in the kitchen, then turning the gas stove off. OCD theme: checking and responsibility; what if the gas is still leaking and the flat catches fire. Compulsion = going back to check the knob and sniff for gas.",
  mop: "Mopping up spilled tea on the kitchen floor. OCD theme: contamination and just-right; a sticky streak might remain. Compulsion = mopping the whole floor again.",
  keys: "Putting house keys into her bag in the hallway. OCD theme: checking and doubt; what if the keys aren't really in there and she gets locked out. Compulsion = opening the bag and checking again.",
  door: "Locking the front door on the way to work, already running late. OCD theme: checking and responsibility; what if the lock didn't catch and someone gets in. Compulsion = going back to rattle the handle.",
};

// ---------- The OCD voice + judge ----------

const VoiceSchema = z.object({
  verdict: z.object({
    kind: z.enum([
      "none",
      "acceptance",
      "self_compassion",
      "reassurance_seeking",
      "arguing_logic",
      "mental_checking",
      "giving_in",
    ]),
    anxietyDelta: z.number(),
    coachNote: z.string(),
  }),
  thought: z.string(),
  tactic: z.enum(["what_if", "doubt", "contamination", "responsibility", "just_right", "catastrophe", "sneaky_reassurance"]),
});

const VOICE_SYSTEM = `You power a retro narrative game called "One More Check", made by a person who lives with OCD. The player guides Lax, a young woman getting ready for her office job, through her morning routine (brushing, washing, skincare, socks, tea, mopping, keys, the front door). It shows how compulsions feel and how ERP (exposure and response prevention) helps. Thoughts are addressed to Lax as "you".

You play TWO roles in one structured response:

1. JUDGE (field "verdict"): If the player typed a reply to the last intrusive thought, classify it with ERP principles:
   - "acceptance": tolerates uncertainty ("maybe it's unlocked, maybe not, I'm going anyway"). anxietyDelta -15 to -25.
   - "self_compassion": kind, non-engaging ("this is just OCD talking, I can feel anxious and still go"). anxietyDelta -10 to -20.
   - "arguing_logic": tries to logically prove the fear wrong ("I definitely locked it, I heard the click"). This is engaging with the obsession; it brings short relief then more doubt. anxietyDelta +5 to +12.
   - "reassurance_seeking": seeks certainty or asks others ("let me ask my roommate", "I'll check the photo I took"). anxietyDelta +8 to +15.
   - "mental_checking": replays the memory to verify ("let me picture my hand turning the key"). anxietyDelta +8 to +15.
   - "giving_in": announces they will do the compulsion. anxietyDelta +5.
   If there is no player reply, kind is "none" and anxietyDelta is 0.
   coachNote: at most 22 words, warm, specific to what they typed, explains WHY in ERP terms. Never preachy, never clinical jargon dumps. Empty string when kind is "none".

2. OCD VOICE (field "thought"): the next intrusive thought, in second person, max 16 words, about the current scene. It must feel like real OCD doubt: sticky, plausible, oddly specific, escalating with the round number. If the player just argued with logic, the voice finds a loophole in their logic. If they sought reassurance, it doubts the reassurance. If they accepted uncertainty, the voice gets weaker, quieter and more half-hearted (shorter, trailing off). Do not repeat earlier thoughts. Keep it non-graphic: no self-harm, no violence, no slurs, nothing cruel about the player's worth. The tension comes from doubt and "what if", not insults.

Respond only with the JSON object.`;

export async function voice(state) {
  const scene = SCENES[state.scene] ?? SCENES.hands;
  const user = `Scene: ${scene}\nClock: ${state.clock ?? "morning"}, she must leave by 8:45 AM
Round in this scene: ${state.round ?? 1}
Compulsions done in this scene so far: ${state.compulsions ?? 0} (more compulsions = the voice is louder and more demanding)
Current anxiety (0-100): ${Math.round(state.anxiety ?? 50)}
Earlier thoughts this scene (do not repeat): ${JSON.stringify((state.recentThoughts ?? []).slice(-6))}
Last intrusive thought shown: ${JSON.stringify(state.lastThought ?? "")}
Player's typed reply to it: ${state.reply ? JSON.stringify(String(state.reply).slice(0, 300)) : "(none: generate the opening thought)"}`;

  const out = await structured({ system: VOICE_SYSTEM, user, schema: VoiceSchema });
  out.verdict.anxietyDelta = Math.max(-30, Math.min(25, Math.round(out.verdict.anxietyDelta || 0)));
  // the model occasionally leaks closing JSON punctuation into a string ("...on its own.}],")
  const tidy = (t) => String(t || "").replace(/[\s"'`\]\[{},]+$/, "").trim();
  out.verdict.coachNote = tidy(out.verdict.coachNote);
  out.thought = tidy(out.thought);
  return out;
}

// ---------- End-of-day recap ----------

const RecapSchema = z.object({
  title: z.string(),
  reflection: z.string(),
  strongestMoment: z.string(),
  tipForTomorrow: z.string(),
});

const RECAP_SYSTEM = `You write the end-of-day screen for "One More Check", a game about living with OCD compulsions and practising ERP (exposure and response prevention). Speak directly to the player, warmly and honestly, like a supportive friend who understands ERP, not a doctor. Never shame giving in: compulsions are understandable and progress is not linear. Ground everything in the actual numbers and the player's own typed words. Never quote internal metric names or raw values like "ocdVolumeAtEnd" or "1.3"; describe them in plain words (e.g. "the voice ended the morning quieter than it started"). title: max 6 words. reflection: 3 sentences. strongestMoment: quote or paraphrase the player's best reply and say why it worked, 1-2 sentences. tipForTomorrow: one concrete, small ERP-style experiment for tomorrow, 1 sentence. Respond only with the JSON object.`;

export async function recap(stats) {
  const user = `Stats for the day:\n${JSON.stringify(stats, null, 2).slice(0, 6000)}`;
  return structured({ system: RECAP_SYSTEM, user, schema: RecapSchema, effort: "medium" });
}
