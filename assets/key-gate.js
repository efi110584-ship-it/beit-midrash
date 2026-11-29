/* ============================================================
   שער לדף מחוון נעול (tools/key-pages.js)
   ============================================================
   הדף המקורי שמור מוצפן ב-window.BM_KEY_PAGE. אחרי הקלדת קוד
   המחוונים הוא נפתח ונטען במקום השער, בדיוק כמו שהיה (כולל הסקריפטים).
   הקוד לא נשמר. אחרי פתיחה מוצלחת נשמר רק סימון "מורה" לחלון הזה
   (teacherAreaUnlocked), כמו שהמחוונים עשו תמיד.
   ============================================================ */
(function(){
  "use strict";
  var E = window.BM_KEY_PAGE;
  var form = document.getElementById("kgForm"), input = document.getElementById("kgCode"),
      btn = document.getElementById("kgBtn"), msg = document.getElementById("kgMsg");
  function b64(s){ var bin = atob(s), u = new Uint8Array(bin.length); for(var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; }
  function say(t, err){ msg.textContent = t; msg.className = err ? "err" : ""; }
  function open(code){
    var enc = new TextEncoder();
    return crypto.subtle.importKey("raw", enc.encode(code), "PBKDF2", false, ["deriveKey"])
      .then(function(k){ return crypto.subtle.deriveKey({ name: "PBKDF2", salt: b64(E.salt), iterations: E.iter || 400000, hash: "SHA-256" }, k, { name: "AES-GCM", length: 256 }, false, ["decrypt"]); })
      .then(function(key){ return crypto.subtle.decrypt({ name: "AES-GCM", iv: b64(E.iv) }, key, b64(E.ct)); })
      .then(function(buf){ return JSON.parse(new TextDecoder().decode(buf)); });
  }
  if(!E || !form){ return; }
  if(!window.crypto || !crypto.subtle){ say("הדפדפן הזה לא יכול לפתוח את המחוון. נסו בכרום או באדג׳ מעודכן.", true); return; }
  try{ input.focus(); }catch(e){}
  form.addEventListener("submit", function(ev){
    ev.preventDefault();
    var code = String(input.value || "").trim();
    if(!code) return;
    btn.disabled = true; say("פותח…");
    open(code).then(function(html){
      try{ sessionStorage.setItem("teacherAreaUnlocked", "1"); }catch(e){}
      document.open(); document.write(html); document.close();
    }, function(){
      btn.disabled = false; input.select();
      say("הקוד שגוי. נסו שוב.", true);
    });
  });
})();
