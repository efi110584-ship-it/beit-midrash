/* קטגוריות לדפים של יחידה ב״ניהול שיעור״ (assets/teacher-dashboard-layout.js) ובשאר הרשימות של המורה (assets/page-picker.js).
   לכל יחידה: [שם הקטגוריה, [דפים לפי הסדר], ביטוי להסרה מתחילת שם הדף].
   דף חדש שלא מופיע כאן נכנס לבד ל״📚 דפים נוספים״ - כדאי להוסיף אותו לקטגוריה המתאימה. */
window.BM_TOPIC_CATS = {
  ivrit: [
    ['🔤 הפועל: בניינים וגזרות', ['ivrit-binyanim.html','ivrit-shlemim-unit.html','ivrit-merubaim-unit.html','ivrit-hafan-unit.html','ivrit-nechei-pv-unit.html','ivrit-nechei-av-unit.html','ivrit-nechei-la-unit.html','ivrit-nechei-lh-unit.html','ivrit-gzarot.html','ivrit-gzarot-simanim.html']],
    ['🏷️ תצורת השם', ['ivrit-tzurat-hashem.html','ivrit-shem-1.html','ivrit-shem-2.html','ivrit-shem-3.html','ivrit-shem-4.html','ivrit-shem-5.html','ivrit-shem-6.html','ivrit-shem-7.html','ivrit-shem-8.html','ivrit-shem-9.html','ivrit-shem-10.html','ivrit-names-study.html'], /^תצורת השם,\s*/],
    ['⚖️ משקלים ושמות פעולה', ['ivrit-mishkalim-hub.html','ivrit-mishkalim-1.html','ivrit-mishkalim-2.html','ivrit-mishkalim-3.html','ivrit-mishkalim-4.html','ivrit-mishkalim-5.html','ivrit-mishkalim-6.html','ivrit-mishkalim-7.html','ivrit-mishkalim-8.html','ivrit-mishkalim-tzuranim.html'], /^משקלים,\s*/],
    ['🔢 שם המספר', ['ivrit-shem-hamispar.html']],
    ['🎯 מיקוד תשפ״ז', ['ivrit-focus-2027-verbs-a.html','ivrit-focus-2027-verbs-b.html','ivrit-focus-2027-names.html'], /^מיקוד תשפ[״"]ז\s*[—–-]\s*/],
    ['📖 הבנת הנקרא וכתיבה ממזגת', ['ivrit-ktiva-memazeget.html','ivrit-focus-2027-reading.html']],
    ['✏️ דפי עבודה (בדיקה עצמית)', ['ivrit-daf-tzurot-1.html','ivrit-daf-tzurot-2.html','ivrit-daf-tzurot-3.html','ivrit-daf-tzurot-4.html','ivrit-tetzura-practice.html','ivrit-shem-sikum-1-5.html']],
    ['🎯 שאלות בגרות לפי נושא', ['ivrit-bagrut-kvutzot.html','ivrit-bagrut-kvutza-1.html','ivrit-bagrut-kvutza-2.html','ivrit-bagrut-kvutza-3.html','ivrit-bagrut-kvutza-4.html','ivrit-bagrut-kvutza-5.html','ivrit-bagrut-kvutza-6.html','ivrit-bagrut-kvutza-7.html','ivrit-bagrut-kvutza-8.html'], /^בגרות לפי נושא\s*/],
    ['🔁 חזרה לבגרות ולמבחנים', ['ivrit-chazara-bagrut-1.html','ivrit-chazara-bagrut-2.html','ivrit-chazara-bagrut-3.html','ivrit-verbs-review.html']],
    ['🎓 מבחני בגרות (שאלון 11281)', ['ivrit-bagrut-11281-kayitz-2026.html','ivrit-bagrut-11281-choref-2026.html','ivrit-bagrut-11281-choref-2023.html','ivrit-bagrut-11281-a.html','ivrit-bagrut-11281-b.html','ivrit-bagrut-exam.html','ivrit-bagrut-prep.html']],
    ['📝 מבחנים בכיתה', ['ivrit-verbs-exam.html','ivrit-tetzura-exam.html','ivrit-bagrut-tzurat-hashem.html','ivrit-mishkalim-final-test.html','ivrit-gzarot-final-test.html']]
  ]
};
/* מחלק רשימת דפים {url,title} לקטגוריות לפי BM_TOPIC_CATS[key]. מחזיר [{label, topics}] או null */
window.BM_CAT_SPLIT = function(key, topics){
  var C = window.BM_TOPIC_CATS && window.BM_TOPIC_CATS[key];
  if(!C) return null;
  var by = {}, out = C.map(function(c){ return { label:c[0], topics:[], strip:c[2] }; });
  C.forEach(function(c, i){ c[1].forEach(function(u, j){ by[u] = [i, j]; }); });
  var rest = { label:'📚 דפים נוספים', topics:[] };
  topics.forEach(function(t){
    if(!t || !t.url) return;
    var p = by[String(t.url).split('#')[0]];
    if(p) out[p[0]].topics.push({ url:t.url, title:out[p[0]].strip ? String(t.title).replace(out[p[0]].strip, '') : t.title, o:p[1], src:t });
    else rest.topics.push({ url:t.url, title:t.title, src:t });
  });
  out.forEach(function(g){ g.topics.sort(function(a, b){ return a.o - b.o; }); });
  if(rest.topics.length) out.push(rest);
  return out.filter(function(g){ return g.topics.length; });
};
