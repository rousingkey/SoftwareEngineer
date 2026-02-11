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
function getPool() { if (!pool) pool = makePool(); return pool; }

// Get current logged-in userId from backend auth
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
  console.log("auth/me response:", data);

  // Try a few common shapes:
  if (data?.user?.userId) return data.user.userId;
  if (data?.userId) return data.userId;
  if (data?.id) return data.id;

  return null;
}


export default async function handler(req, res) {
  try {
    if (req.method === "GET") return res.status(200).json({ ok: true });
    if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

    const {
      title,
      description = null,
      dueDate = null,
      items = null,            // optional: questions to save immediately
      timeLimitMin = 30,       // optional: default time limit when publishing
    } = req.body || {};

    if (!title || !title.trim()) return res.status(400).json({ error: "title is required" });

    const config = dueDate ? JSON.stringify({ dueDate }) : null;

    // Get the logged-in user
    const userId = await getCurrentUserId(req);
    if (!userId) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    // 1) Create the assessment (needed so /validate can read it)
    // 1) Create the assessment (needed so /validate can read it)
    // 1) Create the assessment (needed so /validate can read it)

    const p = getPool();
    const [r] = await p.query(
      "INSERT INTO Assessments (classId, title, description, createdAt, updatedAt, createdByUserId) VALUES (NULL, ?, ?, NOW(), NOW(), ?)",
      [title.trim(), description, userId]
    );


    const assessmentId = r.insertId;


    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";

    // 2) (optional) Save questions now if provided
    if (Array.isArray(items) && items.length > 0) {
      const bulkResp = await fetch(`${baseUrl}/api/assessments/${assessmentId}/questions/bulk`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items }),
      });

      const bulkJson = await bulkResp.json();
      if (!bulkResp.ok || bulkJson?.ok !== true) {
        return res.status(400).json({
          error: "Failed to save questions",
          details: bulkJson?.errors || bulkJson || null,
          assessmentId,
        });
      }
    }

    // 3) Validate assessment BEFORE any publish/notify

    let validation;
    {
      const v = await fetch(`${baseUrl}/api/assessments/${assessmentId}/validate`);
      if (!v.ok) {
        return res.status(500).json({ error: "Validation endpoint failed", assessmentId });
      }
      validation = await v.json();
    }

    const validationOk = validation?.ok === true;
    const validationIssues = validation?.issues ?? [];
    const validationSummary = validation?.summary ?? null;

    if (!validationOk) {
      console.warn("[create] validation issues:", validationIssues);
      // we will STILL attempt to publish anyway
    }

    // 4) Auto-publish + notify (always try, even if validation failed)
    let published = false;
    try {
      const pub = await fetch(`${baseUrl}/api/exams/${assessmentId}/publish`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ timeLimitMin }),
      });
      if (pub.ok) {
        published = true;
      } else {
        console.warn("[create] publish returned non-200 status:", pub.status);
      }
    } catch (err) {
      console.error("[create] auto-publish failed:", err);
    }

    // 5) Done – always return validation info + whether publish succeeded
    return res.status(201).json({
      ok: true,
      assessmentId,
      published,
      validationOk,
      issues: validationIssues,
      summary: validationSummary,
    });


  } catch (e) {
    console.error("[assessments/create] error:", e);
    return res.status(500).json({ error: "Failed to create assessment" });
  }
}



