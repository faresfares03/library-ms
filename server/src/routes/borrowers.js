const express = require("express");
const { all, run } = require("../db");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();
router.use(requireAuth);

router.get("/", async (req, res) => {
  const q = (req.query.q || "").trim();
  const rows = q
    ? await all(
        `SELECT * FROM borrowers
         WHERE full_name LIKE ? OR phone LIKE ? OR email LIKE ? OR national_id LIKE ?
         ORDER BY full_name`,
        [`%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`]
      )
    : await all("SELECT * FROM borrowers ORDER BY full_name");

  res.json({ rows });
});

router.post("/", async (req, res) => {
  const { full_name, phone, email, national_id, notes } = req.body;
  if (!full_name) return res.status(400).json({ error: "MISSING_FIELDS" });

  await run(
    `INSERT INTO borrowers (full_name, phone, email, national_id, notes)
     VALUES (?, ?, ?, ?, ?)`,
    [full_name.trim(), phone || null, email || null, national_id || null, notes || null]
  );

  res.json({ ok: true });
});

module.exports = router;
