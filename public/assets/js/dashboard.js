(async function(){
  const user = await requireSession();
  document.getElementById("userBox").textContent = user.full_name;

  const dash = await API.req("/api/dashboard");
  const c = dash.cards;

  document.getElementById("k_totalBooks").textContent = c.totalBooks;
  document.getElementById("k_activeLoans").textContent = c.activeLoans;
  document.getElementById("k_overdue").textContent = c.overdueLoans;
  document.getElementById("k_borrowers").textContent = c.totalBorrowers;

  // Recent loans from loans endpoint
  const loans = await API.req("/api/loans");
  const recent = (loans.rows || []).slice(0, 5);

  const tbody = document.getElementById("recentRows");
  tbody.innerHTML = recent.map(r => {
    const badge =
      r.status === "RETURNED" ? `<span class="badge ok">مُعاد</span>` :
      (r.is_overdue ? `<span class="badge err">متأخر</span>` : `<span class="badge warn">نشط</span>`);
    return `
      <tr>
        <td>${escapeHtml(r.borrower_name || "")}</td>
        <td>${escapeHtml(r.book_title || "")}</td>
        <td>${escapeHtml(r.loan_date || "")}</td>
        <td>${escapeHtml(r.due_date || "")}</td>
        <td>${badge}</td>
      </tr>
    `;
  }).join("");

  // Alerts box
  const alerts = document.getElementById("alertsBox");
  alerts.innerHTML = `
    <div class="alert ${c.overdueLoans>0 ? "err":"ok"}">
      ${c.overdueLoans>0 ? `يوجد <b>${c.overdueLoans}</b> إعارة متأخرة تحتاج متابعة.` : "لا توجد إعارات متأخرة ✅"}
    </div>
    
  `;
})();

function escapeHtml(s){
  return String(s).replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
}
