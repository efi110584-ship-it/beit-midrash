#!/usr/bin/env node
/* ============================================================
   הצפנת קובצי תשובון גדולים (assets/*-key.js) שמגדירים משתנה גלובלי
   ============================================================
   למשל assets/history-29281-key.js (window.H29_KEY) ו-
   assets/bayit-chinuch-mishpacha-key.js (window.BHM_KEY).
   lock: התוכן עובר ל-assets/exam-keys/<שם>.json מוצפן, קובץ ה-JS נשאר ריק
         (כדי שהטעינה בדף לא תישבר), ונוסף לדף
         <meta name="bm-key-data" content="GLOBAL|assets/exam-keys/<שם>.json">.
         הדף פותח את התשובון רק במחוון, אחרי קוד המחוונים (assets/exam-keys.js).
   open: מחזיר את קובץ ה-JS המקורי לעריכה. לנעול שוב לפני העלאה!

   שימוש:
     EXAM_KEY_CODE=<קוד> node tools/key-data.js lock H29_KEY assets/history-29281-key.js history-29281.html
     EXAM_KEY_CODE=<קוד> node tools/key-data.js open H29_KEY assets/history-29281-key.js
   ============================================================ */
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const crypto = require("crypto");

const ROOT = path.resolve(__dirname, "..");
const ITER = 400000;
const CHECK_SALT = "bm-yeshi-code-v1";
const CHECK_HASH = "b03a702bf1eaab34431ac43149a370cda6d15ef77a50418f63b858de80d4ba11";
const STUB = "/* bm-key-data: התשובון מוצפן ב-assets/exam-keys/ ונפתח רק במחוון עם קוד המחוונים (tools/key-data.js) */\n";

function deriveKey(code, salt){ return crypto.pbkdf2Sync(Buffer.from(code, "utf8"), salt, ITER, 32, "sha256"); }
function encrypt(code, obj){
  const salt = crypto.randomBytes(16), iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv("aes-256-gcm", deriveKey(code, salt), iv);
  const ct = Buffer.concat([c.update(Buffer.from(JSON.stringify(obj), "utf8")), c.final(), c.getAuthTag()]);
  return { v: 1, iter: ITER, salt: salt.toString("base64"), iv: iv.toString("base64"), ct: ct.toString("base64") };
}
function decrypt(code, j){
  const raw = Buffer.from(j.ct, "base64"), tag = raw.subarray(raw.length - 16), body = raw.subarray(0, raw.length - 16);
  const d = crypto.createDecipheriv("aes-256-gcm", deriveKey(code, Buffer.from(j.salt, "base64")), Buffer.from(j.iv, "base64"));
  d.setAuthTag(tag);
  return JSON.parse(Buffer.concat([d.update(body), d.final()]).toString("utf8"));
}

const [mode, name, jsRel, pageRel] = process.argv.slice(2);
const code = String(process.env.EXAM_KEY_CODE || "").trim();
if(!code){ console.error("חסר EXAM_KEY_CODE"); process.exit(1); }
if(crypto.pbkdf2Sync(Buffer.from(code, "utf8"), Buffer.from(CHECK_SALT, "utf8"), ITER, 32, "sha256").toString("hex") !== CHECK_HASH){ console.error("קוד המחוונים שגוי - לא בוצע כלום"); process.exit(1); }
if(!/^(lock|open)$/.test(mode || "") || !name || !jsRel || (mode === "lock" && !pageRel)){ console.error("שימוש: ראו בראש הקובץ"); process.exit(1); }

const jsFile = path.resolve(ROOT, jsRel);
const outRel = "assets/exam-keys/" + path.basename(jsRel, ".js") + ".json";
const outFile = path.resolve(ROOT, outRel);

if(mode === "lock"){
  const src = fs.readFileSync(jsFile, "utf8");
  if(src.startsWith("/* bm-key-data")){ console.log(jsRel + ": כבר נעול"); process.exit(0); }
  const ctx = { window: {} }; vm.createContext(ctx); vm.runInContext(src, ctx);
  const data = ctx.window[name];
  if(!data || typeof data !== "object"){ console.error("לא נמצא window." + name + " בקובץ"); process.exit(1); }
  const enc = encrypt(code, { comment: src.slice(0, src.indexOf("window.")), data: data });
  if(JSON.stringify(decrypt(code, enc).data) !== JSON.stringify(data)){ console.error("בדיקת פתיחה נכשלה"); process.exit(1); }
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, JSON.stringify(enc) + "\n");
  fs.writeFileSync(jsFile, STUB);
  const pageFile = path.resolve(ROOT, pageRel);
  let html = fs.readFileSync(pageFile, "utf8");
  const meta = '<meta name="bm-key-data" content="' + name + "|" + outRel + '">';
  if(html.indexOf(meta) === -1){
    html = html.replace(/(<head[^>]*>)/, "$1\n" + meta);
    fs.writeFileSync(pageFile, html);
  }
  console.log(jsRel + ": " + Object.keys(data).length + " תשובות הוצפנו ← " + outRel);
} else {
  const j = decrypt(code, JSON.parse(fs.readFileSync(outFile, "utf8")));
  fs.writeFileSync(jsFile, (j.comment || "") + "window." + name + " = " + JSON.stringify(j.data, null, 0) + ";\n");
  console.log(jsRel + ": נפתח לעריכה - לנעול שוב לפני העלאה!");
}
