// lib/llm.js
// Provider router for quiz/exam generation
// Env needed: OPENAI_API_KEY, GEMINI_API_KEY, XAI_API_KEY

import "server-only";
import OpenAI from "openai";

/* =========================
 * OpenAI client (server)
 * ========================= */
const openai = process.env.OPENAI_API_KEY
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null;

/* =========================
 * Generic helpers
 * ========================= */
function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

async function withRetry(
  fn,
  {
    tries = 4,
    base = 300, // ms
    factor = 2,
    jitter = 0.25,
    isRetryable = (status) => [429, 500, 502, 503, 504].includes(status ?? 0),
  } = {}
) {
  let lastErr;
  for (let i = 0; i < tries; i++) {
    try {
      return await fn();
    } catch (e) {
      lastErr = e;
      let status;
      try { status = JSON.parse(String(e?.message || "")).error?.code; } catch { }
      if (i === tries - 1 || !isRetryable(status)) throw e;
      const delay = Math.round(base * (factor ** i) * (1 + (Math.random() * 2 - 1) * jitter));
      await sleep(delay);
    }
  }
  throw lastErr;
}

// Escape lone backslashes/newlines only INSIDE quoted JSON strings
function escapeBackslashesInJsonStrings(s) {
  let out = "", inStr = false, esc = false;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (!inStr) { if (ch === '"') inStr = true; out += ch; continue; }
    if (esc) { out += ch; esc = false; continue; }
    if (ch === "\\") { out += "\\\\"; continue; }
    if (ch === '"') { inStr = false; out += ch; continue; }
    if (ch === "\n" || ch === "\r") { out += "\\n"; continue; }
    out += ch;
  }
  return out;
}

function safeParseJson(jsonText) {
  const clean = String(jsonText || "").replace(/```json|```/g, "").trim();
  try { return { ok: true, value: JSON.parse(clean) }; } catch { }
  const start = clean.indexOf("{");
  const end = clean.lastIndexOf("}");
  const slice = start >= 0 && end > start ? clean.slice(start, end + 1) : clean;
  try { return { ok: true, value: JSON.parse(escapeBackslashesInJsonStrings(slice)) }; }
  catch (e2) { return { ok: false, error: e2, rawPreview: slice.slice(0, 1500) }; }
}

// Convert common plain math to inline LaTeX ($...$) when the model forgets.
function ensureInlineLatex(s = "") {
  if (!s) return s;
  if (/\$[^$]+\$/.test(s) || /\$\$[^$]+\$\$/.test(s)) return s;
  let out = s;
  out = out.replace(/\b([A-Za-z])\s*\^\s*([A-Za-z0-9\+\-]+)\b/g, (_m, b, e) => `$${b}^{${e}}$`);
  out = out.replace(/\b([A-Za-z])([0-9]+)(?![A-Za-z0-9])/g, (_m, b, e) => `$${b}^{${e}}$`);
  out = out.replace(/\be\s*([A-Za-df-z])\b/gi, (_m, v) => `$e^{${v}}$`);
  out = out.replace(/\b([0-9]+)\s*\/\s*\(([^\)]+)\)/g, (_m, a, b) => `$\\frac{${a}}{${b}}$`);
  out = out.replace(/\b([0-9]+)\s*\/\s*([A-Za-z][A-Za-z0-9]*)\b/g, (_m, a, b) => `$\\frac{${a}}{${b}}$`);
  out = out.replace(/\bd\s*\/\s*dx\b/gi, "$\\frac{d}{dx}$");
  out = out.replace(/\b(sin|cos|tan|ln)\s*\(([^\)]+)\)/gi, (_m, fn, arg) => `$\\${fn.toLowerCase()}(${arg})$`);
  out = out.replace(/=\s*([A-Za-z])([0-9]+)\b/g, (_m, b, e) => `= $${b}^{${e}}$`);
  return out;
}

function ensureAnswerIndex(q) {
  if (q?.type !== "mcq" || !Array.isArray(q.options)) return q;
  if (Number.isInteger(q.answerIndex)) return q;
  const ans = q.answerText ?? q.answer ?? q.correct ?? q.solution ?? null;
  if (!ans) return q;
  const idx = q.options.findIndex(
    (o) => String(o).trim().toLowerCase() === String(ans).trim().toLowerCase()
  );
  return idx >= 0 ? { ...q, answerIndex: idx } : q;
}

