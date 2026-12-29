/* שמירה אוטומטית של התשובות בדפי הבדיקה העצמית (במכשיר של התלמיד),
   כך שרענון הדף או סגירתו לא מוחקים את מה שנכתב. "התחלה מחדש" מוחקת גם את השמירה. */
(function(){
  var KEY = "bm-ws:" + location.pathname.split("/").pop();
  function fields(){
    var out = [];
    document.querySelectorAll(".fd[data-id]").forEach(function(fd){
      var id = fd.getAttribute("data-id");
      fd.querySelectorAll("input,select,textarea").forEach(function(el, i){ out.push([id + ":" + i, el]); });
    });
    return out;
  }
  function save(){
    var d = {}, any = false;
    fields().forEach(function(p){
      var el = p[1], v = (el.type === "radio" || el.type === "checkbox") ? (el.checked ? 1 : 0) : el.value;
      if (v) { d[p[0]] = v; any = true; }
    });
    try { if (any) localStorage.setItem(KEY, JSON.stringify(d)); else localStorage.removeItem(KEY); } catch(e){}
  }
  var d = null;
  try { d = JSON.parse(localStorage.getItem(KEY) || "null"); } catch(e){}
  if (d) {
    var n = 0;
    fields().forEach(function(p){
      var el = p[1], v = d[p[0]]; if (v === undefined) return;
      if (el.type === "radio" || el.type === "checkbox") el.checked = !!v; else el.value = v;
      n++;
    });
    if (n) {
      var note = document.createElement("div");
      note.style.cssText = "margin:10px auto;max-width:900px;padding:8px 12px;border-radius:10px;background:#e8f6ec;border:1px solid #9fd3ad;color:#1d5a2c;font-size:.95em";
      note.textContent = "✅ התשובות שכתבת קודם נשמרו ושוחזרו. אפשר להמשיך מאיפה שעצרת.";
      var first = document.querySelector(".item");
      if (first && first.parentNode) first.parentNode.insertBefore(note, first);
      setTimeout(function(){ note.remove(); }, 8000);
    }
  }
  document.addEventListener("input", save, true);
  document.addEventListener("change", save, true);
  function snapshot(){ try { return localStorage.getItem(KEY); } catch(e){ return null; } }
  function restore(d){
    fields().forEach(function(p){
      var el = p[1], v = d[p[0]]; if (v === undefined) return;
      if (el.type === "radio" || el.type === "checkbox") el.checked = !!v; else el.value = v;
    });
    save();
  }
  var r = document.getElementById("reset"), before = null;
  /* לפני המחיקה (שלב הלכידה רץ לפני הכפתור עצמו) - שומרים עותק, כדי לאפשר "ביטול" */
  document.addEventListener("click", function(e){ if (e.target && e.target.closest && e.target.closest("#reset")) before = snapshot(); }, true);
  if (r) r.addEventListener("click", function(){
    setTimeout(function(){
      save();
      if (!before || snapshot()) return;
      var old = JSON.parse(before); before = null;
      var bar = document.createElement("div");
      bar.setAttribute("role", "status");
      bar.style.cssText = "position:fixed;bottom:18px;left:50%;transform:translateX(-50%);z-index:10000;direction:rtl;display:flex;gap:12px;align-items:center;" +
        "background:#0B2A5B;color:#fff;padding:10px 16px;border-radius:12px;box-shadow:0 6px 20px rgba(0,0,0,.25);font-size:15px;max-width:92vw;white-space:nowrap";
      bar.innerHTML = '<span>התשובות נמחקו.</span><button type="button" style="white-space:nowrap;font:inherit;font-weight:800;background:#FFD54A;color:#0B2A5B;border:0;border-radius:8px;padding:6px 14px;cursor:pointer">↩ ביטול</button>';
      document.body.appendChild(bar);
      var t = setTimeout(function(){ bar.remove(); }, 15000);
      bar.querySelector("button").onclick = function(){ clearTimeout(t); bar.remove(); restore(old); };
    }, 0);
  });
  window.addEventListener("pagehide", save);
})();
