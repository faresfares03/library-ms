(async function () {
  const user = await requireSession();
  document.getElementById("userBox").textContent = user.full_name;

  const q = document.getElementById("q");
  const btnSearch = document.getElementById("btnSearch");
  const btnAdd = document.getElementById("btnAdd");

  // modal
  const modal = document.getElementById("modal");
  const openModal = () => modal.classList.add("open");
  const closeModal = () => modal.classList.remove("open");

  document.getElementById("btnClose").onclick = closeModal;
  modal.addEventListener("click", (e) => { if (e.target === modal) closeModal(); });

  btnAdd.onclick = openModal;

  btnSearch.onclick = () => load(q.value);
  q.addEventListener("keydown", (e) => { if (e.key === "Enter") load(q.value); });
  q.addEventListener("input", () => {
  if (q.value.trim() === "") load("");
});

  // save
  document.getElementById("btnSave").onclick = saveBorrower;
  document.getElementById("btnClear").onclick = clearForm;

  await load("");

  async function load(query) {
    const res = await API.req("/api/borrowers" + (query ? `?q=${encodeURIComponent(query)}` : ""));
    const rows = res.rows || [];

    const tbody = document.getElementById("rows");
    const empty = document.getElementById("empty");

    if (rows.length === 0) {
      tbody.innerHTML = "";
      empty.style.display = "block";
      return;
    }
    empty.style.display = "none";

    tbody.innerHTML = rows.map(r => `
      <tr>
        <td>${esc(r.full_name || "")}</td>
        <td>${esc(r.phone || "")}</td>
        <td>${esc(r.email || "")}</td>
        <td>${esc(r.national_id || "")}</td>
        <td>${esc(short(r.notes || ""))}</td>
      </tr>
    `).join("");
  }

  async function saveBorrower() {
    setMsg("");

    const payload = {
      full_name: val("full_name"),
      phone: val("phone") || null,
      email: val("email") || null,
      national_id: val("national_id") || null,
      notes: val("notes") || null
    };

    if (!payload.full_name) {
      return setMsg("يرجى إدخال الاسم الكامل *");
    }

    try {
      await API.req("/api/borrowers", "POST", payload);
      setMsg("تمت الإضافة ✅");
      clearForm();
      closeModal();
      await load(document.getElementById("q").value);
    } catch (e) {
      setMsg("حدث خطأ أثناء الحفظ.");
    }
  }

  function val(id) { return document.getElementById(id).value.trim(); }
  function setMsg(t) { document.getElementById("msg").textContent = t; }
  function clearForm() {
    ["full_name", "phone", "email", "national_id", "notes"].forEach(id => document.getElementById(id).value = "");
    setMsg("");
  }

  function short(s) {
    const t = String(s);
    return t.length > 40 ? t.slice(0, 40) + "…" : t;
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, m => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[m]));
  }
})();
