// pages/api/exams/[id]/start.js
import mysql from "mysql2/promise";
import { parse } from "url";

function makePool() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("Missing DATABASE_URL");
  const { auth, hostname, port, pathname } = parse(url);
  const [user, password] = (auth || "").split(":");
  const database = (pathname || "/").slice(1);

  return mysql.createPool({
    host: hostname,
    port: Number(port || 3306),
    user,
    password,
    database,
    waitForConnections: true,
    connectionLimit: 10,
  });
}

let pool;
function getPool() {
  if (!pool) pool = makePool();
  return pool;
}

// tiny helper
const shuffle = (arr) => [...arr].sort(() => Math.random() - 0.5);

// Get current logged-in userId from backend auth (same pattern as create.js)
async function getCurrentUserId(req) {
  const backendBase = process.env.BACKEND_URL || "http://localhost:4000";

  const resp = await fetch(`${backendBase}/auth/me`, {
    headers: {
      cookie: req.headers.cookie || "",
    },
  });

  if (!resp.ok) {
    console.error("/auth/me returned status", resp.status);
    return null;
  }

  const data = await resp.json();
  // shapes: { user: { userId } } or { userId }
  if (data?.user?.userId) return data.user.userId;
  if (data?.userId) return data.userId;
  return null;
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  try {
    const assessmentId = Number(req.query.id);
    if (!assessmentId) {
      return res.status(400).json({ error: "Missing assessmentId" });
    }

    const userId = await getCurrentUserId(req);
    if (!userId) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    const p = getPool();

    // 1) Get the exam & questions
    const [assRows] = await p.query(
      "SELECT assessmentId, title, timeLimitMin, isPublished FROM Assessments WHERE assessmentId = ?",
      [assessmentId]
    );
    if (assRows.length === 0) {
      return res.status(404).json({ error: "Assessment not found" });
    }
    const assessment = assRows[0];
    if (!assessment.isPublished) {
      return res.status(403).json({ error: "Assessment not published" });
    }

    const [qRows] = await p.query(
      "SELECT questionId, text, type, options FROM Questions WHERE assessmentId = ?",
      [assessmentId]
    );
    if (qRows.length === 0) {
      return res.status(400).json({ error: "Assessment has no questions" });
    }

    // 2) Parse options JSON
// 2) Parse options JSON (handle JSON column correctly)
const questions = qRows.map((row) => {
  let options = null;
  const raw = row.options;

  if (raw != null) {
    // Case 1: already an array (typical for MySQL JSON columns)
    if (Array.isArray(raw)) {
      options = raw.map((o) => String(o));
    }
    // Case 2: stringified JSON
    else if (typeof raw === "string") {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          options = parsed.map((o) => String(o));
        } else if (parsed && Array.isArray(parsed.choices)) {
          options = parsed.choices.map((o) => String(o));
        }
      } catch (e) {
        console.error(
          "Failed to JSON.parse options for question",
          row.questionId,
          "raw value:",
          raw,
          e
        );
      }
    }
    // Case 3: generic object (e.g. { choices: [...] })
    else if (typeof raw === "object") {
      if (Array.isArray(raw.choices)) {
        options = raw.choices.map((o) => String(o));
      }
    }
  }

  return {
    questionId: row.questionId,
    text: row.text || "",
    type: row.type, // "MCQ" or "FREE_RESPONSE"
    options,
  };
});


    // 3) Randomize question order
    const qOrder = shuffle(questions.map((q) => q.questionId));

    // 4) Initialize responses map (qid -> null)
    const responses = {};
    qOrder.forEach((qid) => {
      responses[qid] = null;
    });

    // 5) Create attempt
    const responsesJson = JSON.stringify(responses);
    const timeLimitMins = assessment.timeLimitMin ?? null;

    const [insertResult] = await p.query(
      "INSERT INTO ExamAttempts (assessmentId, studentId, responses, timeLimitMins, startedAt) VALUES (?, ?, ?, ?, NOW())",
      [assessmentId, userId, responsesJson, timeLimitMins]
    );
    const attemptId = insertResult.insertId;

    // fetch startedAt + timeLimitMins back
    const [attemptRows] = await p.query(
      "SELECT attemptId, startedAt, timeLimitMins FROM ExamAttempts WHERE attemptId = ?",
      [attemptId]
    );
    const attempt = attemptRows[0];

    // 6) Sanitize questions (DO NOT return correct answers)
    const byId = new Map(questions.map((q) => [q.questionId, q]));
    const sanitizedQuestions = qOrder.map((qid) => {
      const q = byId.get(qid);

      const prompt =
        (q.text && q.text.trim()) ||
        (Array.isArray(q.options) && q.options.length
          ? String(q.options[0])
          : "(Untitled question)");

      if (q.type === "MCQ") {
        const opts = Array.isArray(q.options) ? q.options.map(String) : [];
        return {
          questionId: q.questionId,
          text: prompt,
          type: "MCQ",
          options: opts,
        };
      } else {
        return {
          questionId: q.questionId,
          text: prompt,
          type: "FREE_RESPONSE",
          options: null,
        };
      }
    });

    // 7) Compute client-friendly expiresAt
    let expiresAt = null;
    if (attempt.timeLimitMins != null) {
      const startMs = new Date(attempt.startedAt).getTime();
      expiresAt = new Date(
        startMs + attempt.timeLimitMins * 60_000
      ).toISOString();
    }

    return res.status(200).json({
      ok: true,
      attemptId: attempt.attemptId,
      startedAt: attempt.startedAt,
      expiresAt,
      timeLimitMins: attempt.timeLimitMins,
      title: assessment.title,
      questions: sanitizedQuestions,
    });
  } catch (err) {
    console.error("[exams/start] error:", err);
    return res
      .status(500)
      .json({ error: "Internal Server Error", detail: String(err) });
  }
}
