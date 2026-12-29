/* שאלות בגרות לפי נושא (ivrit-bagrut-kvutza-2...7): שמירה, בדיקה, ומעבר בין השאלות.
   שדה רגיל: data-a = תשובות מתקבלות מופרדות ב-"|" (שורש נכתב עם נקודות: נ.ת.נ).
   שורות בלי סדר: .kr[data-set] = רשימת אפשרויות; data-swap = כמה עמודות ראשונות יכולות להתחלף זו בזו. */
(function(){
  "use strict";
  function all(s, r){ return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  var root = document.querySelector(".kw");
  if(!root) return;
  var PAGE = location.pathname.split("/").pop(), KEY = "kvz:" + PAGE, FIN = { "ך":"כ", "ם":"מ", "ן":"נ", "ף":"פ", "ץ":"צ" };
  function L(s){
    return String(s || "").replace(/[\u0591-\u05BD\u05BF-\u05C7]/g, "").replace(/[^א-ת0-9]/g, "").replace(/[ךםןףץ]/g, function(c){ return FIN[c]; });
  }
  /* כתיב מלא וחסר: יי = י, וו = ו */
  function W(s){ return L(s).replace(/יי+/g, "י").replace(/וו+/g, "ו"); }
  /* שורש: ק.נ.ה = ק.נ.י = קני/ה = קנה ; ש.ו.ב = ש.י.ב */
  function rootOk(v, a){
    var x = L(v), w = L(a);
    if(x === w) return true;
    var norm = function(s){
      s = s.replace(/(יה|הי)$/, "ה").replace(/^(יו|וי)/, "י").replace(/(.)(?:יו|וי)(.)$/, "$1ו$2");
      return s;
    };
    x = norm(x); w = norm(w);
    if(x === w) return true;
    if(x.length !== w.length) return false;
    for(var i = 0; i < x.length; i++){
      var c = x[i], d = w[i];
      if(c === d) continue;
      if(i === x.length - 1 && /[יה]/.test(c) && /[יה]/.test(d) && !/ה!/.test(a)) continue;
      if(i < x.length - 1 && /[יו]/.test(c) && /[יו]/.test(d)) continue;
      return false;
    }
    return true;
  }
  var BIN = { "קל":1, "נפעל":1, "פיעל":1, "פועל":1, "הפעיל":1, "הופעל":1, "התפעל":1 };
  function binyan(v, a){
    var x = L(v), m = String(v).trim().match(/^פ([\u05B0-\u05BC]*)/), k = m ? m[1] : "";
    if(/^(קל|פעלקל|קלפעל|בנינקל|בנייןקל)$/.test(x)) x = "קל";
    else if(x === "פעל") x = /\u05B4/.test(k) ? "פיעל" : /\u05BB/.test(k) ? "פועל" : "קל";
    else x = x.replace(/^בני?ינ/, "");
    return x === L(a);
  }
  function eq(v, alts){
    if(!String(v).trim()) return false;
    return alts.split("|").some(function(a){
      if(/^[א-ת](\.[א-ת])+!?$/.test(a)) return rootOk(v, a);
      if(BIN[a]) return binyan(v, a);
      return W(v) === W(a);
    });
  }
  function rowRes(kr){
    var set = JSON.parse(kr.getAttribute("data-set")), sw = +kr.getAttribute("data-swap") || 1, used = {}, res = [];
    all(".krr", kr).forEach(function(r){
      var f = all(".answer", r), hit = -1, ord = null;
      set.some(function(e, i){
        if(used[i]) return false;
        var ok = f.slice(0, sw).every(function(x, j){ return eq(x.value, e[j]); });
        var ok2 = sw === 2 && eq(f[0].value, e[1]) && eq(f[1].value, e[0]);
        if(ok || ok2){ hit = i; ord = ok ? e : [e[1], e[0]].concat(e.slice(2)); return true; }
        return false;
      });
      if(hit >= 0) used[hit] = 1;
      f.forEach(function(x, j){
        var good = hit >= 0 && eq(x.value, ord[j]);
        if(hit < 0 && j < sw) good = false;
        res.push([x, good]);
      });
    });
    return res;
  }
  function isRight(f){
    var kr = f.closest(".kr[data-set]");
    if(kr){ var o = rowRes(kr).filter(function(p){ return p[0] === f; })[0]; return !!(o && o[1]); }
    if(f.classList.contains("x-h")) return f.value === f.getAttribute("data-a");
    return eq(f.value, f.getAttribute("data-a"));
  }
  function checkable(f){ return f.hasAttribute("data-a") || !!f.closest(".kr[data-set]"); }
  var F = all(".answer", root);

  /* שמירה במכשיר. נטען לפני bagrut-mark.js, כך שהסימונים מצוירים מהערך השמור */
  try{
    var d = JSON.parse(localStorage.getItem(KEY) || "null");
    if(d) F.forEach(function(f){ var v = d[f.getAttribute("data-id")]; if(v && !f.value) f.value = v; });
  }catch(e){}
  var t = null;
  function save(){ var o = {}; F.forEach(function(f){ o[f.getAttribute("data-id")] = f.value; }); try{ localStorage.setItem(KEY, JSON.stringify(o)); }catch(e){} }

  function box(f){ return f.classList.contains("x-h") ? f.closest(".x-mk") : f; }
  function clear(f){ var b = box(f); b.classList.remove("ok", "no"); f.removeAttribute("aria-invalid"); }
  root.addEventListener("input", function(e){
    if(!e.target.classList || !e.target.classList.contains("answer")) return;
    clear(e.target); clearTimeout(t); t = setTimeout(save, 300); marks();
  });
  root.addEventListener("click", function(e){
    var b = e.target.closest && e.target.closest(".kchk");
    if(!b) return;
    var s = b.closest(".ks"), n = 0, r = 0, em = 0;
    all(".answer", s).forEach(function(f){
      if(!checkable(f)) return;
      n++; clear(f);
      if(!f.value.trim()){ em++; return; }
      var ok = isRight(f); if(ok) r++;
      box(f).classList.add(ok ? "ok" : "no"); f.setAttribute("aria-invalid", String(!ok));
    });
    s.querySelector(".ksum").textContent = !n ? "כאן כותבים במילים שלכם. השוו לתשובה שלמטה." :
      "✓ " + r + " מתוך " + n + " נכונות" + (em ? " · " + em + " עוד ריקות" : "") + (r === n ? ". כל הכבוד!" : ". מה שמסומן באדום, נסו שוב.");
  });
  /* לשליחה למורה (assets/autoscore.js) */
  (window.BM_SCORERS = window.BM_SCORERS || []).push(function(){
    var c = F.filter(checkable);
    return { correct:c.filter(function(f){ return f.value && isRight(f); }).length, total:c.length };
  });
  (window.BM_FIELD_CHECKERS = window.BM_FIELD_CHECKERS || []).push(function(f){
    if(F.indexOf(f) < 0 || !checkable(f)) return null;
    return !!(f.value && isRight(f));
  });

  /* שאלה אחת בכל פעם */
  var S = all(".ks", root), N = all(".nv button", root), P = document.getElementById("kPrev"), X = document.getElementById("kNext"), cur = 1;
  try{ cur = +localStorage.getItem(KEY + ":n") || 1; }catch(e){}
  function full(s){ return all(".answer", s).every(function(f){ return f.value.trim(); }); }
  function marks(){
    N.forEach(function(b, i){
      var dn = full(S[i]);
      b.classList.toggle("dn", dn);
      if(i + 1 === cur) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current");
      b.setAttribute("aria-label", "שאלה " + (i + 1) + (dn ? ", מולאה" : ""));
    });
  }
  function show(n, go){
    cur = Math.max(1, Math.min(S.length, n));
    S.forEach(function(s, i){ s.hidden = i + 1 !== cur; });
    P.hidden = cur === 1; X.hidden = cur === S.length; marks();
    try{ localStorage.setItem(KEY + ":n", cur); }catch(e){}
    if(go) root.querySelector(".nv").scrollIntoView({ block:"start" });
  }
  N.forEach(function(b){ b.addEventListener("click", function(){ show(+b.getAttribute("data-go"), 1); }); });
  P.addEventListener("click", function(){ show(cur - 1, 1); });
  X.addEventListener("click", function(){ show(cur + 1, 1); });
  show(cur);
})();
