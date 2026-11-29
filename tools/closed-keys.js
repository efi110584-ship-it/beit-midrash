#!/usr/bin/env node
/* ============================================================
   הוצאת התשובות הסגורות ממבחנים - הבדיקה עוברת לשרת
   ============================================================
   מבחנים עם תשובות סגורות (בחירה מרשימה, שורש/בניין/גזרה, מבחן אמריקאי)
   נבדקו בדפדפן של התלמיד - ולכן התשובות היו כתובות בקוד הדף.
   הכלי:
   1. טוען את הדף (Playwright) ואוסף את כל התשובות:
      data-answer (assets/gzara-bagrut.js), CORRECT_ANSWERS (checkAnswer בדף),
      data-correct במבחן אמריקאי (assets/autoscore.js).
   2. בודק שהבדיקה בשרת (apps-script/Code.gs: examKeyScore_) נותנת בדיוק אותה
      תוצאה כמו הבדיקה בדפדפן (BM_AUTOSCORE) - על עשרות סטים של תשובות.
      אם יש הבדל אחד - עוצר ולא משנה כלום.
   3. מוחק את התשובות מהדף, ושומר אותן מוצפנות ב-assets/exam-keys/<דף>-closed.json
      (נפתח במחוון ?key=1, ומשם המורה מעלה לשרת: teacher-exam-keys.html).

   שימוש: EXAM_KEY_CODE=<קוד המחוונים> node tools/closed-keys.js ivrit-verbs-exam.html ...
   (צריך שרת מקומי: python3 -m http.server 8765 בתיקיית האתר)
   ============================================================ */
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const crypto = require("crypto");
const { chromium } = require("playwright");

const ROOT = path.resolve(__dirname, "..");
const BASE = process.env.BASE_URL || "http://127.0.0.1:8765/";
const ITER = 400000;
const CHECK_SALT = "bm-yeshi-code-v1";
const CHECK_HASH = "b03a702bf1eaab34431ac43149a370cda6d15ef77a50418f63b858de80d4ba11";

function deriveKey(code, salt){ return crypto.pbkdf2Sync(Buffer.from(code, "utf8"), salt, ITER, 32, "sha256"); }
function encrypt(code, obj){
  const salt = crypto.randomBytes(16), iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv("aes-256-gcm", deriveKey(code, salt), iv);
  const ct = Buffer.concat([c.update(Buffer.from(JSON.stringify(obj), "utf8")), c.final(), c.getAuthTag()]);
  return { v: 1, iter: ITER, salt: salt.toString("base64"), iv: iv.toString("base64"), ct: ct.toString("base64") };
}

/* הבדיקה של השרת - נטענת מ-Code.gs עצמו, כדי לבדוק בדיוק את הקוד שירוץ שם */
function serverScorer(){
  const src = fs.readFileSync(path.join(ROOT, "apps-script/Code.gs"), "utf8");
  const start = src.indexOf("// ---- הבדיקה עצמה");
  const end = src.indexOf("function serverScore_(");
  if(start < 0 || end < 0) throw new Error("לא נמצאה הבדיקה ב-Code.gs");
  const ctx = {}; vm.createContext(ctx);
  vm.runInContext(src.slice(start, end), ctx);
  return ctx.examKeyScore_;
}

