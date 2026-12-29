/* ============================================================
   מנתח מילים לבגרות (ivrit-mila.html)
   הנתונים: assets/ivrit-mila-data.js (נוצר אוטומטית ממאגר השורשים והשמות).
   המנוע לא מנחש: מחפש את המילה במאגר שבו כל השורשים הוטו מראש בכל הזמנים והגופים,
   ומציג את כל הניתוחים האפשריים. מילה שאינה במאגר - מקבלת שלבים לניתוח עצמי.
   ============================================================ */
(function(){
  "use strict";
  var D = window.BM_MILA; if(!D) return;
  var FIN = { "ך":"כ","ם":"מ","ן":"נ","ף":"פ","ץ":"צ" };
  function norm(s){ return String(s || "").replace(/[\u0591-\u05C7]/g, "").replace(/[^א-ת]/g, "").replace(/[ךםןףץ]/g, function(c){ return FIN[c]; }); }
  function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return { "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]; }); }
  function dots(r){ return r.split("").join("."); }
  var TOFIN = { "כ":"ך","מ":"ם","נ":"ן","פ":"ף","צ":"ץ" };
  function fin(s){ return s ? s.slice(0, -1) + (TOFIN[s.slice(-1)] || s.slice(-1)) : s; }

  var BIN = { kal:"פָּעַל (קל)", nifal:"נִפְעַל", piel:"פִּעֵל", pual:"פֻּעַל", hifil:"הִפְעִיל", hufal:"הֻפְעַל", hitpael:"הִתְפַּעֵל" };
  var GZ = { sh:"שלמים", la:'נחי ל"א', lh:'נחי ל"י/ה', aw:'נחי ע"ו/י', py:'נחי פ"י/ו', pn:'חסרי פ"נ (חפ"ן)', m:"מרובעים (4 אותיות שורש)", pyy:'נחי פ"י/ו', pylh:'נחי פ"י/ו + נחי ל"י/ה (שתי גזרות)', pnlh:'חסרי פ"נ + נחי ל"י/ה (שתי גזרות)' };
  var TENSE = { past:"עבר", pres:"הווה (בינוני)", fut:"עתיד", imp:"ציווי", inf:"שם הפועל", pail:"בינוני סביל (משקל קָטוּל)" };
  var PERS = {
    "1s":"אני (גוף ראשון, יחיד)", "2ms":"אתה (גוף שני, יחיד)", "2fs":"את (גוף שני, יחידה)", "3ms":"הוא (גוף שלישי, יחיד)", "3fs":"היא (גוף שלישי, יחידה)",
    "1p":"אנחנו (גוף ראשון, רבים)", "2mp":"אתם (גוף שני, רבים)", "2fp":"אתן (גוף שני, רבות)", "3p":"הם / הן (גוף שלישי, רבים)", "3mp":"הם (גוף שלישי, רבים)",
    "ms":"יחיד (אני / אתה / הוא)", "fs":"יחידה (אני / את / היא)", "mp":"רבים", "fp":"רבות"
  };
  var IMPP = { ms:"אתה", fs:"את", mp:"אתם", fp:"אתן" };
  /* דוגמה לכל צורה - בשיטת "הוא אתמול / עכשיו / מחר" */
  var PRON = { "1s":"אני","2ms":"אתה","2fs":"את","3ms":"הוא","3fs":"היא","1p":"אנחנו","2mp":"אתם","2fp":"אתן","3p":"הם","3mp":"הם","ms":"הוא","fs":"היא","mp":"הם","fp":"הן" };
  function example(t, p, v){
    if(t === "past") return "אתמול " + PRON[p] + " " + v + ".";
    if(t === "pres") return "עכשיו " + PRON[p] + " " + v + ".";
    if(t === "fut") return "מחר " + PRON[p] + " " + v + ".";
    if(t === "imp") return v + "! (פונים אל " + IMPP[p] + ")";
    if(t === "inf") return "צריך " + v + ".";
    if(t === "pail") return PRON[p] + " " + v + ".";
    return "";
  }
  var FUT2FP = "אתן / הן (גוף שני או שלישי, רבות)";
  function persLabel(t, p){
    if(t === "imp") return "פונים אל: " + IMPP[p];
    if(t === "fut" && p === "2fp") return FUT2FP;
    return PERS[p] || "";
  }
  var HOW_B = {
    kal:"בעבר אין תוספת בהתחלה – רק אותיות השורש (כָּתַב, שָׁמַר). בהווה: קוֹטֵל (כּוֹתֵב).",
    nifal:"בעבר ובהווה יש <b>נ׳ בהתחלה</b> (נִכְתַּב). בעתיד ובשם הפועל אין נ׳, יש דגש באות הראשונה של השורש (יִכָּתֵב, לְהִכָּתֵב).",
    piel:"בעבר: חיריק באות הראשונה ודגש באמצעית (דִּבֵּר – דיבר). בהווה: <b>מְ־</b> (מְדַבֵּר). שם הפעולה: קִטּוּל.",
    pual:"<b>ו׳ (קובוץ) אחרי האות הראשונה</b> (סֻדַּר – סודר). בהווה: מְ־ (מְסֻדָּר). פועל סביל: אין לו ציווי ושם פועל.",
    hifil:"בעבר: <b>ה׳ בהתחלה וי׳ לפני האות האחרונה</b> (הִכְתִּיב). בהווה: מַ־ (מַכְתִּיב). שם הפעולה: הַקְטָלָה.",
    hufal:"בעבר: <b>הוּ־ בהתחלה</b> (הֻכְנַס – הוכנס). בהווה: מוּ־ (מוּכְנָס). פועל סביל: אין לו ציווי ושם פועל.",
    hitpael:"<b>הִתְ־ בהתחלה</b> (הִתְלַבֵּשׁ). לפני ס׳/ש׳ הת׳ עוברת אחרי האות (הִסְתַּפֵּר, הִשְׁתַּמֵּשׁ), לפני צ׳ היא נהיית ט׳ (הִצְטַלֵּם), לפני ז׳ – ד׳ (הִזְדַּמֵּן)."
  };
  var HOW_G = {
    sh:"כל אותיות השורש מופיעות בכל הצורות.",
    la:"האל״ף בסוף השורש נשארת בכתב בכל הצורות (קָרָא, יִקְרָא, לִקְרֹא), אבל אינה נשמעת.",
    lh:"ה׳ בסוף בעבר (בָּנָה), י׳ לפני סיומות (בָּנִיתִי), ושם הפועל מסתיים ב־וֹת (לִבְנוֹת). בשורש כותבים ה׳ או י׳ (בני/ה).",
    aw:"בעבר ובהווה של קל רואים רק שתי אותיות (קָם). האות האמצעית (ו׳ או י׳) חוזרת בעתיד ובשם הפועל (יָקוּם, לָקוּם).",
    py:"הי׳ הראשונה נעלמת בעתיד הקל (יֵשֵׁב), והופכת לו׳ בהפעיל, בהופעל ובנפעל (הוֹשִׁיב, הוּשַׁב, נוֹלַד).",
    pn:"הנ׳ הראשונה נעלמת בעתיד, בהפעיל ובהופעל, ובמקומה יש דגש באות שאחריה (יִפֹּל, הִפִּיל, הֻפַּל).",
    m:"ארבע אותיות שורש. פועל כזה בא בפיעל, בפועל ובהתפעל (תִּרְגֵּם, תֻּרְגַּם, הִתְבַּלְבֵּל).",
    pyy:"הי׳ הראשונה של השורש נשארת בכתב ואינה נשמעת (הֵיטִיב, מֵיטִיב). השורש: י־ט־ב.",
    pylh:"שתי גזרות: הי׳ הראשונה הופכת לו׳ (הוֹדָה, מוֹרֶה), והאות האחרונה היא ה׳/י׳ (לְהוֹדוֹת). השורש: י־ד־י/ה.",
    pnlh:"שתי גזרות: הנ׳ הראשונה נבלעת ובמקומה דגש (הִטָּה, מֻטֶּה), והאות האחרונה היא ה׳/י׳ (לְהַטּוֹת). השורש: נ־ט־י/ה."
  };
  var ACT = { kal:"קְטִילָה", nifal:"הִקָּטְלוּת", piel:"קִטּוּל", hifil:"הַקְטָלָה", hitpael:"הִתְקַטְּלוּת" };
  function actMis(b, voc){
    var v = voc || "";
    if(b === "hitpael" && /וּת$/.test(v)) return ACT.hitpael;
    if(b === "nifal" && /וּת$/.test(v)) return ACT.nifal;
    if(b === "hifil" && /^ה[\u05B2\u05B7\u05B6\u05B9]|^הוֹ/.test(v) && /\u05B8ה$/.test(v)) return ACT.hifil;
    if(b === "piel" && /^.[\u05B4]/.test(v) && /וּ.[\u05B7]?$/.test(v)) return ACT.piel;
    if(b === "kal" && /^.[\u05B0\u05B1\u05B2\u05B3]/.test(v) && /ִי.?.?\u05B8ה$/.test(v)) return ACT.kal;
    return "";
  }

  function lookup(k){ return (D.idx[k] || []).slice(); }
  var PRE = ["ו","ה","ש","ב","כ","ל","מ","וה","וש","וב","ול","ומ","וכ","כש","שה","שב","של","מה","שמ","וכש","ושה"];
  var PREN = { "ו":"ו׳ החיבור","ה":"ה׳ הידיעה","ש":"ש׳ הזיקה","ב":"ב׳ השימוש","כ":"כ׳ השימוש","ל":"ל׳ השימוש","מ":"מ׳ השימוש" };
  var skel = null;
  function suggestions(k){
    if(!skel){ skel = {}; Object.keys(D.idx).forEach(function(x){ var s = x.replace(/[וי]/g, ""); (skel[s] = skel[s] || []).push(x); }); }
    return (skel[k.replace(/[וי]/g, "")] || []).filter(function(x){ return x !== k; }).slice(0, 8);
  }

  function verbCard(li, forms, n, of, shown, pre){
    var L = D.lex[li], root = L[0], g = L[1], b = L[2];
    var fl = forms.filter(function(f){ return f[0] !== "noun"; });
    if(!fl.length) return nounActCard(li, n, of, shown, pre);
    var dd = {}; fl = fl.filter(function(f){ var k = f[0] + f[1]; if(dd[k]) return false; dd[k] = 1; return true; });
    var tp = fl.map(function(f){
      var lab = TENSE[f[0]] + (f[0] === "inf" ? "" : " · " + (f[0] === "pail" ? PERS[f[1]] : persLabel(f[0], f[1])));
      return '<li class="ml-f"><span class="ml-fl">' + lab + '</span>' + (f[2] ? '<span class="ml-fv">' + esc(f[2]) + '</span><span class="ml-fx">' + esc(example(f[0], f[1], f[2])) + '</span>' : '') + '</li>';
    }).join("");
    return '<article class="ml-card"><div class="ml-card-h"><h2>' + esc(shown) + '</h2><span class="ml-pos">פועל</span>' + (of > 1 ? '<span class="ml-n">ניתוח ' + n + ' מתוך ' + of + '</span>' : '') + '</div>' +
      (pre ? '<p class="ml-msg" style="margin:12px 18px 0">בלי ' + esc(pre) + ' בהתחלה. אחרי שמורידים אותה, נשאר: <b>' + esc(fin(shown.slice(pre.length))) + '</b>.</p>' : '') +
      '<dl class="ml-grid">' +
        '<dt>שורש</dt><dd><b>' + dots(root) + '</b></dd>' +
        '<dt>בניין</dt><dd><b>' + BIN[b] + '</b></dd>' +
        '<dt>זמן וגוף</dt><dd><ul class="ml-forms ml-forms--v">' + tp + '</ul></dd>' +
        '<dt>צורת היסוד</dt><dd>' + esc(L[3]) + ' <span class="ml-gz">(עבר, הוא)</span></dd>' +
        (L[4] ? '<dt>שם הפועל</dt><dd>' + esc(L[4]) + '</dd>' : '<dt>שם הפועל</dt><dd>— <span class="ml-gz">(לבניין סביל אין שם פועל)</span></dd>') +
        (L[5] ? '<dt>שם הפעולה</dt><dd>' + esc(L[5]) + '</dd>' : '') +
        '<dt>פירוש</dt><dd>' + esc(L[6]) + '</dd>' +
        '<dt>גזרה</dt><dd>' + GZ[g] + ' <span class="ml-gz">(לעזרה בזיהוי השורש; לא צריך לכתוב בבחינה)</span></dd>' +
      '</dl>' +
      '<div class="ml-how"><b>איך מזהים את הבניין:</b> ' + HOW_B[b] + '<br><b>איך מוצאים את השורש:</b> ' + HOW_G[g] + '</div></article>';
  }
  function nounActCard(li, n, of, shown, pre){
    var L = D.lex[li], m = actMis(L[2], L[5]);
    return '<article class="ml-card"><div class="ml-card-h"><h2>' + esc(L[5]) + '</h2><span class="ml-pos">שם פעולה (שם עצם)</span>' + (of > 1 ? '<span class="ml-n">ניתוח ' + n + ' מתוך ' + of + '</span>' : '') + '</div>' +
      (pre ? '<p class="ml-msg" style="margin:12px 18px 0">בלי ' + esc(pre) + ' בהתחלה.</p>' : '') +
      '<dl class="ml-grid">' +
        '<dt>דרך התצורה</dt><dd><b>שורש ומשקל</b></dd>' +
        '<dt>שורש</dt><dd><b>' + dots(L[0]) + '</b></dd>' +
        '<dt>בניין</dt><dd>שם הפעולה של בניין <b>' + BIN[L[2]] + '</b> (' + esc(L[3]) + ', ' + esc(L[4]) + ')</dd>' +
        (m ? '<dt>משקל</dt><dd><b>' + m + '</b></dd>' : '') +
        '<dt>פירוש</dt><dd>הפעולה של ' + esc(L[4] || L[3]) + ': ' + esc(L[6]) + '</dd>' +
      '</dl>' +
      '<div class="ml-how"><b>איך מזהים:</b> לכל בניין פעיל יש משקל קבוע של שם פעולה: קל – קְטִילָה, נפעל – הִקָּטְלוּת, פיעל – קִטּוּל, הפעיל – הַקְטָלָה, התפעל – הִתְקַטְּלוּת. לפועל ולהופעל אין שם פעולה.</div></article>';
  }
  function nounCard(ni, n, of, pre){
    var N = D.nouns[ni], rows = "", how = "";
    if(N.way === "sm"){
      rows = '<dt>דרך התצורה</dt><dd><b>שורש ומשקל</b></dd><dt>שורש</dt><dd><b>' + esc(N.root) + '</b></dd><dt>משקל</dt><dd><b>' + esc(N.mis) + '</b></dd>' +
        (N.mm && N.mm !== "—" ? '<dt>משמעות המשקל</dt><dd>' + esc(N.mm) + '</dd>' : '');
      how = "מוצאים את שלוש אותיות השורש. מה שנשאר – האותיות הנוספות והתנועות – הוא המשקל.";
    }else if(N.way === "bz"){
      rows = '<dt>דרך התצורה</dt><dd><b>בסיס וצורן סופי</b></dd><dt>הבסיס</dt><dd><b>' + esc(N.base) + '</b></dd><dt>הצורן</dt><dd><b>' + esc(N.suf) + '</b></dd><dt>משמעות הצורן</dt><dd>' + esc(N.smean) + '</dd>';
      how = "מכסים את הסוף של המילה. אם נשארת מילה שלמה (" + esc(N.base) + ") – זו מילה שנוצרה מבסיס וצורן סופי.";
    }else if(N.way === "hl"){
      rows = '<dt>דרך התצורה</dt><dd><b>הלחם בסיסים</b></dd><dt>הבסיסים</dt><dd><b>' + esc(N.parts) + '</b></dd>';
      how = "שתי מילים שלמות שהתחברו למילה אחת. לפעמים אות או יותר נשמטות בחיבור.";
    }else if(N.way === "rt"){
      rows = '<dt>דרך התצורה</dt><dd><b>ראשי תיבות</b></dd><dt>הפירוק</dt><dd><b>' + esc(N.full) + '</b></dd>';
      how = "כל אות היא תחילתה של מילה. הסימן ״ לפני האות האחרונה מסמן ראשי תיבות.";
    }else{
      rows = '<dt>דרך התצורה</dt><dd><b>שאילה מלעז</b> (מילה משפה אחרת)</dd>';
      how = "למילה שאולה אין שורש עברי ואין משקל. אם שואלים על שורש – כותבים שזו מילה שאולה.";
    }
    return '<article class="ml-card"><div class="ml-card-h"><h2>' + esc(N.w) + '</h2><span class="ml-pos">' + esc(N.pos) + '</span>' + (of > 1 ? '<span class="ml-n">ניתוח ' + n + ' מתוך ' + of + '</span>' : '') + '</div>' +
      (pre ? '<p class="ml-msg" style="margin:12px 18px 0">בלי ' + esc(pre) + ' בהתחלה.</p>' : '') +
      '<dl class="ml-grid">' + rows + '<dt>פירוש</dt><dd>' + esc(N.gloss) + '</dd></dl><div class="ml-how"><b>איך מזהים:</b> ' + how + '</div></article>';
  }

  function has(o, k){ return Object.prototype.hasOwnProperty.call(o, k); }
  /* מילים שלא מנתחים להן שורש ומשקל: מילות יחס וקישור, כינויים, מספרים ומילות יסוד */
  function fnCard(f, pre, more){
    var base = f[1] === "מילת יסוד";
    var how = base ? "זו מילה קצרה ופשוטה. לא מפרקים אותה לחלקים. " + (f[2] ? "היא הבסיס של מילים אחרות." : "")
                   : (f[1] === "מושג בדקדוק" ? "זו מילה מהשיעור. כדאי לזכור מה היא אומרת." : "במילה כזאת לא מחפשים שורש, בניין או משקל.");
    return '<article class="ml-card"><div class="ml-card-h"><h2>' + esc(f[0]) + '</h2><span class="ml-pos">' + esc(f[1]) + '</span></div>' +
      (pre ? '<p class="ml-msg" style="margin:12px 18px 0">בלי ' + esc(PREN[pre] || "האותיות " + pre) + ' בהתחלה.</p>' : '') +
      (f[2] ? '<dl class="ml-grid"><dt>' + (base ? "מילים שנוצרו ממנה" : "הסבר") + '</dt><dd>' + esc(f[2]) + '</dd></dl>' : '') +
      '<div class="ml-how"><b>שימו לב:</b> ' + how + '</div></article>' +
      (more ? '<p class="ml-msg is-many">אותן אותיות יכולות להיות גם מילה אחרת. קוראים את המשפט ובודקים מה מתאים:</p>' : '');
  }

  function analyse(raw){
    var out = document.getElementById("mlOut"), k = norm(raw);
    if(!k){ out.innerHTML = ""; return; }
    var hits = [], pre = "";
    var res = lookup(k), FN = D.fn || {}, fw = has(FN, k) ? FN[k] : null;
    if(!res.length && !fw){
      for(var i = 0; i < PRE.length; i++){
        var p = PRE[i];
        if(k.indexOf(p) === 0 && k.length - p.length >= 2){ var rest = k.slice(p.length), r = lookup(rest); if(has(FN, rest)) fw = FN[rest]; if(r.length || fw){ res = r; pre = p; break; } }
      }
    }
    var shown = raw.replace(/[\u0591-\u05C7]/g, "").trim();
    if(!res.length && fw){ out.innerHTML = fnCard(fw, pre, false); return; }
    if(!res.length){
      logMiss(k);
      var sg = suggestions(k);
      out.innerHTML = '<div class="ml-msg"><b>המילה „' + esc(shown) + '" עוד לא במאגר.</b> המאגר עדיין קטן (גרסת ניסיון), ולכן לא כל מילה תימצא.' +
        (sg.length ? '<div class="ml-ex">אולי התכוונתם ל: ' + sg.map(function(x){ return '<button type="button" data-w="' + esc(fin(x)) + '">' + esc(fin(x)) + '</button>'; }).join("") + '</div>' : '') +
        '<p style="margin:10px 0 4px"><b>איך מנתחים לבד:</b></p><ol class="ml-steps">' +
        '<li>פועל או שם? אם אפשר לשים לפני המילה „אני / הוא / היא" ולהטות אותה בזמנים – זה פועל.</li>' +
        '<li>פועל: מורידים אותיות שימוש (ו, ש, ה), מעבירים לעבר, גוף „הוא", ומשם מזהים את הבניין ואת השורש.</li>' +
        '<li>שם: מכסים את הסוף. נשארת מילה שלמה? בסיס וצורן. לא? מחפשים 3 אותיות שורש, והשאר הוא המשקל.</li>' +
        '</ol><p style="margin:6px 0 0">לעזרה: <a href="ivrit-gzarot-simanim.html">סימני זיהוי לכל גזרה</a> · <a href="ivrit-tzurat-hashem.html">תצורת השם</a></p></div>';
      return;
    }
    // קיבוץ: פועל לפי שורש+בניין, שם לפי מספר
    var groups = [], seen = {};
    res.forEach(function(x){
      var t = x[0] === "n" ? "n" : (x[1] === "noun" ? "a" : "v");   // a = שם פעולה: כרטיס נפרד מהפועל (הֲגַנָּה / הֵגֵנָּה)
      var gk = t === "n" ? "n" + x[1] : t + x[0];
      if(!seen[gk]){ seen[gk] = { t: t, id: x[0] === "n" ? x[1] : x[0], forms: [] }; groups.push(seen[gk]); }
      if(x[0] !== "n") seen[gk].forms.push([x[1], x[2], x[3] || ""]);
    });
    var of = groups.length, html = fw ? fnCard(fw, pre, true) : "";
    if(of > 1) html += '<p class="ml-msg is-many">למילה „' + esc(shown) + '" יש <b>' + of + ' ניתוחים אפשריים</b>. בלי ניקוד אי אפשר לדעת איזה מהם נכון – קוראים את המשפט ובודקים איזה ניתוח מתאים לו.</p>';
    groups.forEach(function(g, i){
      if(g.t === "a"){ html += nounActCard(g.id, i + 1, of, fin(k), pre ? (PREN[pre] || "האותיות " + pre) : ""); return; }
      html += g.t === "n" ? nounCard(g.id, i + 1, of, pre ? PREN[pre[pre.length - 1]] || ("האות " + pre) : "") : verbCard(g.id, g.forms, i + 1, of, fin(k), pre ? (PREN[pre] || "האותיות " + pre) : "");
    });
    html += '<p class="ml-note">המאגר עדיין חלקי (גרסת ניסיון), ולכן ייתכן שלמילה יש עוד ניתוח שלא מופיע כאן.</p>';
    out.innerHTML = html;
  }

  var nv = D.lex.length, roots = {};
  D.lex.forEach(function(l){ roots[l[0]] = 1; });
  var cnt = document.getElementById("mlCount");
  if(cnt) cnt.textContent = Object.keys(roots).length + " שורשים בכל הבניינים, הזמנים והגופים, ו־" + (D.nouns.length + Object.keys(D.fn || {}).length) + " מילים נוספות";
  var form = document.getElementById("mlForm"), inp = document.getElementById("mlIn");
  form.addEventListener("submit", function(e){ e.preventDefault(); analyse(inp.value); try{ history.replaceState(null, "", "#" + encodeURIComponent(inp.value.trim())); }catch(x){} });
  document.addEventListener("click", function(e){
    var b = e.target.closest && e.target.closest("[data-w]"); if(!b) return;
    inp.value = b.getAttribute("data-w"); analyse(inp.value); inp.focus();
  });
  var h = decodeURIComponent(location.hash.slice(1) || "");
  if(h){ inp.value = h; analyse(h); }
  window.addEventListener("hashchange", function(){   /* החלונית בדף העבודה שולחת מילה שסומנה */
    var w = ""; try{ w = decodeURIComponent(location.hash.slice(1) || ""); }catch(e){}
    if(w && w !== inp.value){ inp.value = w; analyse(w); }
  });

  /* מילים שלא נמצאו: נשלחת לשרת רק המילה עצמה (בלי שם ובלי פרטים), פעם אחת לכל מילה בלשונית,
     כדי שהמורה יידע אילו מילים להוסיף למאגר. חיפושים של המורה לא נשלחים. */
  function teacherToken(){ try{ return sessionStorage.getItem("bm-teacher-token") || ""; }catch(e){ return ""; } }
  function teacherDevice(){ try{ var o = JSON.parse(localStorage.getItem("bm-teacher-pass") || "null"); return !!(o && o.until > Date.now()); }catch(e){ return false; } }
  function logMiss(k){
    if(teacherToken() || teacherDevice() || k.length < 2 || k.length > 15) return;
    if(!window.BM_API_URL){ window.addEventListener("load", function(){ if(window.BM_API_URL) logMiss(k); }); return; }
    try{
      var sent = JSON.parse(sessionStorage.getItem("bm-mila-miss") || "[]");
      if(sent.indexOf(k) !== -1) return;
      sent.push(k); sessionStorage.setItem("bm-mila-miss", JSON.stringify(sent.slice(-50)));
    }catch(e){}
    try{
      fetch(window.BM_API_URL, { method:"POST", keepalive:true, headers:{ "Content-Type":"text/plain;charset=utf-8" },
        body:JSON.stringify({ action:"milaMiss", w:fin(k) }) }).catch(function(){});
    }catch(e){}
  }

  /* למורה בלבד: רשימת המילים שתלמידים חיפשו ולא נמצאו */
  (function(){
    var tok = teacherToken();
    if(window.BM_MILA_MINI || (!tok && !teacherDevice())) return;
    var wrap = document.querySelector(".ml-wrap"); if(!wrap) return;
    var box = document.createElement("section");
    box.className = "ml-miss"; box.setAttribute("aria-labelledby", "mlMissH");
    box.innerHTML = '<h2 id="mlMissH">🔒 מילים שתלמידים חיפשו ולא נמצאו</h2>' +
      '<p class="ml-note" style="margin-top:0">רק אתה רואה את זה. נשמרת רק המילה ומספר החיפושים – בלי שמות.</p>' +
      '<div id="mlMissBody"></div>';
    wrap.appendChild(box);
    var body = box.querySelector("#mlMissBody");
    /* כניסה מתוך הדף: אותה סיסמה של האזור האישי. נבדקת בשרת ונשמרת רק בלשונית הזו, כמו בדף הבית */
    function askPass(msg){
      body.innerHTML = '<form class="ml-miss-login"><label for="mlMissPw">הסיסמה שלך (של האזור האישי):</label>' +
        '<input id="mlMissPw" type="password" autocomplete="current-password"><button type="submit">הצגת הרשימה</button>' +
        '<p class="ml-note" role="status">' + esc(msg || "") + '</p></form>';
      var f = body.querySelector("form"), i = f.querySelector("input"), m = f.querySelector("p");
      f.addEventListener("submit", function(e){
        e.preventDefault();
        var pw = i.value.trim(); if(!pw){ m.textContent = "הקלידו סיסמה."; i.focus(); return; }
        tok = pw; m.textContent = "בודקים…";
        post({ action:"login" }).then(function(res){
          if(res && res.ok){ try{ sessionStorage.setItem("bm-teacher-token", pw); sessionStorage.setItem("teacherAreaUnlocked", "1"); }catch(x){} load(); }
          else{ tok = ""; m.textContent = (res && res.error) || "הסיסמה שגויה. נסו שוב."; i.select(); }
        }, function(){ tok = ""; m.textContent = "אין חיבור לשרת כרגע. נסו שוב."; });
      });
    }
    function post(o){
      o.password = tok;
      return fetch(window.BM_API_URL, { method:"POST", headers:{ "Content-Type":"text/plain;charset=utf-8" }, body:JSON.stringify(o) }).then(function(r){ return r.json(); });
    }
    function load(){
      body.innerHTML = '<p class="ml-note">טוען…</p>';
      post({ action:"milaMissList" }).then(function(res){
        if(res && res.auth === false){ askPass(res.error); return; }
        if(!res || !res.ok){ body.innerHTML = '<p class="ml-note">לא הצלחתי לטעון את הרשימה' + (res && res.error ? ': ' + esc(res.error) : '') + '.</p>'; return; }
        var l = res.list || [];
        if(!l.length){ body.innerHTML = '<p class="ml-note">עוד אין מילים ברשימה.</p>'; return; }
        body.innerHTML = '<ul class="ml-miss-list">' + l.map(function(x){
          return '<li><button type="button" data-w="' + esc(x.w) + '">' + esc(x.w) + '</button><span>' + x.n + (x.n === 1 ? ' חיפוש' : ' חיפושים') + '</span></li>';
        }).join("") + '</ul><button type="button" class="ml-miss-clear" id="mlMissClear">ניקוי הרשימה</button>';
        body.querySelector("#mlMissClear").addEventListener("click", function(){
          if(!confirm("למחוק את כל המילים מהרשימה?")) return;
          post({ action:"milaMissClear" }).then(load, load);
        });
      }, function(){ body.innerHTML = '<p class="ml-note">לא הצלחתי להתחבר לשרת.</p>'; });
    }
    if(!tok) askPass(); else if(window.BM_API_URL) load(); else window.addEventListener("load", load);
  })();
})();
