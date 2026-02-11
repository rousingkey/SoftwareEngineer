// pages/api/assessments/[id]/validate.js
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

/**
 * GET /api/assessments/:id/validate
 * - Verifies the exam is publish-ready.
 *   Checks:
 *   1) has >= 1 question
 *   2) all questions have non-empty text
 *   3) MCQs have >= 2 options
 *   4) MCQs have a correct answer that matches one option
 * Returns: { ok, issues: [], summary: {...} }
 */
export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  try {
    const assessmentId = Number(req.query.id);
    if (!assessmentId) {
      return res.status(400).json({ error: "Missing assessmentId" });
    }

    const p = getPool();

    // 1) Load assessment
    const [assessRows] = await p.query(
      "SELECT assessmentId, title FROM Assessments WHERE assessmentId = ?",
      [assessmentId]
    );
    if (assessRows.length === 0) {
      return res.status(404).json({ error: "Assessment not found" });
    }
    const exam = assessRows[0];

    // 2) Load questions
    const [qRows] = await p.query(
      "SELECT questionId, text, type, options, answer FROM Questions WHERE assessmentId = ? ORDER BY questionId",
      [assessmentId]
    );

    // Normalize options/answer from JSON columns
    const qs = qRows.map((row) => {
      let options = null;
      let answer = null;

      if (row.options != null) {
        try {
          options = JSON.parse(row.options);
        } catch {
          options = null;
        }
      }
      if (row.answer != null) {
        try {
          answer = JSON.parse(row.answer);
        } catch {
          answer = null;
        }
      }

      return {
        questionId: row.questionId,
        text: row.text ?? "",
        type: row.type, // "MCQ" or "FREE_RESPONSE"
        options,
        answer,
      };
    });

    const issues = [];

    if (qs.length === 0) {
      issues.push({
        level: "error",
        code: "NO_QUESTIONS",
        message: "Assessment has no questions.",
      });
    }

    for (const q of qs) {
      const text = (q.text ?? "").trim();
      if (!text) {
        issues.push({
          level: "error",
          code: "EMPTY_TEXT",
          questionId: q.questionId,
          message: "Question text is empty.",
        });
      }

      if (q.type === "MCQ") {
        const opts = Array.isArray(q.options)
          ? q.options.map((o) => String(o))
          : [];
        if (opts.length < 2) {
          issues.push({
            level: "error",
            code: "MCQ_TOO_FEW_OPTIONS",
            questionId: q.questionId,
            message: "MCQ needs at least 2 options.",
          });
        }

        // normalize answer
        let correct = null;
        const a = q.answer;
        if (a && typeof a === "object") {
          if (a.correct != null) correct = String(a.correct);
          else if (Array.isArray(a.answers) && a.answers.length) {
            correct = String(a.answers[0]);
          }
        } else if (typeof a === "string" && a.trim()) {
          correct = a.trim();
        }

        if (!correct) {
          issues.push({
            level: "error",
            code: "MCQ_NO_CORRECT",
            questionId: q.questionId,
            message: "MCQ has no correct answer.",
          });
        } else {
          const match = opts.find(
            (o) => o.toLowerCase() === correct.toLowerCase()
          );
          if (!match) {
            issues.push({
              level: "error",
              code: "MCQ_CORRECT_NOT_IN_OPTIONS",
              questionId: q.questionId,
              message: `Correct answer "${correct}" not in options.`,
            });
          }
        }
      }
    }

    const ok = issues.filter((i) => i.level === "error").length === 0;

    return res.status(200).json({
      ok,
      issues,
      summary: {
        assessmentId: exam.assessmentId,
        title: exam.title,
        totalQuestions: qs.length,
        mcq: qs.filter((q) => q.type === "MCQ").length,
        freeResponse: qs.filter((q) => q.type === "FREE_RESPONSE").length,
      },
    });
  } catch (err) {
    console.error("[assessments/validate] error:", err);
    return res
      .status(500)
      .json({ error: "Validation failed unexpectedly" });
  }
}
