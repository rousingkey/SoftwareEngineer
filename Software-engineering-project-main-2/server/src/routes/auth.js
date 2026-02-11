import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const router = Router();
const COOKIE = "token";
const COOKIE_OPTS = { httpOnly: true, sameSite: "lax", secure: false };

function sign(payload) {
  return jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: "7d" });
}
export function requireAuth(req, res, next) {
  try {
    const t = req.cookies[COOKIE];
    if (!t) return res.status(401).json({ error: "Not logged in" });
    req.user = jwt.verify(t, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: "Invalid token" });
  }
}


// POST /auth/signup
router.post("/signup", async (req, res) => {
  try {
    const { username, email, password, role = "STUDENT" } = req.body;

    if (!username || !email || !password) {
      return res
        .status(400)
        .json({ error: "Username, email, and password required" });
    }

    // Check if email is already in use
    const exists = await prisma.users.findUnique({
      where: {email},
    });
    if (exists) {
      return res
        .status(409)
        .json({ error: "Email already in use" });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await prisma.users.create({
      data: { username, email, passwordHash, role },
    });

    const token = sign({
      userId: user.userId,
      username: user.username,
      email: user.email,
      role: user.role,
    });

    res.cookie(COOKIE, token, COOKIE_OPTS);
    res.status(201).json({
      user: {
        userId: user.userId,
        username: user.username,
        email: user.email,
        role: user.role,
      },
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Signup failed" });
  }
});


// POST /auth/login
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await prisma.users.findUnique({ where: { email } });
    if (!user) return res.status(401).json({ error: "Invalid email or password" });
    const ok = await bcrypt.compare(password, user.passwordHash ?? "");
    if (!ok) return res.status(401).json({ error: "Invalid email or password" });

const token = sign({
  userId: user.userId,
  username: user.username,
  email: user.email,
  role: user.role,
});
res.cookie(COOKIE, token, COOKIE_OPTS);
res.json({
  user: {
    userId: user.userId,
    username: user.username,
    email: user.email,
    role: user.role,
  },
});

  } catch (e) { console.error(e); res.status(500).json({ error: "Login failed" }); }
});

// POST /auth/logout
router.post("/logout", (_req, res) => {
  res.clearCookie(COOKIE, COOKIE_OPTS);
  res.json({ ok: true });
});

// GET /auth/me
router.get("/me", requireAuth, async (req, res) => {
  const me = await prisma.users.findUnique({
    where: { userId: req.user.userId },
    select: {
      userId: true,
      username: true,   
      email: true,
      role: true,
      createdAt: true,
    },
  });
  res.json({ user: me });
});


export default router;
