/* חיפוש מהיר של דפים באזור המורה.
   מוסיף תיבת חיפוש ו"אחרונים" מעל רשימות הדפים הארוכות:
   - "שליחת הכיתה לדף" ו"דף פתיחה" (ניהול שיעור)
   - "משימה חדשה" (יחידה + דף) במשימות לתלמידים
   הרשימות המקוריות נשארות כמו שהן; החיפוש רק בוחר בהן את הדף. */
(function(){
  'use strict';
  var NIQ = /[֑-ׇ]/g;
  function norm(s){ return String(s || '').replace(NIQ, '').replace(/[״"'׳`.,:;()\[\]\-–—·|/]/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase(); }
  function words(q){ return norm(q).split(' ').filter(Boolean); }
  function matches(hay, ws){ for(var i = 0; i < ws.length; i++){ if(hay.indexOf(ws[i]) < 0) return false; } return true; }
  function store(key){ try{ return JSON.parse(localStorage.getItem(key) || '[]'); }catch(e){ return []; } }
  function remember(key, v){
    if(!v) return;
    var a = store(key).filter(function(x){ return x !== v; }); a.unshift(v);
    try{ localStorage.setItem(key, JSON.stringify(a.slice(0, 6))); }catch(e){}
  }
  function el(tag, cls, text){ var n = document.createElement(tag); if(cls) n.className = cls; if(text) n.textContent = text; return n; }

  var css = el('style');
  css.textContent =
    '.pp{margin:6px 0 8px;flex-basis:100%}' +
    '.pp-in{width:100%;box-sizing:border-box;min-height:44px;font:inherit;font-size:1rem;padding:8px 12px 8px 36px;border:2px solid #9FB8D9;border-radius:10px;background:#fff url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2718%27 height=%2718%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%235b6f87%27 stroke-width=%272.5%27%3E%3Ccircle cx=%2711%27 cy=%2711%27 r=%277%27/%3E%3Cpath d=%27m20 20-4-4%27/%3E%3C/svg%3E") no-repeat left 10px center}' +
    '.pp-in:focus-visible{outline:3px solid #FFB86B;outline-offset:2px}' +
    '.pp-res{list-style:none;margin:4px 0 0;padding:0;display:flex;flex-direction:column;gap:3px;max-height:320px;overflow:auto}' +
    '.pp-res:empty{display:none}' +
    '.pp-res button,.pp-rec button{width:100%;text-align:right;min-height:40px;font:inherit;font-size:.95rem;padding:6px 10px;border:1px solid #D3DDEA;border-radius:9px;background:#F7FAFE;color:#13304F;cursor:pointer;line-height:1.35}' +
    '.pp-res button:hover,.pp-res button:focus-visible,.pp-rec button:hover{background:#E6EFFA;border-color:#7FA3CF}' +
    '.pp-res small{display:block;color:#5B6F87;font-size:.8rem}' +
    '.pp-rec{display:flex;flex-wrap:wrap;gap:5px;margin:6px 0 0;align-items:center}' +
    '.pp-rec span{font-size:.82rem;color:#5B6F87}' +
    '.pp-rec button{width:auto;min-height:34px;padding:3px 10px;font-size:.85rem;background:#FFF6E6;border-color:#EBCB95}' +
    '.pp-none{font-size:.88rem;color:#5B6F87;margin:4px 2px}' +
    '.pp-ok{font-size:.88rem;color:#1E7A46;margin:4px 2px;font-weight:700}';
  document.head.appendChild(css);

  /* בונה את רכיב החיפוש. items(): [{v,label,sub,hay}] · pick(item) · recKey · labelOf(v) */
  function picker(opts){
    var box = el('div', 'pp'), input = el('input', 'pp-in'), res = el('ul', 'pp-res'), rec = el('div', 'pp-rec'), note = el('p', 'pp-ok');
    input.type = 'search'; input.placeholder = opts.placeholder || 'חיפוש דף לפי שם, נושא או מקצוע…';
    input.setAttribute('aria-label', opts.aria || 'חיפוש דף'); input.autocomplete = 'off';
    note.setAttribute('role', 'status'); note.setAttribute('aria-live', 'polite');
    box.append(input, res, note, rec);
    function choose(it){
      opts.pick(it); remember(opts.recKey, it.v);
      input.value = ''; res.replaceChildren(); note.textContent = '✓ נבחר: ' + it.label; drawRec();
    }
    function btn(it, small){
      var b = el('button'); b.type = 'button';
      b.append(document.createTextNode(it.label)); if(small && it.sub){ var s = el('small', null, it.sub); b.appendChild(s); }
      b.addEventListener('click', function(){ choose(it); });
      return b;
    }
    function search(){
      var ws = words(input.value); res.replaceChildren(); note.textContent = '';
      if(!ws.length) return;
      var all = opts.items(), hits = all.filter(function(it){ return matches(it.hay, ws); }).slice(0, 15);
      if(!hits.length){ var p = el('li'); p.appendChild(el('p', 'pp-none', 'לא נמצא דף. נסו מילה אחרת (למשל: גזרות, משקלים, יונה).')); res.appendChild(p); return; }
      hits.forEach(function(it){ var li = el('li'); li.appendChild(btn(it, true)); res.appendChild(li); });
    }
    function drawRec(){
      rec.replaceChildren();
      var all = opts.items(), by = {}; all.forEach(function(it){ by[it.v] = it; });
      var list = store(opts.recKey).map(function(v){ return by[v]; }).filter(Boolean);
      if(!list.length) return;
      rec.appendChild(el('span', null, 'אחרונים:'));
      list.forEach(function(it){ rec.appendChild(btn(it, false)); });
    }
    input.addEventListener('input', search);
    input.addEventListener('keydown', function(e){
      if(e.key === 'Enter'){ e.preventDefault(); var f = res.querySelector('button'); if(f) f.click(); }
      if(e.key === 'Escape'){ input.value = ''; res.replaceChildren(); }
    });
    box.refresh = drawRec; drawRec();
    return box;
  }

  /* ---- רשימות דפים בניהול שיעור (select עם optgroup) ---- */
  function enhanceSelect(sel, recKey){
    if(!sel || sel.dataset.pp) return; sel.dataset.pp = '1';
    function items(){
      return Array.prototype.map.call(sel.options, function(o){
        var g = o.parentNode && o.parentNode.label || '';
        return { v:o.value, label:o.textContent, sub:g, hay:norm(o.textContent + ' ' + g + ' ' + (o.getAttribute('data-label') || '')), o:o };
      });
    }
    var box = picker({ recKey:recKey, items:items, pick:function(it){ sel.value = it.v; sel.dispatchEvent(new Event('change', { bubbles:true })); } });
    sel.parentNode.insertBefore(box, sel);
    sel.addEventListener('change', function(){ remember(recKey, sel.value); box.refresh(); });
  }

  /* ---- משימה חדשה: יחידה + דף ---- */
  function enhanceTask(){
    var cls = document.getElementById('ttTaskCls'), unit = document.getElementById('ttTaskUnit'), page = document.getElementById('ttTaskPage');
    if(!cls || !unit || !page || unit.dataset.pp) return; unit.dataset.pp = '1';
    function units(){ return (window.BM_UNITS || []).filter(function(u){ return u.class === cls.value && (u.topics || []).some(function(t){ return t.url; }); }); }
    function items(){
      var out = [];
      units().forEach(function(u, i){
        (u.topics || []).forEach(function(t){
          if(!t.url) return;
          out.push({ v:t.url, ui:i, label:t.title, sub:u.title, hay:norm(t.title + ' ' + u.title + ' ' + (u.subject || '') + ' ' + (u.category || '') + ' ' + (t.k || '')) });
        });
      });
      return out;
    }
    var box = picker({
      recKey:'bm-pp-task', items:items,
      placeholder:'חיפוש דף לשיוך: הקלידו שם או נושא (למשל: מערכת הצורות)…', aria:'חיפוש דף למשימה',
      pick:function(it){
        unit.value = String(it.ui); unit.dispatchEvent(new Event('change', { bubbles:true }));
        page.value = it.v; page.dispatchEvent(new Event('change', { bubbles:true }));
      }
    });
    var lbl = document.querySelector('label[for="ttTaskUnit"]');
    var head = el('label', 'tt-label', '🔎 חיפוש מהיר'); head.style.display = 'block';
    var wrap = el('div'); wrap.append(head, box);
    unit.parentNode.insertBefore(wrap, lbl || unit);
    var hint = el('p', 'tt-note', 'או בחרו ידנית מהרשימות:'); hint.style.margin = '6px 0 0';
    unit.parentNode.insertBefore(hint, lbl || unit);
    cls.addEventListener('change', function(){ box.refresh(); });
    page.addEventListener('change', function(){ remember('bm-pp-task', page.value); box.refresh(); });
  }

  /* ---- סידור הרשימות הנפתחות בקבוצות ----
     שיעורים לפי סדרות (תצורת השם, משקלים, מיקוד…) ← דפי עבודה ותרגול ← סיכומים וטבלאות ← מבחנים */
  var SERIES_NAME = { 'גזרת':'גזרות' };
  function kind(title){
    var t = norm(title);
    if(/^חזרה למבחן|לקראת המבחן/.test(t)) return 'work';
    if(/מבחן/.test(t)) return 'exam';
    if(/דף עבודה|תרגול|בדיקה עצמית|משימת סיכום|חזרה/.test(t)) return 'work';
    if(/סיכום|טבלא|טבלת/.test(t)) return 'sum';
    return 'lesson';
  }
  var KIND_LABEL = { work:'✏️ דפי עבודה ותרגול', sum:'📋 סיכומים וטבלאות', exam:'📝 מבחנים' };
  function seriesOf(title){
    var m = String(title).split(/\s*[,:—–]\s*|\s+-\s+/);
    if(m.length > 1 && m[0].length < 30) return m[0].trim();
    var w = String(title).trim().split(/\s+/)[0];
    return SERIES_NAME[w] ? w : '';
  }
  /* opts: מערך option. מחזיר [{label, opts}] לפי הסדר */
  function groupOptions(opts, prefix){
    /* יחידה עם קטגוריות קבועות (assets/topic-cats.js) */
    if(window.BM_TOPIC_CATS && window.BM_CAT_SPLIT){
      for(var key in window.BM_TOPIC_CATS){
        var known = {}; window.BM_TOPIC_CATS[key].forEach(function(c){ c[1].forEach(function(u){ known[u] = 1; }); });
        var hit = opts.filter(function(o){ return known[String(o.value).split('#')[0]]; }).length;
        if(hit >= Math.max(3, opts.length / 2)){
          var byUrl = {}; opts.forEach(function(o){ byUrl[o.value] = o; });
          var gs = window.BM_CAT_SPLIT(key, opts.map(function(o){ return { url:o.value, title:o.textContent }; })).map(function(g){
            return { label:(prefix ? prefix + ' · ' : '') + g.label, opts:g.topics.map(function(t){ var o = byUrl[t.url]; if(o && t.title !== o.textContent && !o.getAttribute('data-label')) o.setAttribute('data-label', o.textContent); if(o) o.textContent = t.title; return o; }).filter(Boolean) };
          });
          return gs;
        }
      }
    }
    var lessons = [], other = { work:[], sum:[], exam:[] };
    opts.forEach(function(o){ var k = kind(o.textContent); if(k === 'lesson') lessons.push(o); else other[k].push(o); });
    var count = {}; lessons.forEach(function(o){ var s = seriesOf(o.textContent); if(s) count[s] = (count[s] || 0) + 1; });
    var groups = [], byName = {}, general = [];
    lessons.forEach(function(o){
      var s = seriesOf(o.textContent);
      if(s && count[s] > 1){
        if(!byName[s]){ byName[s] = { label:'📚 ' + (SERIES_NAME[s] || s), opts:[] }; groups.push(byName[s]); }
        byName[s].opts.push(o);
      } else general.push(o);
    });
    if(general.length) groups.unshift({ label:'📚 שיעורים', opts:general });
    ['work', 'sum', 'exam'].forEach(function(k){ if(other[k].length) groups.push({ label:KIND_LABEL[k], opts:other[k] }); });
    if(prefix) groups.forEach(function(g){ g.label = prefix + ' · ' + g.label; });
    return groups;
  }
  function fill(sel, groups, before){
    var val = sel.value;
    sel.replaceChildren.apply(sel, before || []);
    groups.forEach(function(g){
      if(g.opts.length === 1 && g.plain){ sel.appendChild(g.opts[0]); return; }
      var og = document.createElement('optgroup'); og.label = g.label;
      g.opts.forEach(function(o){ og.appendChild(o); }); sel.appendChild(og);
    });
    sel.value = val; if(sel.selectedIndex < 0) sel.selectedIndex = 0;
  }
  /* "דף" במשימה חדשה: מתמלא מחדש בכל החלפת יחידה */
  function organizeTaskPage(){
    var page = document.getElementById('ttTaskPage');
    if(!page || page.dataset.ppOrg) return; page.dataset.ppOrg = '1';
    var busy = false;
    function run(){
      if(busy || page.querySelector('optgroup') || page.options.length < 8) return;
      busy = true;
      try{ fill(page, groupOptions(Array.prototype.slice.call(page.options))); } finally { busy = false; }
    }
    run();
    new MutationObserver(run).observe(page, { childList:true });
  }
  /* "שליחת הכיתה לדף" / "דף פתיחה": כל יחידה מתחלקת לכמה קבוצות */
  function organizeTargets(sel){
    if(!sel || sel.dataset.ppOrg) return; sel.dataset.ppOrg = '1';
    var val = sel.value, out = [];
    Array.prototype.forEach.call(sel.children, function(og){
      if(og.tagName !== 'OPTGROUP'){ out.push({ raw:og }); return; }
      var opts = Array.prototype.slice.call(og.children);
      if(opts.length < 8){ out.push({ raw:og }); return; }
      var whole = opts.filter(function(o){ return / - כל היחידה$/.test(o.textContent); });
      var rest = opts.filter(function(o){ return whole.indexOf(o) < 0; });
      var gs = groupOptions(rest, og.label);
      if(whole.length && gs.length) gs[0].opts = whole.concat(gs[0].opts);
      gs.forEach(function(g){ out.push(g); });
    });
    sel.replaceChildren();
    out.forEach(function(g){
      if(g.raw){ sel.appendChild(g.raw); return; }
      var og = document.createElement('optgroup'); og.label = g.label;
      g.opts.forEach(function(o){ og.appendChild(o); }); sel.appendChild(og);
    });
    sel.value = val; if(sel.selectedIndex < 0) sel.selectedIndex = 0;
  }

  function scan(){
    organizeTargets(document.getElementById('ttNavTarget'));
    organizeTargets(document.getElementById('ttLessonTarget'));
    organizeTaskPage();
    enhanceSelect(document.getElementById('ttNavTarget'), 'bm-pp-nav');
    enhanceSelect(document.getElementById('ttLessonTarget'), 'bm-pp-nav');
    enhanceTask();
  }
  function start(){
    scan(); var pend = false;
    new MutationObserver(function(){ if(pend) return; pend = true; setTimeout(function(){ pend = false; scan(); }, 300); })
      .observe(document.body, { childList:true, subtree:true });
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
