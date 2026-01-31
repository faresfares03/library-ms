const express = require("express");
const { all, get, run } = require("../db");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();
router.use(requireAuth);

router.get("/", async (req, res) => {
  const q = (req.query.q || "").trim();
  const rows = q
    ? await all(
        `SELECT * FROM books
         WHERE title LIKE ? OR author LIKE ? OR genre LIKE ? OR isbn LIKE ?
         ORDER BY genre, title`,
        [`%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`]
      )
    : await all("SELECT * FROM books ORDER BY genre, title");

  res.json({ rows });
});

router.post("/", async (req, res) => {
  const { title, author, genre, year, isbn, total_copies } = req.body;
  if (!title || !author || !genre) return res.status(400).json({ error: "MISSING_FIELDS" });

  try {
    await run(
      `INSERT INTO books (title, author, genre, year, isbn, total_copies)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [title.trim(), author.trim(), genre.trim(), year || null, isbn || null, Math.max(1, Number(total_copies || 1))]
    );
    res.json({ ok: true });
  } catch (e) {
    // isbn unique conflict
    res.status(409).json({ error: "CONFLICT" });
  }
});

router.get("/:id/availability", async (req, res) => {
  const id = Number(req.params.id);
  const book = await get("SELECT total_copies FROM books WHERE id = ?", [id]);
  if (!book) return res.status(404).json({ error: "NOT_FOUND" });

  const active = await get("SELECT COUNT(*) as c FROM loans WHERE book_id = ? AND status = 'ACTIVE'", [id]);
  const available = book.total_copies - (active?.c || 0);
  res.json({ available: Math.max(0, available) });
});

module.exports = router;
