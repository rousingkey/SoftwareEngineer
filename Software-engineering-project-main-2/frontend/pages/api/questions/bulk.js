// pages/api/questions/bulk.js
import mysql from "mysql2/promise";
import { parse } from "url";

function makePool() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("Missing DATABASE_URL");
  // Parse mysql://user:pass@host:port/db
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
  try {
    const p = getPool();

    // GET => either health-check or "get questions for this assessment"
    if (req.method === "GET") {
      const { assessmentId } = req.query || {};

      // If an assessmentId is given, return all questions for it
      if (assessmentId) {
        const [rows] = await p.query(
          "SELECT questionId, assessmentId, text, type, options, answer, difficulty FROM Questions WHERE assessmentId = ? ORDER BY questionId",
          [assessmentId]
        );
        return res.status(200).json({ questions: rows });
      }

      // Simple health check if no assessmentId
      const [rows] = await p.query("SELECT 1 AS ok");
      return res.status(200).json({ ok: rows[0]?.ok === 1 });
    }

    if (req.method !== "POST") {
      return res.status(405).json({ error: "Method not allowed" });
    }

    const { assessmentId, questions } = req.body || {};
    if (!assessmentId) {
      return res.status(400).json({ error: "assessmentId is required" });
    }

    // If someone hits this endpoint without questions (like your Create Exam form),
    // just do nothing instead of throwing a 400 that bubbles into the UI.
    if (!Array.isArray(questions) || questions.length === 0) {
      console.warn(
        "bulk questions called without questions array; skipping insert. body:",
        req.body
      );
      return res
        .status(200)
        .json({ inserted: 0, message: "No questions supplied; nothing inserted." });
    }

    // Optional: ensure FK exists
    const [fk] = await p.query(
      "SELECT EXISTS(SELECT 1 FROM Assessments WHERE assessmentId = ?) AS e",
      [assessmentId]
    );
    if (!fk[0]?.e) {
      return res
        .status(400)
        .json({ error: `Assessment ${assessmentId} does not exist` });
    }

    // Insert each question (parameterized)
    let inserted = 0;
    const sql =
      "INSERT INTO Questions (assessmentId, text, type, options, answer, difficulty) VALUES (?, ?, ?, ?, ?, ?)";

    for (const q of questions) {
      const options = Array.isArray(q.options) ? q.options : [];
      const isMCQ =
        options.length > 0 &&
        Number.isInteger(q.correctIndex) &&
        options[q.correctIndex] !== undefined;

      const type = isMCQ ? "MCQ" : "FREE_RESPONSE";
      const answer = isMCQ ? [options[q.correctIndex]] : [];

      await p.query(sql, [
        assessmentId,
        q.text ?? "",
        type,
        JSON.stringify(options),
        JSON.stringify(answer),
        Number.isFinite(q.points) ? q.points : 1,
      ]);
      inserted += 1;
    }

    return res.status(201).json({ inserted });
  } catch (e) {
    console.error("bulk insert error:", e);
    return res
      .status(500)
      .json({ error: "Failed to insert questions", detail: String(e) });
  }
}



