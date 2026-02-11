// pages/api/assessments/[id]/questions/bulk.js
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

const toStr = (v) => (v == null ? "" : String(v)).trim();
const toStrArray = (v) => {
  if (Array.isArray(v)) return v.map((x) => toStr(x)).filter(Boolean);
  try {
    const parsed = typeof v === "string" ? JSON.parse(v) : v;
    return Array.isArray(parsed)
      ? parsed.map((x) => toStr(x)).filter(Boolean)
      : [];
  } catch {
    return [];
  }
};

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  const assessmentId = Number(req.query.id);
  const { items } = req.body || {};

  if (!assessmentId) {
    return res.status(400).json({ error: "Missing assessmentId" });
  }
  if (!Array.isArray(items) || items.length === 0) {
    return res
      .status(400)
      .json({ error: "items must be a non-empty array" });
  }

  const p = getPool();

  try {
    const normalized = [];
    const errors = [];

    items.forEach((q, idx) => {
      const type =
        q?.type === "FREE_RESPONSE" ? "FREE_RESPONSE" : "MCQ";
      const options =
        type === "MCQ" ? toStrArray(q?.options) : null;
      const rawText = toStr(q?.text);
      const fallback =
        type === "MCQ" && options && options.length
          ? options[0]
          : "";
      const text = (rawText || fallback).trim();

      if (!text) {
        errors.push({ index: idx, reason: "missing text" });
        return;
      }
      if (type === "MCQ") {
        if (!options || options.length < 2) {
          errors.push({
            index: idx,
            reason: "MCQ requires at least 2 options",
          });
          return;
        }
      }

      // normalize answer
      let answer = null;
      if (type === "MCQ") {
        const a = q?.answer;
        let correct = null;
        if (typeof a === "string") correct = toStr(a);
        else if (a && typeof a === "object") {
          if (a.correct != null) correct = toStr(a.correct);
          else if (
            Array.isArray(a.answers) &&
            a.answers.length
          )
            correct = toStr(a.answers[0]);
        }
        if (correct && options) {
          if (!options.includes(correct)) {
            const ci = options.find(
              (o) =>
                o.toLowerCase() === correct.toLowerCase()
            );
            if (ci) correct = ci;
          }
        }
        if (correct) answer = { correct };
      } else {
        if (q?.answer && typeof q.answer === "object")
          answer = q.answer;
        else if (
          typeof q?.answer === "string" &&
          q.answer.trim()
        )
          answer = { rubric: q.answer.trim() };
        else answer = null;
      }

      normalized.push({
        text,
        type,
        options,
        answer,
      });
    });

    if (normalized.length === 0) {
      return res.status(400).json({
        error: "No valid questions to insert",
        errors,
      });
    }

    const conn = await p.getConnection();
    try {
      await conn.beginTransaction();

      const sql =
        "INSERT INTO Questions (assessmentId, text, type, options, answer, difficulty) VALUES (?, ?, ?, ?, ?, ?)";

      for (const row of normalized) {
        await conn.query(sql, [
          assessmentId,
          row.text,
          row.type,
          row.type === "MCQ"
            ? JSON.stringify(row.options)
            : null,
          row.answer ? JSON.stringify(row.answer) : null,
          1, // default difficulty
        ]);
      }

      await conn.commit();
    } catch (e) {
      await conn.rollback();
      throw e;
    } finally {
      conn.release();
    }

    const [countRows] = await p.query(
      "SELECT COUNT(*) AS cnt FROM Questions WHERE assessmentId = ?",
      [assessmentId]
    );
    const totalForAssessment = countRows[0]?.cnt || 0;

    return res.status(200).json({
      ok: true,
      inserted: normalized.length,
      skipped: errors.length,
      errors,
      totalForAssessment,
    });
  } catch (err) {
    console.error("[questions/bulk] error:", err);
    return res
      .status(500)
      .json({ error: "Failed to save questions" });
  }
}
