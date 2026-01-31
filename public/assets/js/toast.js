(function(){
  const ICONS = {
    ok: "✓",
    err: "!",
    warn: "⚠",
    info: "i"
  };

  function ensureHost(){
    let host = document.querySelector(".toastHost");
    if(!host){
      host = document.createElement("div");
      host.className = "toastHost";
      document.body.appendChild(host);
    }
    return host;
  }

  function toast(type, message, title, ms=2600){
    const host = ensureHost();

    const t = document.createElement("div");
    t.className = `toast toast--${type}`;

    t.innerHTML = `
      <div class="toast__icon"><b>${ICONS[type] ?? "•"}</b></div>
      <div class="toast__body">
        <p class="toast__title">${escapeHtml(title || defaultTitle(type))}</p>
        <p class="toast__msg">${escapeHtml(message || "")}</p>
      </div>
      <button class="toast__x" aria-label="close">✕</button>
    `;

    const btn = t.querySelector(".toast__x");
    btn.onclick = () => removeToast(t);

    host.appendChild(t);

    if(ms && ms > 0){
      setTimeout(()=> removeToast(t), ms);
    }
  }

  function removeToast(el){
    if(!el) return;
    el.style.opacity = "0";
    el.style.transform = "translateY(-6px)";
    el.style.transition = "180ms ease";
    setTimeout(()=> el.remove(), 180);
  }

  function defaultTitle(type){
    if(type === "ok") return "تم بنجاح";
    if(type === "err") return "خطأ";
    if(type === "warn") return "تنبيه";
    return "معلومة";
  }

  function escapeHtml(s){
    return String(s).replace(/[&<>"']/g, m => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[m]));
  }

  // expose global
  window.Toast = {
    ok: (msg, title, ms)=> toast("ok", msg, title, ms),
    err: (msg, title, ms)=> toast("err", msg, title, ms),
    warn:(msg, title, ms)=> toast("warn", msg, title, ms),
    info:(msg, title, ms)=> toast("info", msg, title, ms),
  };
})();