async function extract(p){
  return p.evaluate(() => {
    function inScope(el){ const sc = document.querySelectorAll("[data-submit-scope]"); return !sc.length || Array.prototype.some.call(sc, s => s.contains(el)); }
    const f = {}, x = {};
    document.querySelectorAll("[data-answer]").forEach(el => {
      const id = el.getAttribute("data-id"), a = el.getAttribute("data-answer");
      if(!id) return;
      if(el.closest(".gzb-card") && inScope(el)) f[id] = { a: a.split("|"), s: el.tagName === "SELECT" ? 1 : 0, r: /\./.test(a) ? 1 : 0, w: el.getAttribute("data-kind") === "word" ? 1 : 0 };
      else x[id] = a;   /* לא נבדק אוטומטית - רק כדי להחזיר במחוון */
    });
    const ca = {}, caAll = {};
    let al = {};
    try{
      /* eslint-disable no-undef */
      if(typeof CORRECT_ANSWERS !== "undefined"){
        Object.assign(caAll, CORRECT_ANSWERS);
        if(typeof checkAnswer === "function"){
          document.querySelectorAll("input[data-id], textarea[data-id], select[data-id]").forEach(el => {
            const id = el.getAttribute("data-id");
            if(inScope(el) && Object.prototype.hasOwnProperty.call(CORRECT_ANSWERS, id)) ca[id] = CORRECT_ANSWERS[id];
          });
        }
      }
      if(typeof GZARA_ALIASES !== "undefined") al = GZARA_ALIASES;
    }catch(e){}
    const mc = {}, mco = {};
    document.querySelectorAll(".mc-group").forEach((g, gi) => {
      const opts = Array.prototype.slice.call(g.querySelectorAll(".mc-option"));
      const good = opts.map((o, i) => o.getAttribute("data-correct") === "true" ? i : -1).filter(i => i >= 0);
      if(good.length) mco[gi] = good;
      if(!inScope(g) || !g.querySelector('.mc-option[data-correct="true"]')) return;
      const radios = Array.prototype.slice.call(g.querySelectorAll('input[type="radio"]'));
      mc[gi] = radios.map((r, i) => { const o = r.closest(".mc-option"); return o && o.getAttribute("data-correct") === "true" ? i : -1; }).filter(i => i >= 0);
    });
    /* מה אפשר לבחור בכל רשימה (לסטים של בדיקה) */
    const selects = {};
    document.querySelectorAll("select[data-id]").forEach(s => { selects[s.getAttribute("data-id")] = Array.prototype.map.call(s.options, o => o.value).filter(Boolean); });
    const radiosN = {};
    document.querySelectorAll(".mc-group").forEach((g, gi) => { radiosN[gi] = g.querySelectorAll('input[type="radio"]').length; });
    return { f, x, ca, caAll, al, mc, mco, selects, radiosN };
  });
}

/* סטים של תשובות לבדיקה: נכון, ריק, שגוי, ווריאציות (ניקוד, אות שימוש, לוכסן, רווחים) */
function answerSets(K, n){
  const NIQ = "ָ";
  const rnd = (k) => Math.floor(Math.random() * k);
  const sets = [];
  for(let t = 0; t < n; t++){
    const v = {};
    Object.keys(K.f).forEach(id => {
      const k = K.f[id], r = t === 0 ? 0 : rnd(6);
      if(k.s){
        const opts = K.selects[id] || k.a;
        if(r === 1) return; if(r === 2){ v[id] = opts[rnd(opts.length)]; return; }
        v[id] = k.a[rnd(k.a.length)]; return;
      }
      const a = k.a[rnd(k.a.length)];
      if(r === 1) return;
      if(r === 2) v[id] = "שגוי";
      else if(r === 3) v[id] = a.split("").join(NIQ);
      else if(r === 4) v[id] = (k.w ? "ו" : "") + a;
      else if(r === 5) v[id] = a.replace(/\./g, " ");
      else v[id] = a;
    });
    Object.keys(K.ca).forEach(id => {
      const raw = K.ca[id], r = t === 0 ? 0 : rnd(5);
      const al = (K.al && K.al[raw]) || [raw];
      if(r === 1) return;
      if(r === 2) v[id] = "שגוי";
      else if(r === 3) v[id] = " " + al[rnd(al.length)] + " ";
      else if(r === 4) v[id] = raw.replace(/-/g, "");
      else v[id] = raw;
    });
    Object.keys(K.radiosN).forEach(gi => {
      const r = t === 0 ? 0 : rnd(4);
      if(r === 1) return;
      if(r === 0 && K.mc[gi]) v["mc:" + gi] = String(K.mc[gi][0]);
      else v["mc:" + gi] = String(rnd(K.radiosN[gi]));
    });
    sets.push(v);
  }
  return sets;
}

async function clientScore(p, values){
  return p.evaluate((values) => {
    document.querySelectorAll(".answer[data-id], [data-answer][data-id], input[data-id], textarea[data-id], select[data-id]").forEach(f => {
      if(f.matches('input[type=radio], input[type=checkbox]')) return;
      const id = f.getAttribute("data-id");
      f.value = Object.prototype.hasOwnProperty.call(values, id) ? values[id] : "";
    });
    document.querySelectorAll(".mc-group").forEach((g, gi) => {
      const rs = g.querySelectorAll('input[type="radio"]');
      rs.forEach(r => { r.checked = false; });
      const v = values["mc:" + gi];
      if(v != null && rs[Number(v)]) rs[Number(v)].checked = true;
    });
    const s = window.BM_AUTOSCORE ? window.BM_AUTOSCORE() : null;
    return s ? { correct: s.correct, total: s.total } : null;
  }, values);
}

