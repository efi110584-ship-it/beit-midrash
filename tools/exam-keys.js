#!/usr/bin/env node
/* ============================================================
   הצפנת התשובות לדוגמה (data-model) בדפי מבחן
   ============================================================
   למה: התשובות לדוגמה היו כתובות בתוך קוד דף המבחן, ותלמיד שפותח
   את קוד הדף יכול היה לראות אותן. הכלי הזה מוציא אותן מהדף ושומר
   אותן מוצפנות (AES-GCM, מפתח מ-PBKDF2 של "קוד המחוונים").
   הן נפתחות רק במחוון (?key=1) אחרי הקלדת קוד המחוונים.

   שימוש (הקוד לא נשמר בשום קובץ):
     EXAM_KEY_CODE=<קוד המחוונים> node tools/exam-keys.js leket-mitzvot-exam.html ...

   לכל דף:
   - כל data-model="..." נמחק מהדף, ונשמר לפי data-id.
   - נכתב assets/exam-keys/<שם הדף>.json (salt, iv, ct).
   - נוסף לדף <meta name="bm-exam-key" content="assets/exam-keys/<שם הדף>.json">.
   - אם כבר יש קובץ מוצפן לדף, התשובות הישנות נשמרות והחדשות מתווספות.

   שימו לב: המאגר ציבורי. גרסאות קודמות של דף שכבר פורסמו נשארות בהיסטוריה של GitHub.
   ============================================================ */
"use strict";
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const ROOT = path.resolve(__dirname, "..");
const ITER = 400000;
/* אותה בדיקה כמו assets/code-check.js - כדי לא להצפין בטעות עם קוד שגוי */
const CHECK_SALT = "bm-yeshi-code-v1";
const CHECK_HASH = "b03a702bf1eaab34431ac43149a370cda6d15ef77a50418f63b858de80d4ba11";

function decodeAttr(s){
  return s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
}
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

const code = String(process.env.EXAM_KEY_CODE || "").trim();
if(!code){ console.error("חסר EXAM_KEY_CODE"); process.exit(1); }
const chk = crypto.pbkdf2Sync(Buffer.from(code, "utf8"), Buffer.from(CHECK_SALT, "utf8"), ITER, 32, "sha256").toString("hex");
if(chk !== CHECK_HASH){ console.error("קוד המחוונים שגוי - לא הוצפן כלום"); process.exit(1); }

const pages = process.argv.slice(2);
if(!pages.length){ console.error("שימוש: EXAM_KEY_CODE=... node tools/exam-keys.js page.html ..."); process.exit(1); }

for(const p of pages){
  const file = path.resolve(ROOT, p);
  let html = fs.readFileSync(file, "utf8");
  const base = path.basename(file, ".html");
  const rel = "assets/exam-keys/" + base + ".json";
  const out = path.join(ROOT, rel);
  let models = {};
  if(fs.existsSync(out)) models = decrypt(code, JSON.parse(fs.readFileSync(out, "utf8")));
  let n = 0, bad = 0;
  html = html.replace(/<[^<>]*\sdata-model="[^"]*"[^<>]*>/g, function(tag){
    const id = /\sdata-id="([^"]*)"/.exec(tag);
    if(!id){ bad++; return tag; }
    const m = /\sdata-model="([^"]*)"/.exec(tag);
    models[decodeAttr(id[1])] = decodeAttr(m[1]);
    n++;
    return tag.replace(/\sdata-model="[^"]*"/, "");
  });
  if(bad){ console.error(p + ": " + bad + " שדות עם data-model בלי data-id - לא שונה כלום"); process.exit(1); }
  if(!n && !Object.keys(models).length){ console.log(p + ": אין תשובות לדוגמה"); continue; }
  if(!/<meta name="bm-exam-key"/.test(html)){
    html = html.replace(/(<meta name="bm-exam-only"[^>]*>)/, '$1\n<meta name="bm-exam-key" content="' + rel + '">');
    if(!/<meta name="bm-exam-key"/.test(html)) html = html.replace(/(<head[^>]*>)/, '$1\n<meta name="bm-exam-key" content="' + rel + '">');
  }
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, JSON.stringify(encrypt(code, models)) + "\n");
  fs.writeFileSync(file, html);
  /* בדיקה: נפתח שוב ומשווים */
  const back = decrypt(code, JSON.parse(fs.readFileSync(out, "utf8")));
  if(JSON.stringify(back) !== JSON.stringify(models)){ console.error(p + ": בדיקת פתיחה נכשלה"); process.exit(1); }
  console.log(p + ": הוצאו " + n + " תשובות לדוגמה (" + Object.keys(models).length + " בקובץ) ← " + rel);
}
