/* ציורים מוסברים: בדף הציור קטן, ובלחיצה הוא נפתח בגדול עם השמות, הפסוק וההסבר. */
(function(){
  "use strict";
  if(!window.HTMLDialogElement) return;   /* דפדפן ישן: הציור נשאר גדול בדף, עם השמות */
  document.documentElement.classList.add("dz-on");
  function open(fig, from){
    var d = document.createElement("dialog"), c = fig.cloneNode(true), z = c.querySelector(".dz-z"), t = fig.querySelector(".dz-h");
    if(z) z.remove();
    c.querySelector("img").loading = "eager";
    d.className = "dz-d";
    d.setAttribute("aria-label", t ? t.textContent : "ציור");
    d.innerHTML = '<button type="button" class="dz-x" aria-label="סגירה">✕</button>';
    d.appendChild(c);
    d.addEventListener("click", function(e){ if(e.target === d || (e.target.closest && e.target.closest(".dz-x"))) d.close(); });
    d.addEventListener("close", function(){ d.remove(); if(from) from.focus({ preventScroll:true }); });
    document.body.appendChild(d);
    d.showModal();
  }
  function init(){
    document.querySelectorAll(".dz-w .dz-c").forEach(function(fig){
      var p = fig.querySelector(".dz-p"), t = fig.querySelector(".dz-h"), b = document.createElement("button");
      if(!p || p.querySelector(".dz-z")) return;
      b.type = "button"; b.className = "dz-z";
      b.setAttribute("aria-label", "הגדלת הציור: " + (t ? t.textContent : ""));
      b.innerHTML = "<span>🔍 הגדלה</span>";
      b.addEventListener("click", function(){ open(fig, b); });
      p.appendChild(b);
    });
  }
  if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
