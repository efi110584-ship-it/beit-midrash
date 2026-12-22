/* קישור קטן למנתח המילים (ivrit-mila.html) בדפי העבודה בעברית.
   אם התלמיד סימן מילה בדף – המנתח נפתח ישר עליה. לא מופיע בזמן מבחן עם שעות. */
(function(){
  "use strict";
  try{
    var s = JSON.parse(localStorage.getItem("bm-lesson-mode") || "null");
    if(s && s.until > Date.now() && s.exam) return;
  }catch(e){}
  function add(){
    if(document.querySelector(".bm-mila-link")) return;
    var host = document.querySelector("main") || document.body;
    var p = document.createElement("p");
    p.className = "bm-mila-link";
    p.setAttribute("style", "margin:10px auto;max-width:900px;padding:8px 14px;background:#eef2fa;border:1px solid #cdd6ea;border-radius:10px;font-size:.95rem;line-height:1.6;box-sizing:border-box");
    p.innerHTML = '🔎 לא בטוחים במילה? <a href="ivrit-mila.html" target="_blank" rel="noopener"><b>מנתח המילים</b></a> – שורש, בניין, זמן, גוף, גזרה ומשקל. <span style="color:#5f6b7a;font-size:.85rem">(אפשר לסמן מילה בדף ואז ללחוץ)</span>';
    var a = p.querySelector("a");
    function word(){
      var t = String(window.getSelection ? window.getSelection() : "").replace(/[\u0591-\u05C7]/g, "").trim();
      return /^[\u05D0-\u05EA]{2,15}$/.test(t) ? t : "";
    }
    a.addEventListener("pointerdown", function(){ var w = word(); a.href = "ivrit-mila.html" + (w ? "#" + encodeURIComponent(w) : ""); });
    a.addEventListener("focus", function(){ var w = word(); a.href = "ivrit-mila.html" + (w ? "#" + encodeURIComponent(w) : ""); });
    var note = host.querySelector(".mikud-note");
    if(note && note.parentNode) note.parentNode.insertBefore(p, note.nextSibling);
    else host.insertBefore(p, host.firstChild);
  }
  if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", add); else add();
})();
