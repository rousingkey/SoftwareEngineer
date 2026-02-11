// pages/api/quiz-help.js
// Drop-in helper API for the InlineHelp widget on the quiz preview page.
// Requires: add OPENAI_API_KEY=sk-... to `.env.local` and restart dev server.

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", ["POST"]);
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { messages } = req.body || {};
    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: "Missing messages array" });
    }

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ error: "Server misconfigured: missing OPENAI_API_KEY" });
    }

    // Call OpenAI Chat Completions (simple + reliable)
    const r = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini", // fast + inexpensive; change if you prefer
        messages,
        temperature: 0.2,
        max_tokens: 400,
      }),
    });

    if (!r.ok) {
      const err = await r.text().catch(() => "");
      return res.status(r.status).json({ error: `Upstream error: ${err || r.statusText}` });
    }

    const data = await r.json();
    const answer = data?.choices?.[0]?.message?.content?.trim() || "No reply.";
    return res.status(200).json({ answer });
  } catch (e) {
    console.error("quiz-help error:", e);
    return res.status(500).json({ error: "Failed to get help." });
  }
}