function stripPage(html, rel){
  let n = 0;
  html = html.replace(/\sdata-answer="[^"]*"/g, () => { n++; return ""; });
  html = html.replace(/\sdata-correct="(true|false)"/g, () => { n++; return ""; });
  html = html.replace(/const CORRECT_ANSWERS = \{[^\n]*\};/, () => { n++; return "var CORRECT_ANSWERS = {}; /* התשובות לא בדף: הבדיקה בשרת, ובמחוון המוצפן (tools/closed-keys.js) */"; });
  const meta = '<meta name="bm-closed-key" content="' + rel + '">';
  if(html.indexOf(meta) === -1){
    if(/<meta name="bm-exam-only"[^>]*>/.test(html)) html = html.replace(/(<meta name="bm-exam-only"[^>]*>)/, "$1\n" + meta);
    else html = html.replace(/(<head[^>]*>)/, "$1\n" + meta);
  }
  return { html, n };
}

(async function(){
  const code = String(process.env.EXAM_KEY_CODE || "").trim();
  if(!code){ console.error("חסר EXAM_KEY_CODE"); process.exit(1); }
  if(crypto.pbkdf2Sync(Buffer.from(code, "utf8"), Buffer.from(CHECK_SALT, "utf8"), ITER, 32, "sha256").toString("hex") !== CHECK_HASH){ console.error("קוד המחוונים שגוי"); process.exit(1); }
  const pages = process.argv.slice(2);
  if(!pages.length){ console.error("שימוש: EXAM_KEY_CODE=... node tools/closed-keys.js page.html ..."); process.exit(1); }
  const score = serverScorer();
  const b = await chromium.launch();
  let failed = false;
  for(const page of pages){
    const file = path.join(ROOT, page);
    let html = fs.readFileSync(file, "utf8");
    if(html.indexOf('<meta name="bm-closed-key"') !== -1){ console.log(page + ": כבר הוסר"); continue; }
    const ctx = await b.newContext();
    await ctx.route(/script\.google/, r => r.fulfill({ status: 200, contentType: "application/json", body: '{"ok":true}' }));
    const p = await ctx.newPage();
    await p.goto(BASE + page); await p.waitForTimeout(1200);
    const K = await extract(p);
    const sets = answerSets(K, 60);
    let bad = 0;
    for(const v of sets){
      const clean = {}; Object.keys(v).forEach(k => { const s = String(v[k]).trim(); if(s) clean[k] = s; });
      const c = await clientScore(p, v), s = score({ f: K.f, ca: K.ca, al: K.al, mc: K.mc }, clean);
      if(JSON.stringify(c) !== JSON.stringify(s)){ bad++; if(bad < 4) console.error(page + ": הבדל", JSON.stringify(c), JSON.stringify(s)); }
    }
    await ctx.close();
    const nF = Object.keys(K.f).length, nCa = Object.keys(K.ca).length, nMc = Object.keys(K.mc).length;
    if(bad){ console.error(page + ": " + bad + " הבדלים מתוך " + sets.length + " - לא שונה כלום"); failed = true; continue; }
    if(!nF && !nCa && !nMc){ console.log(page + ": אין תשובות סגורות"); continue; }
    const rel = "assets/exam-keys/" + page.replace(/\.html$/, "") + "-closed.json";
    const key = { v: 1, page: page, f: K.f, ca: K.ca, al: K.al, mc: K.mc, x: K.x, caAll: K.caAll, mco: K.mco };
    fs.writeFileSync(path.join(ROOT, rel), JSON.stringify(encrypt(code, key)) + "\n");
    const r = stripPage(html, rel);
    fs.writeFileSync(file, r.html);
    console.log(page + ": " + sets.length + " סטים זהים לשרת ✓ | שדות " + nF + ", חופשי " + nCa + ", אמריקאי " + nMc + " | הוסרו " + r.n + " ← " + rel);
  }
  await b.close();
  process.exit(failed ? 1 : 0);
})();
