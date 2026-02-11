// pages/api/attempts/list.js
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

// Same helper pattern you already use in start/submit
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
  if (data?.user?.userId) return data.user.userId;
  if (data?.userId) return data.userId;
  return null;
}

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  try {
    const assessmentId = Number(req.query.assessmentId);
    if (!assessmentId) {
      return res.status(400).json({ error: "Missing assessmentId" });
    }

    const userId = await getCurrentUserId(req);
    if (!userId) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    const p = getPool();

    const [rows] = await p.query(
      `SELECT attemptId,
              assessmentId,
              studentId,
              score,
              startedAt,
              submittedAt,
              timeLimitMins
       FROM ExamAttempts
       WHERE assessmentId = ? AND studentId = ?
       ORDER BY startedAt DESC`,
      [assessmentId, userId]
    );

    return res.status(200).json({ ok: true, attempts: rows });
  } catch (err) {
    console.error("[attempts/list] error:", err);
    return res
      .status(500)
      .json({ error: "Internal Server Error", detail: String(err) });
  }
}
