const express = require("express");
const { all, get, run } = require("../db");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();
router.use(requireAuth);

router.get("/", async (req, res) => {
  const q = (req.query.q || "").trim();

  const sql = `
    SELECT
      l.*,
      b.title as book_title,
      b.author as book_author,
      br.full_name as borrower_name,
      date(l.loan_date, '+' || l.duration_days || ' days') as due_date,
      CASE
        WHEN l.status = 'ACTIVE' AND date('now') > date(l.loan_date, '+' || l.duration_days || ' days') THEN 1
        ELSE 0
      END as is_overdue
    FROM loans l
    JOIN books b ON b.id = l.book_id
    JOIN borrowers br ON br.id = l.borrower_id
    ${q ? "WHERE b.title LIKE ? OR br.full_name LIKE ? OR l.status LIKE ?" : ""}
    ORDER BY l.id DESC
  `;

  const rows = q
    ? await all(sql, [`%${q}%`, `%${q}%`, `%${q}%`])
    : await all(sql);

  res.json({ rows });
});

router.post("/", async (req, res) => {
  const { book_id, borrower_id, duration_days } = req.body;
  if (!book_id || !borrower_id) return res.status(400).json({ error: "MISSING_FIELDS" });

  const book = await get("SELECT total_copies FROM books WHERE id = ?", [book_id]);
  if (!book) return res.status(404).json({ error: "BOOK_NOT_FOUND" });

  const active = await get("SELECT COUNT(*) as c FROM loans WHERE book_id = ? AND status = 'ACTIVE'", [book_id]);
  const available = book.total_copies - (active?.c || 0);
  if (available <= 0) return res.status(409).json({ error: "NO_COPIES_AVAILABLE" });

  await run(
    `INSERT INTO loans (book_id, borrower_id, duration_days)
     VALUES (?, ?, ?)`,
    [book_id, borrower_id, Math.max(1, Number(duration_days || 14))]
  );

  res.json({ ok: true });
});

router.post("/:id/return", async (req, res) => {
  const id = Number(req.params.id);
  await run(
    `UPDATE loans
     SET status='RETURNED', return_date=date('now')
     WHERE id=? AND status='ACTIVE'`,
    [id]
  );
  res.json({ ok: true });
});

module.exports = router;
