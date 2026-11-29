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
            if(el.getAttribute("data-id") === id) el.setAttribute("data-model", models[id]);
          });
        });
        loaded = true;
        return true;
      })
      .catch(function(){ return false; });
  };
})();
