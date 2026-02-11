import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "./auth.js";

const router = Router();

// POST /assessments  -> create a new exam for the logged-in user
router.post("/", requireAuth, async (req, res) => {
  try {
    const { title, description, classId, timeLimitMin } = req.body;

    if (!title) {
      return res.status(400).json({ error: "title is required" });
    }

    const userId = req.user.userId;

    const assessment = await prisma.assessments.create({
      data: {
        title,
        description,
        // if classId is provided, use it; otherwise null
        classId: classId ?? null,
        timeLimitMin,
        isPublished: false,
        createdByUserId: userId,
      },
    });

    res.status(201).json({ assessment });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Failed to create assessment" });
  }
});


// GET /assessments/mine -> all exams created by the logged-in user
router.get("/mine", requireAuth, async (req, res) => {
  try {
    const userId = req.user.userId;

    const assessments = await prisma.assessments.findMany({
      where: { createdByUserId: userId },
      orderBy: { createdAt: "desc" },
      // include: { questions: true }, // uncomment if you want questions too
    });

    res.json({ assessments });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Failed to load assessments" });
  }
});

export default router;
