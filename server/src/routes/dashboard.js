const express = require("express");
const { get } = require("../db");
const { requireAuth } = require("../middleware/auth");
const router = express.Router();
router.use(requireAuth);

router.get("/", async (req, res) => {
  const totalBooks = await get("SELECT COUNT(*) as c FROM books");
  const totalBorrowers = await get("SELECT COUNT(*) as c FROM borrowers");
  const activeLoans = await get("SELECT COUNT(*) as c FROM loans WHERE status='ACTIVE'");
  const overdueLoans = await get(`
    SELECT COUNT(*) as c
    FROM loans
    WHERE status='ACTIVE'
      AND date('now') > date(loan_date, '+' || duration_days || ' days')
  `);

  res.json({
    cards: {
      totalBooks: totalBooks?.c || 0,
      totalBorrowers: totalBorrowers?.c || 0,
      activeLoans: activeLoans?.c || 0,
      overdueLoans: overdueLoans?.c || 0
    }
  });
});

module.exports = router;
