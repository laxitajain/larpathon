<p align="center"><img src="public/logo-512.png" alt="One More Check logo: a pink brain with a black infinity loop" width="180" /></p>

<h1 align="center">One More Check</h1>

**A morning with my OCD, as a playable retro game.** Built for LARPATHON (Dec 22, 2026).

I live with OCD. Getting out of the house in the morning means brushing until both sides feel even, re-washing my hands, redoing my skincare, pulling my socks off and on, checking the gas, re-mopping, checking my bag for keys, and rattling the front door. This game puts you through that morning as **Lax**, a retro pixel-art office worker, with Claude playing the voice in her head.

## The story

7:30 AM. Lax wakes up in her pajamas and has to be out the door by **8:45**. Walk her through a side-scrolling house (bedroom, bathroom, kitchen, hallway, street) and do the routine: brush, wash hands, skincare, change into office clothes, socks, tea (gas off!), mop the spill, bag and keys, lock the door. Eight of those tasks trigger the voice.

| Game element | The real problem | How you face it |
|---|---|---|
| **Mini-game per task** | Ordinary tasks (alternate ◀ ▶ to brush, hold to scrub, 1-2-3 skincare order, mash to mop…) | Finish it and the doubt spikes immediately after. |
| **Anxiety bar + screen effects** | Doubt feels physical: the screen darkens, static creeps in, she trembles, a heartbeat speeds up. | Wait: if you don't feed it, it peaks and fades on its own (habituation). |
| **↻ Compulsion button** | Re-doing the task gives instant relief, but the doubt returns *higher*, and the button grows and pulses as the urge strengthens. | Each press costs clock minutes and half a heart of energy, and turns the OCD volume up. |
| **Talk back** | The voice argues, finds loopholes, asks "what if". | Type a reply. Claude judges it with ERP principles: arguing or seeking reassurance feeds the doubt (+anxiety); accepting uncertainty starves it (−anxiety). The voice adapts and fades when you accept. |
| **Clock + hearts** | Compulsions make me late and drain me before the day even starts. | Get out by 8:45 with energy left for work. |
| **OCD volume** | Each compulsion strengthens the next urge; each resisted urge weakens it. | Carries across the whole morning. |
| **End-of-morning chart** | | Your anxiety curve: the *sawtooth* of checking vs. the *slope down* of letting it be, plus a personal AI reflection. |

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
