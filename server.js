
const express = require("express");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const crypto = require("crypto");
const path = require("path");
const { createClient } = require("@supabase/supabase-js");

const required = [
  "SUPABASE_URL",
  "SUPABASE_SERVICE_ROLE_KEY",
  "ADMIN_PASSWORD",
  "SESSION_SECRET"
];

for (const key of required) {
  if (!process.env[key]) {
    console.error(`Missing environment variable: ${key}`);
    process.exit(1);
  }
}

if (
  process.env.ADMIN_PASSWORD.length < 12 ||
  process.env.SESSION_SECRET.length < 32
) {
  console.error("Password must be at least 12 characters and session secret at least 32 characters.");
  process.exit(1);
}

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false
    }
  }
);

const app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1);

app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: "4kb" }));
app.use(express.static(path.join(__dirname, "public"), {
  etag: true,
  maxAge: "1h"
}));

const submitLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false
});

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false
});

function safeEqual(a, b) {
  const aa = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  return aa.length === bb.length && crypto.timingSafeEqual(aa, bb);
}

function makeToken() {
  const payload = Buffer.from(JSON.stringify({
    exp: Date.now() + 8 * 60 * 60 * 1000
  })).toString("base64url");

  const sig = crypto.createHmac("sha256", process.env.SESSION_SECRET)
    .update(payload)
    .digest("base64url");

  return `${payload}.${sig}`;
}

function validToken(token) {
  if (!token || typeof token !== "string") return false;

  const parts = token.split(".");
  if (parts.length !== 2) return false;

  const expected = crypto.createHmac("sha256", process.env.SESSION_SECRET)
    .update(parts[0])
    .digest("base64url");

  if (!safeEqual(parts[1], expected)) return false;

  try {
    return JSON.parse(
      Buffer.from(parts[0], "base64url").toString()
    ).exp > Date.now();
  } catch {
    return false;
  }
}

function adminOnly(req, res, next) {
  const token = (req.headers.cookie || "")
    .split(";")
    .map(x => x.trim())
    .find(x => x.startsWith("af_admin="))
    ?.slice(9);

  if (!validToken(token)) {
    return res.status(401).json({ error: "Please sign in again." });
  }

  next();
}

// Submit questions
app.post("/api/questions", submitLimiter, async (req, res) => {
  const question = typeof req.body?.question === "string"
    ? req.body.question.trim()
    : "";

  if (!question) {
    return res.status(400).json({ error: "Please enter a question." });
  }

  if (question.length > 1000) {
    return res.status(400).json({
      error: "Please keep your question under 1,000 characters."
    });
  }

  const { error } = await supabase
    .from("questions")
    .insert({ question });

  if (error) {
    console.error("Question storage error:", error.message);
    return res.status(500).json({
      error: "Sorry, your question could not be submitted. Please try again."
    });
  }

  res.json({ ok: true });
});

// Admin login
app.post("/api/admin/login", loginLimiter, (req, res) => {
  if (!safeEqual(req.body?.password || "", process.env.ADMIN_PASSWORD)) {
    return res.status(401).json({ error: "Incorrect password." });
  }

  res.setHeader(
    "Set-Cookie",
    `af_admin=${makeToken()}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=28800`
  );

  res.json({ ok: true });
});

// Admin logout
app.post("/api/admin/logout", (req, res) => {
  res.setHeader(
    "Set-Cookie",
    "af_admin=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0"
  );

  res.json({ ok: true });
});

// LOAD QUESTIONS — this route was missing
app.get("/api/admin/questions", adminOnly, async (req, res) => {
  const { data, error } = await supabase
    .from("questions")
    .select("id, question")
    .order("created_at", { ascending: true });

  if (error) {
    console.error("Load questions error:", error.message);
    return res.status(500).json({
      error: "Could not load questions."
    });
  }

  res.json({ questions: data || [] });
});

// DELETE QUESTION
app.delete("/api/admin/questions/:id", adminOnly, async (req, res) => {
  const id = req.params.id;

  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    return res.status(400).json({ error: "Invalid question ID." });
  }

  const { data, error } = await supabase
    .from("questions")
    .delete()
    .eq("id", id)
    .select("id");

  if (error) {
    console.error("Delete error:", error.message);
    return res.status(500).json({
      error: "Could not delete question."
    });
  }

  if (!data || data.length === 0) {
    return res.status(404).json({
      error: "Question not found."
    });
  }

  res.json({ ok: true });
});

const port = process.env.PORT || 3000;

app.listen(port, () => {
  console.log(`ASK FREELY running on port ${port}`);
});
