// pages/api/exams/[id]/publish.js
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
 * POST /api/exams/:id/publish
 * - Marks the assessment as published
 * - Stores the time limit (if provided)
 *
 * For now this does NOT send email; it just flips the published flag
 * and lets the rest of the app treat the exam as ready.
 */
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

    const { timeLimitMin = null } = req.body || {};
    const p = getPool();

    // Update the assessment as published + set time limit if provided
    const [result] = await p.query(
      "UPDATE Assessments SET isPublished = 1, timeLimitMin = ? WHERE assessmentId = ?",
      [timeLimitMin, assessmentId]
    );

    if (result.affectedRows === 0) {
      return res
        .status(404)
        .json({ error: `Assessment ${assessmentId} not found` });
    }

    // In Rick's original version this is where email would be sent.
    // You can plug nodemailer back in later if needed.

    return res.status(200).json({
      ok: true,
      assessmentId,
      timeLimitMin,
      published: true,
    });
  } catch (err) {
    console.error("[exams/publish] error:", err);
    return res
      .status(500)
      .json({ error: "Failed to publish exam", detail: String(err) });
  }
}
