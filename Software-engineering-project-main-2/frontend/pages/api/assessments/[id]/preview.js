// pages/api/assessments/[id]/preview.js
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

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ ok: false, error: "Method Not Allowed" });
  }

  try {
    const assessmentId = Number(req.query.id);
    if (!assessmentId) {
      return res.status(400).json({ ok: false, error: "Missing assessmentId" });
    }

    const p = getPool();

    // 1) Load assessment
    const [assRows] = await p.query(
      "SELECT assessmentId, title, timeLimitMin, isPublished FROM Assessments WHERE assessmentId = ?",
      [assessmentId]
    );

    if (assRows.length === 0) {
      return res.status(404).json({ ok: false, error: "Assessment not found" });
    }

    const assessment = assRows[0];

    // 2) Load questions (no shuffling)
    const [qRows] = await p.query(
      "SELECT questionId, text, type, options, answer FROM Questions WHERE assessmentId = ? ORDER BY questionId ASC",
      [assessmentId]
    );

    const parseOptions = (raw) => {
      if (!raw) return [];
      if (Array.isArray(raw)) return raw.map(String);
      if (typeof raw === "string") {
        try {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) return parsed.map(String);
        } catch { /* ignore */ }
        return [raw];
      }
      return [];
    };

    const extractCorrectText = (raw) => {
      if (!raw) return null;
      if (typeof raw === "string") return raw;

      if (typeof raw === "object") {
        if (typeof raw.correct === "string") return raw.correct;
        if (typeof raw.correctText === "string") return raw.correctText;
      }

      if (typeof raw === "number") return String(raw);
      return null;
    };

    const questions = qRows.map((row) => ({
      questionId: row.questionId,
      text: row.text || "",
      type: row.type,
      options: parseOptions(row.options),
      correctText: extractCorrectText(row.answer),
    }));

    return res.status(200).json({
      ok: true,
      assessmentId,
      title: assessment.title,
      timeLimitMins: assessment.timeLimitMin ?? null,
      questions,
    });
  } catch (err) {
    console.error("[assessments/preview] error:", err);
    return res
      .status(500)
      .json({ ok: false, error: "Internal Server Error", detail: String(err) });
  }
}