function postProcessExamLike(obj) {
  if (obj?.questions?.length) {
    obj.title = ensureInlineLatex(obj.title || "");
    obj.topic = ensureInlineLatex(obj.topic || "");
    for (const q of obj.questions) {
      q.prompt = ensureInlineLatex(q.prompt || "");
      if (Array.isArray(q.options)) q.options = q.options.map(ensureInlineLatex);
      if (q.answerText) q.answerText = ensureInlineLatex(q.answerText);
      if (q.explanation) q.explanation = ensureInlineLatex(q.explanation);
    }
  }
  return obj;
}

/* =========================
 * Prompt builders
 * ========================= */
function commonSystemBlock(typeRule) {
  return `
Return ONLY a JSON object with this exact shape:
{
  "title": string,
  "topic": string,
  "gradeLevel": string,
  "questions": [
    {
      "id": string,
      "type": "mcq"|"short",
      "prompt": string,
      "options"?: string[],
      "answerIndex"?: number,
      "answerText"?: string,
      "explanation": string
    }
  ]
}
Rules:
- Use LaTeX for ALL math; inline: $...$, display: $$...$$.
- INSIDE JSON STRINGS, DOUBLE every backslash (e.g., "\\\\frac{1}{x}", "\\\\sin(x)^2").
- ${typeRule}
- No markdown fences; no extra keys.
`.trim();
}

const examplesBlock =
  'Examples: "$\\\\frac{d}{dx} x^n = n x^{n-1}$", "$\\\\frac{d}{dx} \\\\sin(x) = \\\\cos(x)$", "$\\\\frac{d}{dx} e^{x} = e^{x}$", "$\\\\frac{d}{dx} \\\\ln(x) = \\\\frac{1}{x}$".';

/* =========================
 * Provider callers
 * ========================= */

// ---- OpenAI ----
async function callOpenAIJson({ system, examples, user, model = "gpt-4o-mini" }) {
  if (!openai) throw new Error("Missing OPENAI_API_KEY");
  return await withRetry(async () => {
    const resp = await openai.chat.completions.create({
      model,
      temperature: 0.3,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: system },
        ...(examples ? [{ role: "system", content: examples }] : []),
        { role: "user", content: user },
      ],
    });
    return (resp.choices?.[0]?.message?.content ?? "").trim();
  });
}

// ---- Gemini ----
function normalizeGeminiModel(m) {
  if (!m) return "gemini-2.5-flash"; // safe default from your allow-list
  const t = m.trim();
  return t.startsWith("models/") ? t.slice("models/".length) : t;
}

async function callGeminiJson({ system, examples, user, model }) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("Missing GEMINI_API_KEY");

  const requested = normalizeGeminiModel(model);
  const candidates = Array.from(new Set([
    requested || "gemini-2.5-flash",
    "gemini-2.5-flash",
    "gemini-2.5-pro",
    "gemini-flash-latest",
    "gemini-2.0-flash",
    "gemini-2.0-flash-001",
  ]));

  const prompt = [system, examples, user].filter(Boolean).join("\n\n");

  async function tryModel(m) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}:generateContent?key=${apiKey}`;
    const r = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.3 },
      }),
    });
    if (!r.ok) throw new Error(await r.text());
    const data = await r.json();
    const parts = data?.candidates?.[0]?.content?.parts;
    const text = Array.isArray(parts) ? parts.map((p) => p?.text || "").join("") : "";
    return text.trim();
  }

  let lastErr;
  for (const m of candidates) {
    try {
      return await withRetry(() => tryModel(m), { tries: 4, base: 300, factor: 2 });
    } catch (e) {
      lastErr = e;
      const msg = String(e?.message || "");
      if (/NOT_FOUND/i.test(msg) || /is not found/i.test(msg)) continue; // skip bad model
    }
  }
  throw lastErr;
}

// Replace your current callPerplexityJson with this
// lib/llm.js — replace your current callPerplexityJson with this
async function callPerplexityJson({ system, examples, user, model }) {
  const apiKey = process.env.PERPLEXITY_API_KEY;
  if (!apiKey) throw new Error("Missing PERPLEXITY_API_KEY");

  const requested = (model || "").trim();
  const candidates = Array.from(new Set([
    requested || "sonar",           
  ]));

  const content = [system, examples, user].filter(Boolean).join("\n\n");

  async function tryModel(m) {
    const r = await fetch("https://api.perplexity.ai/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json",
        "Authorization": `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: m,
        messages: [
          ...(system ? [{ role: "system", content: system }] : []),
          ...(examples ? [{ role: "system", content: examples }] : []),
          { role: "user", content }
        ],
        temperature: 0.3
      }),
    });

    if (!r.ok) throw new Error(await r.text());
    const data = await r.json();
    return (data.choices?.[0]?.message?.content ?? "").trim();
  }

  let lastErr;
  for (const m of candidates) {
    try {
      return await withRetry(() => tryModel(m), { tries: 4, base: 300, factor: 2 });
    } catch (e) {
      lastErr = e;
      const msg = String(e?.message || "");
      // Move on if we hit an invalid model error
      if (/invalid[_\s-]?model|not\s*found|unknown\s*model/i.test(msg)) continue;
    }
  }
  throw lastErr;
}




