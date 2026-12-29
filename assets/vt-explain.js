/* ============================================================
   הסבר הפסוקים בחלון - בטבלאות פסוק / סיכום / שאלה (table.vt)
   ============================================================
   עמודת "סיכום הפסוקים" לא מוצגת מראש. בכל שורה יש כפתור
   "📖 פתיחת ההסבר", והלחיצה פותחת חלון עם הפסוקים וההסבר שלהם.
   בחלון אפשר לעבור להסבר הקודם / הבא. מעל הטבלה יש מתג
   "להציג את כל ההסברים בטבלה" (נשמר בדפדפן). בהדפסה ההסברים מוצגים.
   ============================================================ */
(function(){
  "use strict";
  if(window.BM_VT_EXPLAIN) return;
  window.BM_VT_EXPLAIN = true;
  var KEY = "bm-vt-show-all";

  var css = ""
    + ".vtx-body{display:none}"
    + ".vtx-all .vtx-body{display:block}.vtx-all .vtx-btn{display:none}"
    + "table.vt:not(.vtx-all-t) .vt-hv{width:44%}table.vt:not(.vtx-all-t) .vt-hg{width:15%}table.vt:not(.vtx-all-t) .vt-ha{width:41%}"
    + "table.vt:not(.vtx-all-t) td.vt-g{vertical-align:middle;text-align:center;background:#F7FAF4}"
    + ".vtx-btn{font:inherit;font-weight:700;font-size:.95rem;color:#2C4F7A;background:#fff;border:2px solid #2C4F7A;border-radius:12px;padding:8px 10px;cursor:pointer;line-height:1.3;width:100%;max-width:150px}"
    + ".vtx-btn:hover,.vtx-btn:focus-visible{background:#2C4F7A;color:#fff;outline:none}"
    + ".vtx-btn.vtx-seen{border-color:#5E8C61;color:#3E6B41}.vtx-btn.vtx-seen:hover{background:#3E6B41;color:#fff}"
    + ".vtx-btn small{display:block;font-weight:500;font-size:.78rem;opacity:.85}"
    + ".vtx-bar{margin:10px;display:flex;gap:10px;align-items:center;flex-wrap:wrap;font-size:.95rem;color:#38404F}"
    + ".vtx-bar label{display:inline-flex;gap:6px;align-items:center;cursor:pointer;background:#F1F5FB;border:1px solid #D5DEEC;border-radius:99px;padding:4px 12px}"
    + ".vtx-ov{position:fixed;inset:0;background:rgba(20,30,45,.55);z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:16px}"
    + ".vtx-ov[hidden]{display:none}"
    + ".vtx-pn{background:#fff;border-radius:16px;max-width:680px;width:100%;max-height:88vh;display:flex;flex-direction:column;box-shadow:0 20px 50px rgba(0,0,0,.3);direction:rtl}"
    + ".vtx-hd{display:flex;align-items:center;gap:10px;padding:12px 16px;background:#2C4F7A;color:#fff;border-radius:16px 16px 0 0}"
    + ".vtx-hd h3{margin:0;font-size:1.15rem;flex:1}"
    + ".vtx-x{font:inherit;font-size:1.3rem;line-height:1;background:transparent;color:#fff;border:0;cursor:pointer;padding:4px 8px;border-radius:8px}.vtx-x:hover{background:rgba(255,255,255,.15)}"
    + ".vtx-bd{padding:14px 16px;overflow:auto}"
    + ".vtx-vs{background:#FBF7EC;border-radius:10px;padding:10px 12px;margin-bottom:12px;font-family:'Frank Ruhl Libre','David Libre',serif;font-size:1.15rem;line-height:1.75}"
    + ".vtx-vs b{font-family:inherit;color:#8A6A3A;font-size:.85rem;margin-inline-end:4px}"
    + ".vtx-lb{font-weight:700;color:#2C4F7A;margin:0 0 4px}"
    + ".vtx-tx{background:#F7FAF4;border-radius:10px;padding:10px 12px;line-height:1.8;font-size:1.05rem;color:#38404F}"
    + ".vtx-ft{display:flex;justify-content:space-between;gap:8px;padding:10px 16px;border-top:1px solid #E6E9EF}"
    + ".vtx-ft button{font:inherit;font-weight:600;background:#F1F5FB;border:1px solid #D5DEEC;color:#2C4F7A;border-radius:10px;padding:6px 14px;cursor:pointer}"
    + ".vtx-ft button:disabled{opacity:.4;cursor:default}"
    + ".vtx-ft span{align-self:center;color:#5E6B76;font-size:.9rem}"
    + ".vtx-src>div{font-size:1.15rem}.vtx-src small{display:block;color:#8A6A3A;font-family:inherit;font-size:.85rem;font-weight:700}.vtx-src b{color:#8A6A3A;font-size:.85rem}"
    + "@media (max-width:600px){.vtx-ov{padding:0;align-items:flex-end}.vtx-pn{border-radius:16px 16px 0 0;max-height:92vh}.vtx-btn{max-width:none}}"
    + "@media print{.vtx-body{display:block!important}.vtx-btn,.vtx-bar,.vtx-ov{display:none!important}}";

  var items = [];   /* {btn, title, verses:[[n,t]], html} */
  var ov, cur = -1, lastFocus = null;

  function store(k, v){ try{ if(v===undefined) return localStorage.getItem(k); localStorage.setItem(k, v); }catch(e){ return null; } }

  function groupTitle(tr){
    for(var r = tr; r; r = r.previousElementSibling){
      if(r.classList && r.classList.contains("vt-gt")){
        var c = r.cells[0].cloneNode(true);
        c.querySelectorAll(".vt-bchip").forEach(function(x){ x.remove(); });
        return c.textContent.trim();
      }
    }
    return "";
  }

  function prepare(table){
    if(table.dataset.vtx) return;
    table.dataset.vtx = "1";
    var rows = Array.prototype.slice.call(table.tBodies[0] ? table.tBodies[0].rows : []);
    rows.forEach(function(tr, i){
      var td = tr.querySelector("td.vt-g");
      if(!td) return;
      var span = parseInt(td.getAttribute("rowspan") || "1", 10) || 1;
      var verses = [];
      for(var j = i; j < rows.length && j < i + span; j++){
        /* תא פסוקים יכול להכיל כמה פסוקים (כל vt-vt עם ה-vt-vn שלפניו) */
        rows[j].querySelectorAll("td.vt-v .vt-vt").forEach(function(t){
          var n = t.previousElementSibling;
          verses.push([n && n.classList.contains("vt-vn") ? n.textContent.trim() : "", t.textContent.trim()]);
        });
      }
      var body = document.createElement("div");
      body.className = "vtx-body";
      while(td.firstChild) body.appendChild(td.firstChild);
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "vtx-btn";
      var rng = verses.length ? (verses.length > 1 ? "פסוקים " + verses[0][0] + "-" + verses[verses.length-1][0] : "פסוק " + verses[0][0]) : "";
      btn.innerHTML = "📖 פתיחת ההסבר" + (rng ? "<small>" + rng + "</small>" : "");
      var idx = items.length;
      btn.addEventListener("click", function(){ open(idx); });
      td.appendChild(btn);
      td.appendChild(body);
      items.push({ btn:btn, title:groupTitle(tr), verses:verses, body:body });
    });
  }

  function build(){
    ov = document.createElement("div");
    ov.className = "vtx-ov";
    ov.hidden = true;
    ov.innerHTML = '<div class="vtx-pn" role="dialog" aria-modal="true" aria-labelledby="vtxT">'
      + '<div class="vtx-hd"><h3 id="vtxT"></h3><button type="button" class="vtx-x" aria-label="סגירה">✕</button></div>'
      + '<div class="vtx-bd"><div class="vtx-vs"></div><p class="vtx-lb">📝 ההסבר</p><div class="vtx-tx"></div></div>'
      + '<div class="vtx-ft"><button type="button" class="vtx-pv">› הקודם</button><span class="vtx-ct"></span><button type="button" class="vtx-nx">הבא ‹</button></div></div>';
    document.body.appendChild(ov);
    ov.addEventListener("click", function(e){ if(e.target === ov) close(); });
    ov.querySelector(".vtx-x").addEventListener("click", close);
    ov.querySelector(".vtx-pv").addEventListener("click", function(){ if(cur > 0) open(cur - 1); });
    ov.querySelector(".vtx-nx").addEventListener("click", function(){ if(cur < items.length - 1) open(cur + 1); });
    document.addEventListener("keydown", function(e){
      if(ov.hidden) return;
      if(e.key === "Escape") close();
    });
  }

  function open(i){
    var it = items[i];
    if(!it) return;
    if(ov.hidden) lastFocus = document.activeElement;
    cur = i;
    ov.querySelector("#vtxT").textContent = it.title || "הסבר הפסוקים";
    var vs = ov.querySelector(".vtx-vs");
    vs.innerHTML = "";
    it.verses.forEach(function(v){
      var p = document.createElement("div");
      var b = document.createElement("b"); b.textContent = v[0];
      p.appendChild(b); p.appendChild(document.createTextNode(v[1]));
      vs.appendChild(p);
    });
    vs.hidden = !it.verses.length;
    var tx = ov.querySelector(".vtx-tx");
    tx.innerHTML = it.body.innerHTML;
    ov.querySelector(".vtx-ct").textContent = (i + 1) + " / " + items.length;
    ov.querySelector(".vtx-pv").disabled = i === 0;
    ov.querySelector(".vtx-nx").disabled = i === items.length - 1;
    ov.hidden = false;
    document.documentElement.style.overflow = "hidden";
    it.btn.classList.add("vtx-seen");
    ov.querySelector(".vtx-bd").scrollTop = 0;
    ov.querySelector(".vtx-x").focus();
  }

  function close(){
    ov.hidden = true;
    document.documentElement.style.overflow = "";
    var b = items[cur] && items[cur].btn;
    (b || lastFocus || document.body).focus && (b || lastFocus).focus();
  }

  function setAll(on, tables){
    document.body.classList.toggle("vtx-all", on);
    tables.forEach(function(t){ t.classList.toggle("vtx-all-t", on); });
    document.querySelectorAll(".vtx-bar input").forEach(function(c){ c.checked = on; });
    store(KEY, on ? "1" : "0");
  }

  /* כותרת פרשן בלי תווית המיומנות (.vt-skill) שבתוכה */
  function phText(ph){ var c = ph.cloneNode(true); c.querySelectorAll(".vt-skill").forEach(function(x){ x.remove(); }); return c.textContent.trim(); }

  /* ---------- הפסוק לפני דברי הפרשן ----------
     בכותרת של פרשן כמו 'רש"י (פסוק ב')' או 'רש"י (פסוקים י'-י"א)' מוסיפים
     לפני הציטוט את הפסוק עצמו, כפי שהוא מופיע בטבלת הפסוקים בדף. */
  /* מספר פסוק -> אותיות בלבד ("כ"ז, מ"א⭐" -> "מא") */
  function lbl(s){ s = String(s || ""); var i = s.lastIndexOf(","); if(i >= 0) s = s.slice(i + 1); return s.replace(/[^א-ת]/g, ""); }
  var REF = /פסוק(?:ים)?\s+([א-ת][א-ת"'׳״]{0,4})(?:\s*[-–]\s*([א-ת][א-ת"'׳״]{0,4})(?=[\s),;.]|$))?/;
  function versesRefs(){
    var list = [];
    document.querySelectorAll("td.vt-v").forEach(function(td){
      td.querySelectorAll(".vt-vt").forEach(function(t){
        var n = t.previousElementSibling;
        if(n && n.classList.contains("vt-vn")) list.push({ el:n, n:n.textContent.replace(/[⭐\s]+$/,"").trim(), k:lbl(n.textContent), t:t.textContent.trim() });
      });
    });
    if(!list.length) return;
    function before(x, y){ return !!(x.compareDocumentPosition(y) & Node.DOCUMENT_POSITION_FOLLOWING); }
    /* הפסוק הקרוב ביותר שמופיע לפני הפרשן (בדף עם שני פרקים מספרים חוזרים) */
    function find(k, at){
      var best = -1, after = -1;
      for(var i = 0; i < list.length; i++){
        if(list[i].k !== k) continue;
        if(before(list[i].el, at)) best = i; else if(after < 0) after = i;
      }
      return best >= 0 ? best : after;
    }
    function box(text, at){
      var m = text.match(REF);
      if(!m) return null;
      var a = find(lbl(m[1]), at); if(a < 0) return null;
      var z = a;
      if(m[2]){ var kz = lbl(m[2]); for(var j = a; j < list.length && j <= a + 6; j++) if(list[j].k === kz){ z = j; break; } }
      if(z - a > 5) z = a + 5;
      var d = document.createElement("div");
      d.className = "vt-src vtx-src";
      d.dataset.rng = a + "-" + z;
      var sm = document.createElement("small");
      sm.textContent = "📖 " + (z > a ? "הפסוקים:" : "הפסוק:");
      d.appendChild(sm);
      for(var i = a; i <= z; i++){
        var row = document.createElement("div");
        var vb = document.createElement("b"); vb.textContent = "(" + list[i].n + ") ";
        row.appendChild(vb); row.appendChild(document.createTextNode(list[i].t));
        d.appendChild(row);
      }
      return d;
    }
    document.querySelectorAll(".vt-prow").forEach(function(tr){
      var seen = {}, any = false;
      tr.querySelectorAll(".vt-c").forEach(function(c){
        var b = c.querySelector(":scope > b");
        if(!b || c.querySelector(".vt-src")) return;
        var anchor = b, txt = b.textContent;
        var sm = b.nextElementSibling;
        if(sm && sm.tagName === "SMALL"){ txt += " " + sm.textContent; anchor = sm; }
        var d = box(txt, c);
        if(!d) return;
        any = true;
        if(seen[d.dataset.rng]) return;
        seen[d.dataset.rng] = 1;
        anchor.insertAdjacentElement("afterend", d);
      });
      var ph = tr.querySelector(".vt-ph");
      if(!any && ph && !tr.querySelector(".vt-src")){
        var d = box(phText(ph), ph);
        var side = tr.querySelector(".vt-side > div");
        if(d && side) side.insertBefore(d, side.firstChild);
        else if(d) ph.insertAdjacentElement("afterend", d);
      }
    });
    /* פרשן יחיד: הכותרת שלו זהה לכותרת שמעליו - לא מציגים פעמיים */
    document.querySelectorAll(".vt-prow").forEach(function(tr){
      var ph = tr.querySelector(".vt-ph"), cs = tr.querySelectorAll(".vt-c");
      if(ph && cs.length === 1){
        var b = cs[0].querySelector(":scope > b");
        if(b && b.textContent.trim() === phText(ph)) b.hidden = true;
      }
    });
  }

  function init(){
    var tables = Array.prototype.slice.call(document.querySelectorAll("table.vt"));
    if(!tables.length) return;
    var st = document.createElement("style");
    st.textContent = css;
    document.head.appendChild(st);
    try{ versesRefs(); }catch(e){}
    tables.forEach(prepare);
    if(!items.length) return;
    build();
    tables.forEach(function(t){
      t.querySelectorAll(".vt-hg").forEach(function(h){ h.textContent = "📝 הסבר"; });
      var bar = document.createElement("div");
      bar.className = "vtx-bar";
      bar.innerHTML = '<span>💡 נסו קודם להבין את הפסוקים לבד, ורק אחר כך פתחו את ההסבר.</span>'
        + '<label><input type="checkbox"> להציג את כל ההסברים בטבלה</label>';
      bar.querySelector("input").addEventListener("change", function(){ setAll(this.checked, tables); });
      t.parentNode.insertBefore(bar, t);
    });
    setAll(store(KEY) === "1", tables);
  }

  if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
