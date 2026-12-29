/* מבחן בגרות "על הדף": להקיף, לסמן קו, לתחום פסוקית ולכתוב מעל מילה - כמו במחברת הבחינה.
   כל סימון נשמר כטקסט בשדה נסתר (.x-h, עם class="answer") ולכן נשמר ונשלח למורה כמו כל תשובה.
   מצבים (data-mode): one - הקפה אחת, circle - כמה הקפות, line - קו מתחת למילים,
   above - שורה מעל המילה, range / under - מהמילה הראשונה עד האחרונה, עם שורה לתפקיד. */
(function(){
  "use strict";
  function all(s, r){ return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  var SEP = " ; ", ARR = " ← ";
  all(".x-mk").forEach(function(box){
    var mode = box.getAttribute("data-mode"), out = box.querySelector(".x-h"), ws = all(".x-w", box), list = box.querySelector(".x-list");
    var T = ws.map(function(w){ return w.getAttribute("data-t") || w.textContent; });
    var on = {}, up = {}, rs = [], pend = -1, mine = null;
    var span = mode === "range" || mode === "under";
    /* טקסט של רצף מילים; אם אותו רצף כבר הופיע קודם במשפט - מוסיפים (2), (3)... */
    function same(i, j, k){ for(var x = 0; x <= j - i; x++) if(T[k + x] !== T[i + x]) return false; return true; }
    function name(i, j){ var n = 1; for(var k = 0; k < i; k++) if(same(i, j, k)) n++; return T.slice(i, j + 1).join(" ") + (n > 1 ? " (" + n + ")" : ""); }
    function find(t){ for(var i = 0; i < T.length; i++) for(var j = i; j < T.length; j++) if(name(i, j) === t) return [i, j]; return null; }
    function runs(){ var r = [], i = 0; while(i < T.length){ if(on[i]){ var j = i; while(on[j + 1]) j++; r.push([i, j]); i = j + 1; } else i++; } return r; }
    function write(){
      var v;
      if(mode === "one"){ v = ""; T.forEach(function(t, i){ if(on[i]) v = t; }); }
      else if(mode === "above") v = T.map(function(t, i){ return up[i] ? name(i, i) + ARR + up[i] : ""; }).filter(Boolean).join(SEP);
      else if(span) v = rs.map(function(r){ return "[" + name(r[0], r[1]) + "]" + (r[2] ? ARR + r[2] : ""); }).join(SEP);
      else if(box.classList.contains("x-wl")) v = T.filter(function(t, i){ return on[i]; }).join(SEP);
      else v = runs().map(function(r){ return name(r[0], r[1]); }).join(SEP);
      mine = v; out.value = v; out.dispatchEvent(new Event("input", { bubbles:true }));
    }
    function read(){
      if(out.value === mine) return;
      mine = out.value; on = {}; up = {}; rs = []; pend = -1;
      var parts = mode === "one" ? [mine] : mine.split(SEP);
      parts.forEach(function(p){
        if(!p) return;
        if(mode === "one"){ var k = T.indexOf(p); if(k >= 0) on[k] = 1; return; }
        var a = p.indexOf(ARR), t = a < 0 ? p : p.slice(0, a), x = a < 0 ? "" : p.slice(a + ARR.length), f;
        if(span) t = t.replace(/^\[|\]$/g, "");
        f = find(t); if(!f) return;
        if(mode === "above") up[f[0]] = x;
        else if(span) rs.push([f[0], f[1], x]);
        else for(var i = f[0]; i <= f[1]; i++) on[i] = 1;
      });
      draw(true);
    }
    function draw(full){
      ws.forEach(function(w, i){
        var hit = !!on[i], o = "", c = "";
        rs.forEach(function(r){ if(i >= r[0] && i <= r[1]) hit = true; if(mode === "range"){ if(r[0] === i) o += "["; if(r[1] === i) c += "]"; } });
        w.classList.toggle("on", hit); w.classList.toggle("st", i === pend);
        if(mode !== "above") w.setAttribute("aria-pressed", String(hit));
        if(o) w.setAttribute("data-o", o); else w.removeAttribute("data-o");
        if(c) w.setAttribute("data-c", c); else w.removeAttribute("data-c");
        if(mode === "above" && full){ var u = w.previousElementSibling; u.value = up[i] || ""; u.hidden = !up[i]; }
      });
      if(list && full){
        list.innerHTML = "";
        rs.forEach(function(r){
          var d = document.createElement("div"), s = document.createElement("span"), n = document.createElement("input"), b = document.createElement("button"), t = name(r[0], r[1]);
          s.textContent = (mode === "range" ? "[" + t + "]" : t) + " – " + box.getAttribute("data-ask") + ":";
          n.type = "text"; n.value = r[2]; n.autocomplete = "off"; n.setAttribute("aria-label", box.getAttribute("data-ask") + ": " + t);
          n.addEventListener("input", function(){ r[2] = n.value.replace(/[;←]/g, ","); write(); });
          b.type = "button"; b.textContent = "מחיקה"; b.setAttribute("aria-label", "מחיקת הסימון: " + t);
          b.addEventListener("click", function(){ rs.splice(rs.indexOf(r), 1); draw(true); write(); });
          d.appendChild(s); d.appendChild(n); d.appendChild(b); list.appendChild(d);
        });
      }
    }
    function hit(i){
      if(mode === "above"){
        var u = ws[i].previousElementSibling;
        if(u.hidden){ u.hidden = false; u.focus(); } else if(!u.value.trim()) u.hidden = true; else u.focus();
        return;
      }
      if(span){
        if(pend < 0){ pend = i; draw(); return; }
        var a = Math.min(pend, i), b = Math.max(pend, i); pend = -1;
        if(!rs.some(function(r){ return r[0] === a && r[1] === b; })) rs.push([a, b, ""]);
        rs.sort(function(x, y){ return x[0] - y[0] || y[1] - x[1]; });
        draw(true); write(); return;
      }
      if(on[i]) delete on[i]; else { if(mode === "one") on = {}; on[i] = 1; }
      draw(); write();
    }
    ws.forEach(function(w, i){
      w.addEventListener("click", function(){ hit(i); });
      w.addEventListener("keydown", function(e){ if(e.key === "Enter" || e.key === " "){ e.preventDefault(); hit(i); } });
      if(mode === "above"){
        var u = w.previousElementSibling;
        u.addEventListener("input", function(){ var v = u.value.replace(/[;←]/g, ",").trim(); if(v) up[i] = v; else delete up[i]; write(); });
        u.addEventListener("blur", function(){ if(!u.value.trim()) u.hidden = true; });
      }
    });
    out.addEventListener("input", read);   /* תשובות שחזרו מהמורה לתיקון (assets/feedback.js) */
    draw(true); read();
  });

  /* נספחים בצד */
  var side = document.getElementById("c23Side");
  if(side){
    var arts = all(".x-art", side), from = null;
    var show = function(id, b){
      arts.forEach(function(a){ a.hidden = a.id !== id; });
      all("[data-art]", side).forEach(function(x){ x.setAttribute("aria-pressed", String(x.getAttribute("data-art") === id)); });
      if(side.hidden) from = b;
      side.hidden = false; document.body.classList.add("x-open"); side.querySelector(".x-side-b").scrollTop = 0;
    };
    var shut = function(){ side.hidden = true; document.body.classList.remove("x-open"); if(from) from.focus({ preventScroll:true }); };
    all("[data-art]").forEach(function(b){ b.addEventListener("click", function(){ show(b.getAttribute("data-art"), b); }); });
    /* הסרגל נצמד מתחת לסרגל הניווט של האתר (assets/page-nav.js) */
    var bar = document.querySelector(".x-bar"), fit = function(){
      var n = document.querySelector(".bm-pnav"), h = 0;
      if(n && /sticky|fixed/.test(getComputedStyle(n).position)) h = (parseFloat(getComputedStyle(n).top) || 0) + n.offsetHeight;
      bar.style.top = h + "px"; document.documentElement.style.scrollPaddingTop = (h + bar.offsetHeight + 10) + "px";
    };
    fit(); window.addEventListener("resize", fit); window.addEventListener("load", fit); setTimeout(fit, 1200);
    document.getElementById("c23Close").addEventListener("click", shut);
    document.addEventListener("keydown", function(e){ if(e.key === "Escape" && !side.hidden) shut(); });
  }
  /* הפרק שנבחר: הפרק השני מוסתר */
  var ch = document.getElementById("c23Ch");
  if(ch){
    var pick = function(){ document.getElementById("c23-ch-b").hidden = ch.value === "ג"; document.getElementById("c23-ch-c").hidden = ch.value === "ב"; };
    ch.addEventListener("change", pick); ch.addEventListener("input", pick); pick();
  }
  /* טיוטה (נשמרת רק במכשיר) ומספר המילים בסקירה */
  var dr = document.getElementById("c23Draft"), K = "bm-draft:" + location.pathname.split("/").pop();
  if(dr){
    try{ dr.value = localStorage.getItem(K) || ""; }catch(e){}
    dr.addEventListener("input", function(){ try{ localStorage.setItem(K, dr.value); }catch(e){} });
  }
  var es = document.querySelector('[data-id="c23-5"]'), wc = document.getElementById("c23Wc");
  if(es && wc){
    var cnt = function(){ var n = (es.value.trim().match(/\S+/g) || []).length; wc.textContent = n === 1 ? "מילה אחת" : n + " מילים"; };
    es.addEventListener("input", cnt); cnt();
  }
})();
