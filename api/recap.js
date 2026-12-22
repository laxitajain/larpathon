import { recap, hasKey } from "../lib/claude.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  if (!hasKey()) return res.status(503).json({ error: "no_key" });
  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body ?? {};
    res.status(200).json(await recap(body));
  } catch (err) {
    console.error("recap error:", err?.message ?? err);
    res.status(502).json({ error: "ai_unavailable" });
  }
}
