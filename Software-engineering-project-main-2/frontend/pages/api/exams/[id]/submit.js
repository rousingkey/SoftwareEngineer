// pages/api/exams/[id]/submit.js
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

// same helper as in start.js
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
    if (req.method !== "POST") {
        res.setHeader("Allow", "POST");
        return res.status(405).json({ error: "Method Not Allowed" });
    }

    try {
        const attemptId = Number(req.query.id);
        if (!attemptId) {
            return res.status(400).json({ ok: false, error: "Missing attemptId" });
        }

        const userId = await getCurrentUserId(req);
        if (!userId) {
            return res.status(401).json({ ok: false, error: "Not authenticated" });
        }

        const submittedAnswers = req.body?.answers || {};
        if (typeof submittedAnswers !== "object") {
            return res
                .status(400)
                .json({ ok: false, error: "Invalid answers payload" });
        }

        const p = getPool();

        // 1) Load the attempt and make sure it belongs to this user
        const [rows] = await p.query(
            "SELECT attemptId, assessmentId, studentId, responses, startedAt, timeLimitMins FROM ExamAttempts WHERE attemptId = ?",
            [attemptId]
        );

        if (rows.length === 0) {
            return res.status(404).json({ ok: false, error: "Attempt not found" });
        }

        const attempt = rows[0];
        if (attempt.studentId !== userId) {
            return res.status(403).json({ ok: false, error: "Forbidden" });
        }

        // 2) OPTIONAL: enforce time limit
        if (attempt.timeLimitMins != null) {
            const startMs = new Date(attempt.startedAt).getTime();
            const deadline =
                startMs + Number(attempt.timeLimitMins || 0) * 60_000;
            if (Date.now() > deadline) {
                console.warn("Attempt submitted after time limit", {
                    attemptId,
                    userId,
                });
                // You can choose to reject instead:
                // return res.status(400).json({ ok: false, error: "Time limit expired" });
            }
        }

        // 3) Merge existing responses with submitted answers
        let existing = {};
        if (attempt.responses) {
            const raw = attempt.responses;

            // If it's already an object
            if (typeof raw === "object") {
                existing = raw;
            }
            // If it's a string, THEN parse it
            else if (typeof raw === "string") {
                try {
                    const parsed = JSON.parse(raw);
                    if (parsed && typeof parsed === "object") {
                        existing = parsed;
                    }
                } catch (e) {
                    console.error("Failed to parse existing responses", e, "raw:", raw);
                }
            }
        }


        // submittedAnswers is { questionId: value }
        for (const [qid, value] of Object.entries(submittedAnswers)) {
            existing[qid] = value;
        }
        // 3) Compute score for MCQs only
        let score = null;

        try {
            const [qRows] = await p.query(
                "SELECT questionId, type, options, answer FROM Questions WHERE assessmentId = ?",
                [attempt.assessmentId]
            );

            const extractOptions = (raw) => {
                if (!raw) return [];
                if (Array.isArray(raw)) return raw.map(String);
                if (typeof raw === "string") {
                    try {
                        const parsed = JSON.parse(raw);
                        if (Array.isArray(parsed)) return parsed.map(String);
                    } catch { }
                    return [raw];
                }
                return [];
            };

            const extractCorrectText = (raw) => {
                if (!raw) return null;

                if (typeof raw === "string") return raw; // correct answer is text

                if (typeof raw === "number") return raw; // correct answer is index

                if (typeof raw === "object") {
                    if (typeof raw.correct === "string") return raw.correct;
                    if (typeof raw.correctText === "string") return raw.correctText;
                    if (typeof raw.correctIndex === "number") return raw.correctIndex;
                }

                return null;
            };

            let totalMcq = 0;
            let correctMcq = 0;

            for (const row of qRows) {
                if (row.type !== "MCQ") continue;

                totalMcq++;

                const qid = String(row.questionId);
                const studentIndex = existing[qid];

                if (studentIndex == null) continue;

                const options = extractOptions(row.options);
                const correct = extractCorrectText(row.answer);

                let correctIndex = null;

                if (typeof correct === "number") {
                    correctIndex = correct;
                } else if (typeof correct === "string" && options.length) {
                    correctIndex = options.indexOf(correct);
                }

                console.log("[grading]", {
                    questionId: qid,
                    options,
                    correct,
                    correctIndex,
                    studentIndex,
                });

                if (correctIndex != null && Number(studentIndex) === Number(correctIndex)) {
                    correctMcq++;
                }
            }

            score = totalMcq > 0 ? correctMcq : null;
        } catch (err) {
            console.error("[exams/submit] scoring error:", err);
        }

        const newResponsesJson = JSON.stringify(existing);
        // 4) Save back to DB
        await p.query(
            "UPDATE ExamAttempts SET responses = ?, submittedAt = NOW(), score = ? WHERE attemptId = ?",
            [newResponsesJson, score, attemptId]
        );






        return res.status(200).json({ ok: true });
    } catch (err) {
        console.error("[exams/submit] error:", err);
        return res
            .status(500)
            .json({ ok: false, error: "Internal Server Error", detail: String(err) });
    }
}
