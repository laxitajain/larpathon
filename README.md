# One More Check 🔁

**A day inside my OCD, as a playable game.** Built for LARPATHON (Dec 22, 2026).

I live with OCD. I re-wash my hands, go back to tug my drawer lock, re-check the door handle, and rewatch reels until they feel "just right". This game puts you through that day, with Claude playing the intrusive voice in my head.

## How it plays

| Game element | The real problem | How you face it |
|---|---|---|
| **Anxiety meter** | After every ordinary task (wash, lock, close, scroll), doubt spikes. | Watch it peak and fall on its own if you don't feed it. |
| **The compulsion button** | Checking gives instant relief, but the doubt returns *higher*, and the button grows and pulses as the urge gets stronger. | Every press costs clock time and makes the OCD louder. |
| **Talk back** | The voice argues, finds loopholes, asks "what if". | Type a reply. Claude judges it with ERP principles: arguing or seeking reassurance feeds the doubt (+anxiety); accepting uncertainty starves it (−anxiety). The voice adapts and grows weaker when you accept. |
| **The clock** | Compulsions make me late to class and late to sleep. | Resist to reach class by 9:30 AM and sleep by midnight. |
| **OCD volume** | Each compulsion strengthens the next urge; each resisted urge weakens it. | Carries across the whole day. |
| **End-of-day chart** | | Shows your anxiety curve: the *sawtooth* of checking vs. the *habituation slope* of resisting, plus a personalised AI reflection. |

## AI use

- `/api/voice` → Claude (`claude-opus-5-5`, structured outputs) acts as **judge + adversary** in one call: it classifies your reply (acceptance / self-compassion / arguing / reassurance-seeking / mental checking / giving in), returns an anxiety delta and a coaching note, and generates the next intrusive thought adapted to what you just said.
- `/api/recap` → writes an end-of-day reflection grounded in your stats and your own words.
- If the API is unavailable the game falls back to a built-in thought bank and keyword judge, so it always runs.

## Run locally

```bash
npm install
echo "ANTHROPIC_API_KEY=sk-ant-..." > .env   # optional; without it the game uses offline thoughts
npm run dev                                   # http://localhost:3000
```

## Deploy

Vercel, zero config: `public/` is served statically, and `api/*.js` become serverless functions. Set `ANTHROPIC_API_KEY` in the project's environment variables.

---

*A game made by someone with OCD, not medical advice. If OCD takes hours of your day, ERP with a therapist really helps. India: Tele-MANAS 14416 · iCall 9152987821.*
