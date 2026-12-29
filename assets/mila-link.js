/* מנתח המילים בתוך דפי העבודה בעברית: כפתור קבוע שפותח חלונית (ivrit-mila-mini.html) בלי לצאת מהדף.
   מילה שסומנה בדף מנותחת מיד. לא מופיע בזמן מבחן עם שעות. המאגר נטען רק בפתיחה הראשונה. */
(function(){
  "use strict";
  if(window.BM_MILA_BTN || window.top !== window.self) return;
  window.BM_MILA_BTN = true;
  function inExam(){
    try{ var s = JSON.parse(localStorage.getItem("bm-lesson-mode") || "null"); return !!(s && s.until > Date.now() && s.exam); }
    catch(e){ return false; }
  }
  if(inExam()) return;
  var CSS = ".bm-ml-b{position:fixed;inset-inline-end:16px;bottom:16px;z-index:9980;font:700 16px/1.2 Rubik,Arial,sans-serif;min-height:46px;padding:10px 18px;border:2px solid #fff;border-radius:999px;background:#3F6E66;color:#fff;box-shadow:0 4px 14px rgba(0,0,0,.28);cursor:pointer}" +
    ".bm-ml-b:focus-visible,.bm-ml-x:focus-visible{outline:3px solid #ff7a1a;outline-offset:2px}" +
    ".bm-ml-p{position:fixed;inset-inline-end:16px;bottom:16px;z-index:9995;width:min(420px,calc(100vw - 32px));height:min(640px,calc(100vh - 90px));height:min(640px,calc(100dvh - 90px));display:flex;flex-direction:column;background:#e8eef8;border:1px solid #9fb0cc;border-radius:16px;overflow:hidden;box-shadow:0 10px 34px rgba(0,0,0,.35)}" +
    ".bm-ml-p[hidden],.bm-ml-b[hidden]{display:none}" +
    ".bm-ml-h{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 14px;background:#3F6E66;color:#fff;font:700 16px/1.3 Rubik,Arial,sans-serif}" +
    ".bm-ml-x{font:700 15px/1 Rubik,Arial,sans-serif;min-height:40px;padding:0 14px;border:0;border-radius:8px;background:#fff;color:#24453f;cursor:pointer}" +
    ".bm-ml-p iframe{flex:1;width:100%;border:0;min-height:0}" +
    "@media (max-width:760px){body:has(.qbar) .bm-ml-b{bottom:84px}}" +
    "body:has(#toTopBtn) .bm-ml-b,body:has(.toTopBtn) .bm-ml-b{bottom:76px}" +
    "@media print{.bm-ml-b,.bm-ml-p{display:none!important}}";
  function init(){
    var st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st);
    var b = document.createElement("button"), p = document.createElement("div"), f = null, picked = "";
    b.type = "button"; b.className = "bm-ml-b"; b.textContent = "🔎 מנתח מילים";
    b.setAttribute("aria-expanded", "false");
    p.className = "bm-ml-p"; p.hidden = true; p.setAttribute("role", "dialog"); p.setAttribute("aria-label", "מנתח מילים");
    p.innerHTML = '<div class="bm-ml-h"><span>🔎 מנתח מילים</span><button type="button" class="bm-ml-x">סגירה ✕</button></div>';
    document.body.appendChild(b); document.body.appendChild(p);
    function selected(){
      var t = String(window.getSelection ? window.getSelection() : "").replace(/[\u0591-\u05C7]/g, "").trim();
      return /^[\u05D0-\u05EA]{2,15}$/.test(t) ? t : "";
    }
    b.addEventListener("pointerdown", function(){ picked = selected(); });   /* לפני שהלחיצה מבטלת את הסימון */
    b.addEventListener("click", function(){
      if(inExam()){ b.hidden = true; return; }
      var w = picked || selected(), url = "ivrit-mila-mini.html" + (w ? "#" + encodeURIComponent(w) : ""); picked = "";
      if(!f){ f = document.createElement("iframe"); f.title = "מנתח מילים"; f.src = url; p.appendChild(f); }
      else if(w){ try{ f.contentWindow.location.replace(new URL(url, location.href).href); }catch(e){ f.src = url; } }
      p.hidden = false; b.hidden = true; b.setAttribute("aria-expanded", "true");
      p.querySelector(".bm-ml-x").focus();
    });
    function close(){ p.hidden = true; b.hidden = false; b.setAttribute("aria-expanded", "false"); b.focus(); }
    p.querySelector(".bm-ml-x").addEventListener("click", close);
    document.addEventListener("keydown", function(e){ if(e.key === "Escape" && !p.hidden) close(); });
  }
  if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
