/* ============================================================
   פתיחת התשובות לדוגמה המוצפנות של דף מבחן (רק במחוון, ?key=1)
   ============================================================
   בדף מבחן עם <meta name="bm-exam-key" content="assets/exam-keys/XXX.json">
   התשובות לדוגמה לא כתובות בדף. הן בקובץ מוצפן (tools/exam-keys.js).
   BM_EXAM_KEY_LOAD(קוד המחוונים) - טוען, פותח ומחזיר את data-model לשדות.
   מחזיר Promise: true = נפתח (או שאין קובץ), false = קוד שגוי או שגיאה.
   הקוד והתשובות לא נשמרים בשום מקום.
   ============================================================ */
(function(){
  "use strict";
  function b64(s){ var bin = atob(s), u = new Uint8Array(bin.length); for(var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; }
  var loaded = false;
  /* בחלק מהקבצים התשובות נשמרו עם קידוד HTML (&#x27; במקום ') - מפענחים לטקסט רגיל */
  function unent(t){ t = String(t == null ? "" : t); if(!/&(#x?[0-9a-f]+|[a-z]+);/i.test(t)) return t; var d = document.createElement("textarea"); d.innerHTML = t; return d.value; }
  function openBlob(j, code){
    return crypto.subtle.importKey("raw", new TextEncoder().encode(code), "PBKDF2", false, ["deriveKey"])
      .then(function(k){ return crypto.subtle.deriveKey({ name: "PBKDF2", salt: b64(j.salt), iterations: j.iter || 400000, hash: "SHA-256" }, k, { name: "AES-GCM", length: 256 }, false, ["decrypt"]); })
      .then(function(key){ return crypto.subtle.decrypt({ name: "AES-GCM", iv: b64(j.iv) }, key, b64(j.ct)); })
      .then(function(buf){ return JSON.parse(new TextDecoder().decode(buf)); });
  }
  /* תשובון גדול (tools/key-data.js): <meta name="bm-key-data" content="GLOBAL|assets/exam-keys/x.json"> */
  var dataLoaded = false;
  function dataMetas(){
    return Array.prototype.filter.call(document.querySelectorAll('meta[name="bm-key-data"]'), function(m){ return /^\w+\|/.test(m.content || ""); });
  }
  window.BM_KEY_DATA_LOAD = function(code){
    var ms = dataMetas();
    if(!ms.length || dataLoaded) return Promise.resolve(true);
    code = String(code == null ? "" : code).trim();
    if(!code || !window.crypto || !crypto.subtle) return Promise.resolve(false);
    return Promise.all(ms.map(function(m){
      var p = m.content.split("|");
      return fetch(p[1] + "?t=" + Date.now(), { cache: "no-store" })
        .then(function(r){ if(!r.ok) throw new Error("http " + r.status); return r.json(); })
        .then(function(j){ return openBlob(j, code); })
        .then(function(o){ window[p[0]] = o.data; });
    })).then(function(){ dataLoaded = true; return true; }, function(){ return false; });
  };
  /* תשובות סגורות של מבחן (tools/closed-keys.js): <meta name="bm-closed-key" content="assets/exam-keys/x-closed.json">
     בדף עצמו אין תשובות (הבדיקה בשרת). במחוון ובבדיקה מחדש - מחזירים אותן לדף אחרי קוד המחוונים. */
  var closedLoaded = false;
  function closedMeta(){ var m = document.querySelector('meta[name="bm-closed-key"]'); return m && m.content ? m : null; }
  function byId(id){ return Array.prototype.filter.call(document.querySelectorAll("[data-id]"), function(el){ return el.getAttribute("data-id") === id; }); }
  window.BM_CLOSED_KEY_FETCH = function(url, code){
    return fetch(url + "?t=" + Date.now(), { cache: "no-store" })
      .then(function(r){ if(!r.ok) throw new Error("http " + r.status); return r.json(); })
      .then(function(j){ return openBlob(j, code); });
  };
  window.BM_CLOSED_KEY_LOAD = function(code){
    var m = closedMeta();
    if(!m || closedLoaded) return Promise.resolve(true);
    code = String(code == null ? "" : code).trim();
    if(!code || !window.crypto || !crypto.subtle) return Promise.resolve(false);
    return window.BM_CLOSED_KEY_FETCH(m.content, code).then(function(K){
      Object.keys(K.f || {}).forEach(function(id){ byId(id).forEach(function(el){ el.setAttribute("data-answer", K.f[id].a.join("|")); }); });
      Object.keys(K.x || {}).forEach(function(id){ byId(id).forEach(function(el){ el.setAttribute("data-answer", K.x[id]); }); });
      if(K.caAll && window.CORRECT_ANSWERS && typeof window.CORRECT_ANSWERS === "object") Object.assign(window.CORRECT_ANSWERS, K.caAll);
      var groups = document.querySelectorAll(".mc-group");
      Object.keys(K.mco || {}).forEach(function(gi){
        var g = groups[Number(gi)]; if(!g) return;
        var opts = g.querySelectorAll(".mc-option");
        K.mco[gi].forEach(function(i){ if(opts[i]) opts[i].setAttribute("data-correct", "true"); });
      });
      closedLoaded = true;
      return true;
    }, function(){ return false; });
  };
  /* הכול יחד: תשובות לדוגמה + תשובונים + תשובות סגורות */
  window.BM_KEYS_NEEDED = function(){
    return (window.BM_EXAM_KEY_NEEDED && window.BM_EXAM_KEY_NEEDED()) || (dataMetas().length > 0 && !dataLoaded) || (!!closedMeta() && !closedLoaded);
  };
  window.BM_KEYS_UNLOCK = function(code){
    return Promise.all([window.BM_EXAM_KEY_LOAD(code), window.BM_KEY_DATA_LOAD(code), window.BM_CLOSED_KEY_LOAD(code)])
      .then(function(r){ return r[0] && r[1] && r[2]; });
  };
  window.BM_EXAM_KEY_NEEDED = function(){
    var m = document.querySelector('meta[name="bm-exam-key"]');
    return !!(m && m.content) && !loaded;
  };
  window.BM_EXAM_KEY_LOAD = function(code){
    var m = document.querySelector('meta[name="bm-exam-key"]');
    if(!m || !m.content || loaded) return Promise.resolve(true);
    code = String(code == null ? "" : code).trim();
    if(!code || !window.crypto || !crypto.subtle || !window.TextEncoder) return Promise.resolve(false);
    var j;
    return fetch(m.content + (m.content.indexOf("?") < 0 ? "?t=" + Date.now() : ""), { cache: "no-store" })
      .then(function(r){ if(!r.ok) throw new Error("http " + r.status); return r.json(); })
      .then(function(x){
        j = x;
        return crypto.subtle.importKey("raw", new TextEncoder().encode(code), "PBKDF2", false, ["deriveKey"]);
      })
      .then(function(k){
        return crypto.subtle.deriveKey({ name: "PBKDF2", salt: b64(j.salt), iterations: j.iter || 400000, hash: "SHA-256" },
          k, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
      })
      .then(function(key){ return crypto.subtle.decrypt({ name: "AES-GCM", iv: b64(j.iv) }, key, b64(j.ct)); })
      .then(function(buf){
        var models = JSON.parse(new TextDecoder().decode(buf));
        Object.keys(models).forEach(function(id){
          Array.prototype.forEach.call(document.querySelectorAll("[data-id]"), function(el){
            if(el.getAttribute("data-id") === id) el.setAttribute("data-model", unent(models[id]));
          });
        });
        loaded = true;
        return true;
      })
      .catch(function(){ return false; });
  };
})();