/* =========================
 * Public API
 * ========================= */

export async function generateExam({
  topic,
  numQuestions = 5,
  difficulty = "medium",
  questionType = "mixed",
  provider = "openai",
  model, // optional per-provider override
}) {
  const qt = String(questionType).toLowerCase();
  const typeRule =
    qt === "mcq"
      ? 'Return ONLY multiple-choice with exactly 4 options and a numeric answerIndex (0-3). Set "type": "mcq"; DO NOT include answerText.'
      : qt === "short"
        ? 'Return ONLY free-response. Set "type": "short"; include "answerText"; DO NOT include options or answerIndex.'
        : 'Return a balanced mix of MCQ and short. For MCQ: exactly 4 options + numeric answerIndex; for short: include answerText only.';

  const system = commonSystemBlock(typeRule);
  const user = `Generate ${numQuestions} questions about "${topic}". Difficulty: ${difficulty}.`;

  let raw;
  if (provider === "gemini") raw = await callGeminiJson({ system, examples: examplesBlock, user, model });
  else if (provider === "perplexity") raw = await callPerplexityJson({ system, examples: examplesBlock, user, model });
  else raw = await callOpenAIJson({ system, examples: examplesBlock, user, model });

  const parsed = safeParseJson(raw);
  if (!parsed.ok) {
    console.error("[LLM JSON parse failed]", parsed.error?.message);
    console.error("[RAW PREVIEW]", parsed.rawPreview);
    throw new Error("Model returned invalid JSON (likely unescaped LaTeX).");
  }

  const shaped = {
    title: parsed.value.title || `${topic} — ${difficulty}`,
    topic: parsed.value.topic || topic,
    gradeLevel: parsed.value.gradeLevel || "",
    questions: Array.isArray(parsed.value.questions) ? parsed.value.questions : [],
  };
  shaped.questions = shaped.questions.map(ensureAnswerIndex);
  return postProcessExamLike(shaped);
}

export async function generateQuiz({
  topic,
  numQuestions = 5,
  difficulty = "medium",
  questionType = "mixed",
  provider = "openai", // "openai" | "gemini" | "xai"
  model,               // optional per-provider override
}) {
  const qt = String(questionType).toLowerCase();
  const typeRule =
    qt === "mcq"
      ? 'Return ONLY multiple-choice with exactly 4 options and a numeric answerIndex (0-3). Set "type": "mcq"; DO NOT include answerText.'
      : qt === "short"
        ? 'Return ONLY free-response. Set "type": "short"; include "answerText"; DO NOT include options or answerIndex.'
        : 'Return a balanced mix of MCQ and short. For MCQ: exactly 4 options + numeric answerIndex; for short: include answerText only.';

  const system = commonSystemBlock(typeRule);
  const user = `Generate ${numQuestions} questions about "${topic}". Difficulty: ${difficulty}.`;

  let raw;
  if (provider === "gemini") raw = await callGeminiJson({ system, examples: examplesBlock, user, model });
  else if (provider === "perplexity") raw = await callPerplexityJson({ system, examples: examplesBlock, user, model });
  else raw = await callOpenAIJson({ system, examples: examplesBlock, user, model });

  const parsed = safeParseJson(raw);
  if (!parsed.ok) {
    console.error("[LLM JSON parse failed]", parsed.error?.message);
    console.error("[RAW PREVIEW]", parsed.rawPreview);
    throw new Error("Model returned invalid JSON (likely unescaped LaTeX).");
  }

  const shaped = {
    title: parsed.value.title || `${topic} — ${difficulty}`,
    topic: parsed.value.topic || topic,
    gradeLevel: parsed.value.gradeLevel || "",
    questions: Array.isArray(parsed.value.questions) ? parsed.value.questions : [],
  };
  shaped.questions = shaped.questions.map(ensureAnswerIndex);
  return postProcessExamLike(shaped);
}


