(async function () {
  const user = await requireSession();
  document.getElementById("userBox").textContent = user.full_name;

  const q = document.getElementById("q");
  document.getElementById("btnSearch").onclick = () => load(q.value);
  q.addEventListener("keydown", (e) => { if (e.key === "Enter") load(q.value); });
  q.addEventListener("input", () => {
  if (q.value.trim() === "") load("");
});

  // modal
  const modal = document.getElementById("modal");
  const openModal = () => modal.classList.add("open");
  const closeModal = () => modal.classList.remove("open");
  document.getElementById("btnAdd").onclick = async () => {
    setMsg("");
    await fillBorrowers();
    await fillBooks();
    resetLoanForm();
    openModal();
  };
  document.getElementById("btnClose").onclick = closeModal;
  modal.addEventListener("click", (e) => { if (e.target === modal) closeModal(); });

  document.getElementById("btnClear").onclick = () => { setMsg(""); resetLoanForm(); };
  document.getElementById("btnCreate").onclick = createLoan;

  const borrowerSelect = document.getElementById("borrower_id");
  const bookSelect = document.getElementById("book_id");
  bookSelect.addEventListener("change", refreshAvailability);

  await load("");

  async function load(query) {
    const res = await API.req("/api/loans" + (query ? `?q=${encodeURIComponent(query)}` : ""));
    const rows = res.rows || [];

    // KPIs
    const total = rows.length;
    const active = rows.filter(r => r.status === "ACTIVE").length;
    const returned = rows.filter(r => r.status === "RETURNED").length;
    const overdue = rows.filter(r => r.status === "ACTIVE" && r.is_overdue).length;

    setText("k_total", total);
    setText("k_active", active);
    setText("k_returned", returned);
    setText("k_overdue", overdue);

    const tbody = document.getElementById("rows");
    const empty = document.getElementById("empty");

    if (rows.length === 0) {
      tbody.innerHTML = "";
      empty.style.display = "block";
      return;
    }
    empty.style.display = "none";

    tbody.innerHTML = rows.map(r => {
      const badge = statusBadge(r);
      const action =
        r.status === "ACTIVE"
          ? `<button class="btn" data-return="${r.id}">إرجاع</button>`
          : `<span class="small">—</span>`;

      const overdueDays = calcOverdueDays(r.due_date, r.status, r.is_overdue);
      const overdueNote = overdueDays > 0 ? `<div class="small" style="margin-top:4px;color:rgba(255,204,102,.92)">متأخر ${overdueDays} يوم</div>` : "";

      return `
        <tr>
          <td>${esc(r.borrower_name || "")}</td>
          <td>${esc(r.book_title || "")}</td>
          <td>${esc(r.loan_date || "")}</td>
          <td>${esc((r.duration_days || "") + " يوم")}</td>
          <td>${esc(r.due_date || "")}${overdueNote}</td>
          <td>${badge}</td>
          <td>${action}</td>
        </tr>
      `;
    }).join("");

    // bind return buttons
    tbody.querySelectorAll("[data-return]").forEach(btn => {
      btn.addEventListener("click", async () => {
        const id = btn.getAttribute("data-return");
        btn.disabled = true;
        try {
          await API.req(`/api/loans/${id}/return`, "POST");
          await load(q.value);
        } catch {
          btn.disabled = false;
          Toast.err("فشل إرجاع الإعارة. حاول مجددًا.");
        }
      });
    });
  }

  async function fillBorrowers() {
    const res = await API.req("/api/borrowers");
    const rows = res.rows || [];
    borrowerSelect.innerHTML = rows.length
      ? rows.map(b => `<option value="${b.id}">${esc(b.full_name)}${b.phone ? " • " + esc(b.phone) : ""}</option>`).join("")
      : `<option value="">لا يوجد مستعيرون — أضف مستعير أولًا</option>`;
  }

  async function fillBooks() {
    const res = await API.req("/api/books");
    const rows = res.rows || [];
    bookSelect.innerHTML = rows.length
      ? rows.map(b => `<option value="${b.id}">${esc(b.title)} • ${esc(b.author)} • ${esc(b.genre)}</option>`).join("")
      : `<option value="">لا توجد كتب — أضف كتاب أولًا</option>`;
    await refreshAvailability();
  }

  async function refreshAvailability() {
    const bookId = Number(bookSelect.value || 0);
    const box = document.getElementById("availability");

    if (!bookId) {
      box.className = "alert warn";
      box.textContent = "اختر كتابًا لعرض التوفر…";
      document.getElementById("btnCreate").disabled = true;
      return;
    }

    try {
      const res = await API.req(`/api/books/${bookId}/availability`);
      const available = Number(res.available || 0);

      if (available > 0) {
        box.className = "alert ok";
        box.innerHTML = `متوفر الآن: <b>${available}</b> نسخة`;
        document.getElementById("btnCreate").disabled = false;
      } else {
        box.className = "alert err";
        box.innerHTML = `لا توجد نسخ متاحة لهذا الكتاب الآن`;
        document.getElementById("btnCreate").disabled = true;
      }
    } catch {
      box.className = "alert err";
      box.textContent = "فشل جلب التوفر.";
      document.getElementById("btnCreate").disabled = true;
    }
  }

  async function createLoan() {
    setMsg("");

    const borrower_id = Number(borrowerSelect.value || 0);
    const book_id = Number(bookSelect.value || 0);
    const duration_days = Number(document.getElementById("duration_days").value || 14);

    if (!borrower_id) return setMsg("لا يوجد مستعير محدد. أضف مستعير أولاً.");
    if (!book_id) return setMsg("لا يوجد كتاب محدد. أضف كتاب أولاً.");

    const btn = document.getElementById("btnCreate");
    btn.disabled = true;

    try {
      await API.req("/api/loans", "POST", { borrower_id, book_id, duration_days });
      Toast.ok("تم إنشاء الإعارة بنجاح ✅");
      closeModal();
      await load(q.value);
    } catch (e) {
      if (e.status === 409 && e.data?.error === "NO_COPIES_AVAILABLE") {
        setMsg("لا توجد نسخ متاحة لهذا الكتاب الآن.");
      } else {
        setMsg("حدث خطأ أثناء إنشاء الإعارة.");
      }
      btn.disabled = false;
      await refreshAvailability();
    }
  }

  function resetLoanForm() {
    // keep current options, just reset selections safely
    if (borrowerSelect.options.length) borrowerSelect.selectedIndex = 0;
    if (bookSelect.options.length) bookSelect.selectedIndex = 0;
    document.getElementById("duration_days").value = "14";
    refreshAvailability();
  }

  function setMsg(t) { document.getElementById("msg").textContent = t; }
  function setText(id, v) { document.getElementById(id).textContent = v; }

  function statusBadge(r) {
    if (r.status === "RETURNED") return `<span class="badge ok">مُعاد</span>`;
    if (r.status === "ACTIVE" && r.is_overdue) return `<span class="badge err">متأخر</span>`;
    return `<span class="badge warn">نشط</span>`;
  }

  function calcOverdueDays(dueDate, status, isOverdue) {
    if (status !== "ACTIVE" || !isOverdue || !dueDate) return 0;
    const due = new Date(dueDate + "T00:00:00");
    const now = new Date();
    const diff = Math.floor((now - due) / (1000 * 60 * 60 * 24));
    return Math.max(0, diff);
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, m => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[m]));
  }
})();
