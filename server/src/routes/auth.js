const express = require("express");
const bcrypt = require("bcrypt");
const { get, run } = require("../db");

const router = express.Router();

function isStrongPassword(pw) {
  // 8+ , uppercase, lowercase, digit, symbol
  return (
    typeof pw === "string" &&
    pw.length >= 8 &&
    /[A-Z]/.test(pw) &&
    /[a-z]/.test(pw) &&
    /[0-9]/.test(pw) &&
    /[^A-Za-z0-9]/.test(pw)
  );
}

router.post("/register", async (req, res) => {
  try {
    const { full_name, email, password } = req.body;

    if (!full_name || !email || !password) {
      return res.status(400).json({ error: "MISSING_FIELDS" });
    }
    if (!isStrongPassword(password)) {
      return res.status(400).json({ error: "WEAK_PASSWORD" });
    }

    const existing = await get("SELECT id FROM users WHERE email = ?", [email.trim().toLowerCase()]);
    if (existing) {
      return res.status(409).json({ error: "ACCOUNT_EXISTS" });
    }

    const hash = await bcrypt.hash(password, 10);
    await run(
      "INSERT INTO users (full_name, email, password_hash) VALUES (?, ?, ?)",
      [full_name.trim(), email.trim().toLowerCase(), hash]
    );

    return res.json({ ok: true });
  } catch (e) {
    return res.status(500).json({ error: "SERVER_ERROR" });
  }
});

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await get("SELECT id, full_name, email, password_hash FROM users WHERE email = ?", [
      email?.trim().toLowerCase()
    ]);
    if (!user) return res.status(401).json({ error: "INVALID_CREDENTIALS" });

    const ok = await bcrypt.compare(password || "", user.password_hash);
    if (!ok) return res.status(401).json({ error: "INVALID_CREDENTIALS" });

    req.session.user = { id: user.id, full_name: user.full_name, email: user.email };
    return res.json({ ok: true, user: req.session.user });
  } catch {
    return res.status(500).json({ error: "SERVER_ERROR" });
  }
});

router.post("/logout", (req, res) => {
  req.session.destroy(() => res.json({ ok: true }));
});

router.get("/me", (req, res) => {
  res.json({ user: req.session?.user || null });
});

module.exports = router;
