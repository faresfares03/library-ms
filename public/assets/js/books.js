(async function(){
  const user = await requireSession();
  document.getElementById("userBox").textContent = user.full_name;

  const q = document.getElementById("q");
  document.getElementById("btnSearch").onclick = () => load(q.value);
  q.addEventListener("keydown", (e)=>{ if(e.key==="Enter") load(q.value); });
  q.addEventListener("input", () => {
  if (q.value.trim() === "") load("");
 });

  // modal
  const modal = document.getElementById("modal");
  const open = ()=> modal.classList.add("open");
  const close = ()=> modal.classList.remove("open");
  document.getElementById("btnAdd").onclick = open;
  document.getElementById("btnClose").onclick = close;
  modal.addEventListener("click", (e)=>{ if(e.target === modal) close(); });

  document.getElementById("btnSave").onclick = async ()=>{
    const payload = {
      title: val("title"),
      author: val("author"),
      genre: val("genre"),
      year: toIntOrNull(val("year")),
      isbn: val("isbn") || null,
      total_copies: toIntOr1(val("copies"))
    };
    if(!payload.title || !payload.author || !payload.genre){
      return setMsg("msg","يرجى تعبئة الحقول المطلوبة *");
    }
    try{
      await API.req("/api/books","POST",payload);
      setMsg("msg","تمت الإضافة ✅");
      clearForm();
      close();
      await load(q.value);
    }catch(e){
      if(e.status===409) setMsg("msg","تعارض بيانات (ربما ISBN مكرر).");
      else setMsg("msg","حدث خطأ.");
    }
  };

  await load("");

  async function load(query){
    const res = await API.req("/api/books" + (query ? `?q=${encodeURIComponent(query)}` : ""));
    const rows = res.rows || [];

    // group by genre
    const map = new Map();
    for(const r of rows){
      const g = (r.genre || "غير مصنف").trim();
      if(!map.has(g)) map.set(g, []);
      map.get(g).push(r);
    }

    const groups = document.getElementById("groups");
    groups.innerHTML = "";

    if(rows.length === 0){
      groups.innerHTML = `<div class="card"><h3>لا توجد نتائج</h3><div class="small">جرّب كلمات بحث مختلفة أو أضف كتب جديدة.</div></div>`;
      return;
    }

    for(const [genre, items] of map.entries()){
      const card = document.createElement("div");
      card.className = "card";
      card.innerHTML = `
        <div class="sectionTitle" style="margin:0 0 10px 0">
          <div>
            <h2 style="font-size:16px;margin:0">${escapeHtml(genre)}</h2>
            <p style="margin:0" class="small">عدد الكتب: ${items.length}</p>
          </div>
        </div>

        <table class="table">
          <thead>
            <tr>
              <th>العنوان</th>
              <th>المؤلف</th>
              <th>السنة</th>
              <th>ISBN</th>
              <th>النسخ</th>
            </tr>
          </thead>
          <tbody>
            ${items.map(b=>`
              <tr>
                <td>${escapeHtml(b.title)}</td>
                <td>${escapeHtml(b.author)}</td>
                <td>${escapeHtml(b.year ?? "")}</td>
                <td>${escapeHtml(b.isbn ?? "")}</td>
                <td>${escapeHtml(b.total_copies ?? 1)}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      `;
      groups.appendChild(card);
    }
  }

  function val(id){ return document.getElementById(id).value.trim(); }
  function setMsg(id, t){ document.getElementById(id).textContent = t; }
  function toIntOrNull(v){ const n = Number(v); return Number.isFinite(n) && v!=="" ? n : null; }
  function toIntOr1(v){ const n = Number(v); return Number.isFinite(n) && n>0 ? n : 1; }
  function clearForm(){
    ["title","author","genre","year","isbn","copies"].forEach(id=>document.getElementById(id).value="");
    setMsg("msg","");
  }
})();

function escapeHtml(s){
  return String(s).replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
}
