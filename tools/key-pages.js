#!/usr/bin/env node
/* ============================================================
   נעילת דפי מחוון שלמים (דפי "...-answers") בהצפנה
   ============================================================
   למה: בדפי המחוון התשובות היו כתובות בקוד הדף (לפעמים רק בקידוד
   base64, שאינו הצפנה). מי שפותח את קוד הדף יכול היה לקרוא אותן.
   הכלי מחליף כל דף בדף שער קטן + הדף המקורי מוצפן (AES-GCM, מפתח
   מ-PBKDF2 של "קוד המחוונים"). אחרי הקלדת הקוד, assets/key-gate.js
   פותח את ההצפנה וטוען את הדף המקורי בדיוק כמו שהיה.

   שימוש (הקוד לא נשמר בשום קובץ):
     EXAM_KEY_CODE=<קוד> node tools/key-pages.js lock  ptp-exam-answers.html ...
     EXAM_KEY_CODE=<קוד> node tools/key-pages.js open  ptp-exam-answers.html ...

   lock - נועל דף (אם הוא כבר נעול - לא נוגע בו).
   open - מחזיר את הדף המקורי לעריכה. אחרי העריכה: lock שוב, ורק אז מעלים.
   אסור להעלות לאתר דף במצב open.

   שימו לב: המאגר ציבורי. גרסאות קודמות שכבר פורסמו נשארות בהיסטוריה של GitHub.
   ============================================================ */
"use strict";
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const ROOT = path.resolve(__dirname, "..");
const ITER = 400000;
const CHECK_SALT = "bm-yeshi-code-v1";
const CHECK_HASH = "b03a702bf1eaab34431ac43149a370cda6d15ef77a50418f63b858de80d4ba11";
const MARK = "<!-- bm-key-page v1 -->";

function deriveKey(code, salt){ return crypto.pbkdf2Sync(Buffer.from(code, "utf8"), salt, ITER, 32, "sha256"); }
function encrypt(code, text){
  const salt = crypto.randomBytes(16), iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv("aes-256-gcm", deriveKey(code, salt), iv);
  const ct = Buffer.concat([c.update(Buffer.from(JSON.stringify(text), "utf8")), c.final(), c.getAuthTag()]);
  return { v: 1, iter: ITER, salt: salt.toString("base64"), iv: iv.toString("base64"), ct: ct.toString("base64") };
}
function decrypt(code, j){
  const raw = Buffer.from(j.ct, "base64"), tag = raw.subarray(raw.length - 16), body = raw.subarray(0, raw.length - 16);
  const d = crypto.createDecipheriv("aes-256-gcm", deriveKey(code, Buffer.from(j.salt, "base64")), Buffer.from(j.iv, "base64"));
  d.setAuthTag(tag);
  return JSON.parse(Buffer.concat([d.update(body), d.final()]).toString("utf8"));
}
function esc(s){ return String(s).replace(/[&<>"]/g, function(c){ return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

function gatePage(title, enc){
  return "<!doctype html>\n" + MARK + "\n" +
'<html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">\n' +
'<meta name="robots" content="noindex"><title>' + esc(title) + '</title>\n' +
'<style>:root{--bg:#F6F1E6;--card:#fff;--ink:#1F3A4D;--mute:#5B6B78;--acc:#1F4E46;--line:#E2D8C3}' +
'body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:var(--bg);color:var(--ink);font:18px/1.6 Heebo,Rubik,Arial,sans-serif;padding:16px}' +
'.kg{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:28px 26px;max-width:440px;width:100%;box-shadow:0 8px 30px rgba(31,58,77,.08);text-align:center}' +
'.kg h1{font-size:1.35rem;margin:.3rem 0 .4rem}.kg p{color:var(--mute);margin:.3rem 0 1rem}.ico{font-size:2.2rem}' +
'.kg form{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}' +
'.kg input{font:inherit;padding:10px 12px;border:2px solid var(--line);border-radius:12px;width:12ch;text-align:center;letter-spacing:.15em}' +
'.kg button{font:inherit;font-weight:700;padding:10px 20px;border:0;border-radius:12px;background:var(--acc);color:#fff;cursor:pointer}' +
'.kg button[disabled]{opacity:.6;cursor:wait}.kg input:focus-visible,.kg button:focus-visible{outline:3px solid #FF7A1A;outline-offset:2px}' +
'#kgMsg{min-height:1.6em;margin:.8rem 0 0;font-weight:600}#kgMsg.err{color:#B3261E}' +
'.back{display:inline-block;margin-top:1rem;color:var(--acc)}</style></head>\n' +
'<body><main class="kg"><div class="ico" aria-hidden="true">🗝️</div><h1>' + esc(title) + '</h1>' +
'<p>זהו מחוון למורה. כדי לפתוח אותו, הקלידו את קוד המחוונים.</p>' +
'<form id="kgForm" autocomplete="off"><label for="kgCode" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap">קוד המחוונים</label>' +
'<input id="kgCode" type="password" inputmode="numeric" autocomplete="off" required>' +
'<button type="submit" id="kgBtn">פתיחה</button></form><p id="kgMsg" role="status" aria-live="polite"></p>' +
'<a class="back" href="index.html">לדף הבית</a></main>\n' +
'<script>window.BM_KEY_PAGE=' + JSON.stringify(enc) + ';</script>\n' +
'<script src="assets/key-gate.js?v=1"></script>\n</body></html>\n';
}

const mode = process.argv[2];
const pages = process.argv.slice(3);
const code = String(process.env.EXAM_KEY_CODE || "").trim();
if(!code){ console.error("חסר EXAM_KEY_CODE"); process.exit(1); }
const chk = crypto.pbkdf2Sync(Buffer.from(code, "utf8"), Buffer.from(CHECK_SALT, "utf8"), ITER, 32, "sha256").toString("hex");
if(chk !== CHECK_HASH){ console.error("קוד המחוונים שגוי - לא בוצע כלום"); process.exit(1); }
if(!/^(lock|open)$/.test(mode || "") || !pages.length){ console.error("שימוש: EXAM_KEY_CODE=... node tools/key-pages.js lock|open page.html ..."); process.exit(1); }

for(const p of pages){
  const file = path.resolve(ROOT, p);
  const html = fs.readFileSync(file, "utf8");
  const locked = html.indexOf(MARK) !== -1;
  if(mode === "lock"){
    if(locked){ console.log(p + ": כבר נעול"); continue; }
    const t = /<title>([^<]*)<\/title>/i.exec(html);
    const title = t ? t[1].replace(/&quot;/g, '"').replace(/&amp;/g, "&").trim() : "מחוון למורה";
    const enc = encrypt(code, html);
    if(decrypt(code, enc) !== html){ console.error(p + ": בדיקת פתיחה נכשלה"); process.exit(1); }
    fs.writeFileSync(file, gatePage(title, enc));
    console.log(p + ": ננעל (" + html.length + " תווים)");
  } else {
    if(!locked){ console.log(p + ": לא נעול"); continue; }
    const m = /window\.BM_KEY_PAGE=(\{[^<]*\});<\/script>/.exec(html);
    if(!m){ console.error(p + ": לא נמצא תוכן מוצפן"); process.exit(1); }
    fs.writeFileSync(file, decrypt(code, JSON.parse(m[1])));
    console.log(p + ": נפתח לעריכה - לנעול שוב לפני העלאה!");
  }
}
