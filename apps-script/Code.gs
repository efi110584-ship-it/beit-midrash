/**
 * הבית הדיגיטלי של תיכון יש"י - סקריפט Google Apps Script
 *
 * מה הסקריפט עושה:
 * 1. קולט הגשות מהאתר (submit.html ו-assets/direct-submit.js) ושומר אותן בתיקיות הקיימות:
 *    הגשות תלמידים > י"א / י"ב > תיקייה אישית של התלמיד > "שם התלמיד - מטלה - תאריך"
 * 2. לוח הגשות למורה: מציג את כל ההגשות, כולל אלה שכבר היו בתיקיות. מוגן בסיסמה.
 * 3. הודעה מהמורה בדף הבית.
 * 4. קוד לשיעור.
 * 5. ציון והערה לכל עבודה (רק המורה רואה אותם). אפשר גם להסתיר עבודה מהלוח (הקובץ נשאר בדרייב).
 *    בדפים עם תשובה אחת נכונה (עברית, מבחנים אמריקאיים) האתר שולח גם "בדיקה אוטומטית":
 *    כמה תשובות נכונות מתוך כמה. היא מוצגת למורה כהצעה לציון - המורה מאשר.
 * 6. בקרת שיעור: בזמן שיעור עם קוד, המורה רואה מי מהתלמידים נמצא בדף ומי יצא ממנו.
 *    התלמיד רואה על המסך שהבקרה פעילה. המידע נשמר עד 6 שעות ונמחק לבד.
 * 7. לוח שאלות בדפי הפרקים (כמו פאדלט): התלמידים כותבים שאלות שעולות מהתקציר,
 *    כל הכיתה רואה אותן, והמורה יכול לסמן "נדון בכיתה" או למחוק.
 * 9. סרגל הכלים בצד המסך (assets/class-dock.js): המורה פותח לוח שיתופי מכל דף, והוא מופיע
 *    אצל כל התלמידים. בכל רגע פתוח לוח אחד; הלוחות הקודמים נשמרים (עד QB_KEEP).
 * 8. פעילות חיה בכיתה: ענן מילים, הצבעה על דילמה או סקר (כמה שאלות, אפשר בלי שמות). המורה מפעיל מהאזור האישי,
 *    התלמידים עונים בדף "פעילות בכיתה" (live.html), והתוצאות מוצגות על המקרן (screen.html).
 *    פעילות חדשה מוחקת את התשובות של הקודמת.
 * 10. לוח מבחנים: המורה מפרסם מבחנים (כיתה, מקצוע, חומר, תאריך) מהאזור האישי,
 *    והם מופיעים בדף הבית אצל התלמידים של אותה כיתה עד יום המבחן (כולל). מבחן שעבר נמחק לבד.
 *
 * הסיסמה לא כתובה כאן. קובעים אותה ב: הגדרות הפרויקט (גלגל השיניים) > מאפייני סקריפט
 *   שם המאפיין: TEACHER_PASSWORD     ערך: הסיסמה שבחרתם
 */

// ---------- הגדרות ----------
var ROOT_FOLDER_ID = '1BtOgKt0cRP6h_1kb9TXUR_6EHTku9uqD'; // הגשות תלמידים - בית המדרש הדיגיטלי (לתיעוד בלבד)
var CLASS_FOLDERS = {
  'יא': '1b8UTqYD5MKBoR8cMvOzrfdTOwNS_97wn',
  'יב': '1pg85VsBBaccfgY8lHoB3UaZ3RV5AoGz4'
};
var TZ = 'Asia/Jerusalem';
var DATE_FORMAT = 'dd.MM.yyyy';
var MAX_BYTES = 5 * 1024 * 1024;   // 5MB, כמו באתר
var NOTIFY_BY_EMAIL = true;        // מייל למורה על כל הגשה חדשה
var LESSON_HOURS = 12;             // כמה שעות קוד לשיעור נשאר בתוקף
var MONITOR_CLASSES = ['יא', 'יב'];
// עבודות שמגיעות למורה אחרת (התיקייה והמייל שלה - במאפייני הסקריפט:
// OTHER_TEACHER_FOLDER_ID ו-OTHER_TEACHER_EMAIL). רק אצלה - לא בלוח ההגשות.
// אפשר גם סיכום אחד בערב במקום מייל על כל הגשה (OTHER_TEACHER_DIGEST, ראו sendDailyDigest).
var OTHER_TEACHER = { cls: 'יא', sections: ['1', '3'], subjects: ['תנ"ך', 'תושב"ע'] };
// עבודות תושב"ע (לקט מצוות) של י"א 2 - לכתובת נפרדת. במאפייני הסקריפט:
// YA2_TSB_EMAIL (המייל) ו-YA2_TSB_FOLDER_ID (תיקייה בדרייב, לא חובה).
// בלי תיקייה - העבודה נשמרת כרגיל ומופיעה בלוח ההגשות, ורק המייל עליה נשלח לכתובת הזו.
var YA2_TSB = { cls: 'יא', sections: ['2'], subjects: ['תושב"ע'] };
// כיתות שאינן של המורה: העבודות שלהן נשמרות בתיקייה נפרדת בדרייב (SIDE_FOLDER_NAME, ליד תיקיות הכיתות)
// ולא מופיעות בלוח ההגשות, ולא נשלח עליהן מייל למורה. מייל למורה האחרת (OTHER_TEACHER / YA2_TSB) ממשיך כרגיל.
// בי"א צריך לכתוב גם את מספר הכיתה (למשל י"א 4) - בלי מספר ההגשה לא נקלטת.
var SIDE_CLASSES = { cls: 'יא', sections: ['1', '2', '3'] };
var EXAM_DEFAULT_SECTION = '4';     // מבחן עם שעות: תלמיד י"א שלא כתב מספר כיתה - הכיתה של המורה
var SIDE_FOLDER_NAME = 'עבודות של כיתות אחרות (לא בלוח ההגשות)';
var AWAY_GRACE_SEC = 5;            // יציאה קצרה מזה (מעבר בין דפים באתר, טעינה איטית) לא נספרת
var BLUR_GRACE_SEC = 10;           // "חלון אחר" (הדף עדיין גלוי) נספר רק אם נמשך יותר מזה
var GONE_AFTER_SEC = 75;           // תלמיד שלא דיווח זמן כזה - "לא מחובר" (התלמיד מדווח כל 30 שניות)
var LREP_MAX = 40;                 // כמה דוחות שיעור מופיעים באתר (כולם נשארים בתיקייה בדרייב)
var LREP_EVERY_SEC = 120;          // בזמן שיעור הדוח נשמר לבד לכל היותר פעם בזמן כזה
var PRES_LOG_MAX = 20;             // כמה אירועים אחרונים נשמרים לכל תלמיד (יציאות, הדבקות, כניסה)

// לוחות שאלות ישנים שהיו קבועים בדף (נשמרים כדי שאפשר לפתוח אותם שוב מהסרגל).
var QBOARDS = ['bereshit-12'];
var QBOARD_TITLES = [{ id: 'bereshit-12', title: 'בראשית י"ב - שאלות על התקציר', page: 'bereshit-12.html', created: 0 }];
var QB_MAX_ITEMS = 150;            // הכי הרבה שאלות בלוח אחד
var QB_MAX_LEN = 200;              // אורך שאלה מקסימלי
var QB_KEEP = 60;                  // כמה לוחות מהסרגל נשמרים (הישנים נמחקים עם השאלות שלהם)

// מטלות שרוצים לראות בהן גם "לא הוגש".
// הסקריפט בודק אילו תלמידים (תיקיות אישיות) עוד לא הגישו את המטלה.
// כותבים את שם המטלה בדיוק כמו בשם הקובץ. דוגמה:  'יא': ['דף עבודה - יונה פרק א'],
var TRACKED_TASKS = {
  'יא': [],
  'יב': []
};

// ---------- נקודות כניסה ----------
function doGet(e) {
  var p = (e && e.parameter) || {};
  try {
    if (p.action === 'announcement') return json_({ ok: true, announcement: getJson_('ANNOUNCEMENT') });
    if (p.action === 'exams') return json_({ ok: true, exams: examsUpcoming_() });
    if (p.action === 'lesson') return json_(findLesson_(p.code));
    if (p.action === 'examReopenCheck') return json_(examReopenCheck_(p.code, p.sid));
    if (p.action === 'classSchedEdits') return json_(classSchedGet_());
    if (p.action === 'lessonLock') return json_(lessonLock_(p.page, p.code));
    if (p.action === 'navPeek') return json_(navPeek_(p.code));
    if (p.action === 'batchReviewStatus') return json_({ok:true,batchReview:1,maxBatch:30,approval:'teacher_only'});
    if (p.action === 'feedback') return json_(feedbackPublic_(p.id));
    if (p.action === 'qbList') return json_(qbList_(p.board));
    if (p.action === 'actCurrent') return json_(actCurrent_(p.room, p.exact === '1'));
    if (p.action === 'dockState') return json_(dockState_(p.room, p.exact === '1'));
    return json_({ ok: true, service: 'beit-midrash' });
  } catch (err) {
    return json_({ ok: false, error: msg_(err) });
  }
}

function doPost(e) {
  var data;
  try { data = JSON.parse(e.postData.contents); }
  catch (err) { return json_({ ok: false, error: 'בקשה לא תקינה' }); }

  try {
    // הגשה רגילה מהאתר (בלי action) - בדיוק כמו היום
    if (!data.action || data.action === 'submit') return json_(saveSubmission_(data));

    // דיווח נוכחות מדף של תלמיד בזמן שיעור עם בקרה (בלי סיסמה - רק עם קוד השיעור)
    if (data.action === 'presence') return json_(presence_(data));
    // מבחן עם שעות: טיוטה של התשובות (כל חצי דקה), שליחה בסוף הזמן, וסימון "נשלח" (בלי סיסמה - קוד + מזהה)
    if (data.action === 'examDraft') return json_(examDraft_(data));
    if (data.action === 'examSent') return json_(examSent_(data.code, data.sid));
    // צ'אט פרטי תלמיד-מורה בזמן שיעור עם בקרה (בלי סיסמה - רק עם קוד השיעור והמזהה הסודי של התלמיד)
    if (data.action === 'chatSend') return json_(chatSend_(data.code, data.sid, data.text, false));
    if (data.action === 'chatGet') return json_(chatGet_(data.code, data.sid));
    if (data.action === 'chatRead') return json_(chatRead_(data.code, data.sid, data.at));
    // כניסה לשיעור עם תעודת זהות (כשיש רשימת כיתה) - בלי סיסמה, רק עם קוד השיעור
    if (data.action === 'lessonIdentify') return json_(lessonIdentify_(data.code, data.id));

    // לוח שאלות: הוספת שאלה ו"גם אני שואל" (בלי סיסמה)
    if (data.action === 'qbAdd') return json_(qbAdd_(data));
    if (data.action === 'qbLike') return json_(qbLike_(data.board, data.id));

    // פעילות חיה: תשובה של תלמיד (בלי סיסמה)
    if (data.action === 'actRespond') return json_(actRespond_(data));

    // סקר בתוך דף לימוד: הצבעה אחת לכל תלמיד, בלי לראות תוצאות (בלי סיסמה)
    if (data.action === 'pagePollVote') return json_(pagePollVote_(data));

    // מנתח המילים: מילה שתלמיד חיפש ולא נמצאה במאגר (בלי שם ובלי פרטים מזהים)
    if (data.action === 'milaMiss') return json_(milaMiss_(data.w));

    // אזור אישי לתלמיד (my.html): ת"ז + סיסמה שהתלמיד בוחר (בלי סיסמת המורה)
    if (data.action === 'studentCheck') return json_(studentCheck_(data.id));
    if (data.action === 'studentLogin') return json_(studentLogin_(data));
    if (data.action === 'studentHome') return json_(studentHome_(data.tok));
    if (data.action === 'studentWork') return json_(studentWork_(data.tok));
    if (data.action === 'studentProgress') return json_(studentProgress_(data));
    if (data.action === 'studentTaskDone') return json_(studentTaskDone_(data));
    if (data.action === 'studentHere') return json_(studentHere_(data));

    // נתוני הבוגרים: נפתחים עם קוד המורה (AREA_CODE במאפייני הסקריפט) או עם סיסמת המורה
    if (data.action === 'bogrimData') {
      if (!checkAreaCode_(data.password) && !checkPassword_(data.password)) return json_({ ok: false, auth: false, error: 'קוד שגוי' });
      return json_(bogrimData_());
    }

    // כל השאר - רק עם סיסמה
    if (!checkPassword_(data.password)) return json_({ ok: false, auth: false, error: 'סיסמה שגויה' });

    switch (data.action) {
      case 'login':           return json_({ ok: true });
      case 'list':            return json_({ ok: true, submissions: listSubmissions_(data.fresh === true) });
      case 'markChecked':     return json_(markChecked_(data.fileId, data.checked !== false));
      case 'setAnnouncement': return json_(setAnnouncement_(data.text));
      case 'examSave':        return json_(examSave_(data));
      case 'examDelete':      return json_(examDelete_(data.id));
      case 'createLesson':    return json_(createLesson_(data.url, data.label, data.monitor === true, data.cls, data.exam, data.practice === true, data.keep === true));
      case 'keepLesson':      return json_(keepLesson_(data.code, data.keep !== false));
      case 'examCollect':     return json_(examCollect_(data.code, 20));
      case 'examReopen':      return json_(examReopen_(data.code, data.sid));
      case 'presenceList':    return json_(presenceList_(data.code));
      case 'attHere':         return json_(attHere_(data.code, data.name, data.undo === true));
      case 'kickStudent':     return json_(kickStudent_(data.code, data.sid, data.undo === true));
      case 'helpDone':        return json_(helpDone_(data.code, data.sid));
      case 'chatReply':       return json_(chatSend_(data.code, data.sid, data.text, true));
      case 'chatSeen':        return json_(chatSeen_(data.code, data.sid));
      case 'chatBroadcast':   return json_(chatBroadcast_(data.code, data.text));
      case 'rosterSave':      return json_(rosterSave_(data.cls, data.text));
      case 'rosterInfo':      return json_(rosterInfo_());
      case 'rosterClear':     return json_(rosterClear_(data.cls));
      case 'studentAccounts': return json_(studentAccounts_());
      case 'studentReset':    return json_(studentReset_(data.cls, data.name));
      case 'assignSave':      return json_(assignSave_(data));
      case 'assignDelete':    return json_(assignDelete_(data.id));
      case 'assignList':      return json_({ ok: true, list: assignAll_() });
      case 'assignStatus':    return json_(assignStatus_(data.id));
      case 'teacherSummary':  return json_(teacherSummary_());
      case 'milaMissList':    return json_(milaMissList_());
      case 'milaMissClear':   return json_(milaMissClear_(data.words));
      case 'lessonTeacher':   return json_(lessonTeacher_(data.code));
      case 'clearLesson':     return json_(clearLesson_(data.code));
      case 'lessonNav':       return json_(lessonNav_(data.code, data.url, data.label));
      case 'lessonsList':     return json_({ ok: true, lessons: lessonsList_() });
      case 'lessonReports':   return json_(lessonReportsList_());
      case 'lessonReport':    return json_(lessonReportGet_(data.id));
      case 'saveLessonReport': return json_(saveLessonReport_(data.code));
      case 'setGrade':        return json_(setGrade_(data.fileId, data.grade, data.comment, data.publishFb, data.redo));
      case 'returnOrdinaryWork': return json_(setGrade_(data.fileId, data.grade, data.comment, true, true));
      case 'answers':         return json_(answersGet_(data.fileId));
      case 'setAuto':         return json_(setAuto_(data.fileId, data.correct, data.total));
      case 'examKeySave':     return json_(examKeySave_(data.page, data.key));
      case 'examKeysInfo':    return json_(examKeysInfo_(data.pages));
      case 'acceptSuggested': return json_(acceptSuggested_(data.ids));
      case 'feedbackGet':     return json_(feedbackTeacher_(data.fileId));
      case 'feedbackEdit':    return json_(feedbackEdit_(data.fileId, data.summary, data.items));
      case 'feedbackBatchPreview': return json_(feedbackBatchPreview_(data.ids));
      case 'approveFeedbackBatch': return json_(approveFeedbackBatch_(data.entries, data.confirmed === true));
      case 'setHidden':       return json_(setHidden_(data.fileId, data.hidden === true));
      case 'qbDelete':        return json_(qbDelete_(data.board, data.id));
      case 'qbMark':          return json_(qbMark_(data.board, data.id, data.done === true));
      case 'actStart':        return json_(actStart_(data.type, data.prompt, data.options, data.questions, data.anonymous === true, data.room));
      case 'actOpen':         return json_(actOpen_(data.open === true, data.room));
      case 'actClear':        return json_(actClear_(data.room));
      case 'actResults':      return json_(actTeacher_(data.room));
      case 'pagePollResults': return json_(pagePollResults_(data.poll));
      case 'pagePollReset':   return json_(pagePollReset_(data.poll));
      case 'boardOpen':       return json_(boardOpen_(data.title, data.page, data.room));
      case 'boardSet':        return json_(boardSet_(data.id, data.open === true, data.room));
      case 'attRoster':       return json_(attRoster_(data.cls));
      case 'attHideSave':     return json_(attHideSave_(data.cls, data.text));
      case 'attHideInfo':     return json_(attHideInfo_());
      case 'attDay':          return json_(attDay_(data.date));
      case 'attSave':         return json_(attSave_(data));
      case 'schedEditsGet':   return json_(schedEditsGet_());
      case 'schedEditsSave':  return json_(schedEditsSave_(data.edits));
      case 'classSchedSave':  return json_(classSchedSave_(data.edits));
      case 'backup':          return json_(backup_());
      case 'weekSummary':     return json_(weekSummary_(data.days));
      case 'boardList':       return json_({ ok: true, boards: qbBoardsList_().concat(QBOARD_TITLES), active: qbActives_()[liveRoom_(data.room)] || null });
    }
    return json_({ ok: false, error: 'פעולה לא מוכרת' });
  } catch (err) {
    return json_({ ok: false, error: msg_(err) });
  }
}

// ---------- קליטת הגשה ----------
function saveSubmission_(d) {
  var name = clean_(d.studentName);
  var task = clean_(d.assignment);
  var cls = normClass_(d.studentClass);
  var section = normSection_(d.section || d.studentClass);
  if (!name || !task || !cls || !d.fileBase64) return { ok: false, error: 'חסרים פרטים בהגשה' };
  if (cls === SIDE_CLASSES.cls && !section) return { ok: false, error: 'כתבו בשורה "כיתה" גם את מספר הכיתה, למשל י"א 4, ושלחו שוב.' };

  var bytes = Utilities.base64Decode(d.fileBase64);
  if (bytes.length > MAX_BYTES) return { ok: false, error: 'הקובץ גדול מ-5MB' };

  var file;
  var lock = LockService.getScriptLock();
  lock.waitLock(20000); // מונע יצירת שתי תיקיות לאותו תלמיד בהגשות בו-זמניות
  try {
    var subject = subjectOf_(task);
    var histFolder = subject === 'היסטוריה' ? historyClassFolder_(cls, true) : null;
    var otherFolder = (!histFolder && isOtherTeacher_(cls, section, subject)) ? otherTeacherFolder_(cls, section) : null;
    var ya2 = !histFolder && !otherFolder && matchesRoute_(YA2_TSB, cls, section, subject);
    var ya2Folder = ya2 ? otherTeacherFolder_(cls, section, 'YA2_TSB_FOLDER_ID') : null;
    if (ya2Folder) otherFolder = ya2Folder;
    var routed = histFolder || otherFolder;
    // כיתה שאינה של המורה (SIDE_CLASSES) - לתיקייה נפרדת, לא ללוח ההגשות
    var sideFolder = (!routed && cls === SIDE_CLASSES.cls && SIDE_CLASSES.sections.indexOf(section) >= 0) ? sideFolder_(cls, section) : null;
    if (sideFolder) routed = sideFolder;
    var classFolder = routed || DriveApp.getFolderById(CLASS_FOLDERS[cls]);
    var studentFolder = routed ? findOrCreateIn_(routed, name) : findOrCreateStudentFolder_(classFolder, name);
    var date = Utilities.formatDate(new Date(), TZ, DATE_FORMAT);
    var fileName = safe_(name + ' - ' + task + ' - ' + date) + extension_(d.fileName, d.fileMimeType);
    file = studentFolder.createFile(Utilities.newBlob(bytes, d.fileMimeType || 'application/octet-stream', fileName));
    if (d.notes) file.setDescription('הערות: ' + clean_(d.notes));
    // ללוח ההגשות (אצל המורה האחרת הקובץ לא מופיע בלוח, ולכן גם לא במטמון)
    if (!otherFolder && !sideFolder) subsCacheAdd_(subsEntry_(file, cls, studentFolder.getName(), null));
  } finally {
    lock.releaseLock();
  }
  // מבחן שמפתח הבדיקה שלו שמור בשרת - השרת בודק (בדף עצמו אין תשובות)
  var auto = autoScore_(serverScore_(d.answers) || d.autoScore);
  if (auto) PropertiesService.getScriptProperties().setProperty('auto_' + file.getId(), JSON.stringify(auto));
  var redo = redoLink_(d.redoOf, file.getId());
  // התשובות עצמן (לא רק ה-PDF) - כדי שאפשר יהיה לבדוק שוב אחרי תיקון בבדיקה. לא נשמר לכיתות אחרות.
  if (d.answers && !sideFolder) saveAnswers_(file.getId(), d.answers, { task: task, student: name, cls: cls, section: section });

  // למורה האחרת - כשהסיכום היומי מופעל (OTHER_TEACHER_DIGEST = 1): לא מייל על כל הגשה,
  // אלא מייל אחד בערב עם כל ההגשות של היום (sendDailyDigest). אחרת - מייל רגיל על כל הגשה.
  var toOther = otherFolder || (sideFolder && isOtherTeacher_(cls, section, subject));
  var mailTo = (histFolder && historyEmail_()) || (ya2 && propEmail_('YA2_TSB_EMAIL')) || (toOther && otherTeacherEmail_()) ||
               (sideFolder ? '' : Session.getEffectiveUser().getEmail());   // כיתה אחרת בלי מורה מוגדרת - בלי מייל
  if (toOther && !ya2 && PropertiesService.getScriptProperties().getProperty('OTHER_TEACHER_DIGEST') === '1') {
    PropertiesService.getScriptProperties().setProperty('dg_' + Date.now() + '_' + Math.floor(Math.random() * 1e6), JSON.stringify({
      n: name, c: (cls === 'יא' ? 'י"א' : 'י"ב') + (section ? ' ' + section : ''), t: task, u: file.getUrl(),
      a: auto ? auto.c + '/' + auto.t : ''
    }));
  } else if (NOTIFY_BY_EMAIL && mailTo) {
    try {
      MailApp.sendEmail({
        to: mailTo,
        subject: (redo ? 'הגשה מתוקנת: ' : 'הגשה חדשה: ') + name + ' - ' + task,
        body: 'שם: ' + name + '\nכיתה: ' + cls + (section ? ' ' + section : '') + '\nמטלה: ' + task +
              (d.notes ? '\nהערות: ' + clean_(d.notes) : '') +
              (auto ? '\nבדיקה אוטומטית: ' + auto.c + ' נכונות מתוך ' + auto.t + ' (' + Math.round(auto.c * 100 / auto.t) + ')' : '') +
              '\n\nקישור לקובץ: ' + file.getUrl()
      });
    } catch (err) { /* ההגשה נשמרה גם אם המייל נכשל */ }
  }
  return { ok: true, fileId: file.getId(), redo: !!redo };
}

// הגשה מתוקנת: רק אם המורה באמת ביקש תיקון לעבודה הקודמת (redo_<מזהה> = 1).
// rof_<חדש> = { of: הקודמת, g: הציון הקודם }, redone_<קודמת> = החדשה.
function redoLink_(oldId, newId) {
  oldId = String(oldId || '');
  if (!/^[\w-]{10,}$/.test(oldId)) return null;
  var props = PropertiesService.getScriptProperties();
  if (props.getProperty('redo_' + oldId) !== '1') return null;
  var g = '';
  try { var old = JSON.parse(props.getProperty('grade_' + oldId) || 'null'); if (old && old.g !== '') g = String(old.g); } catch (e) {}
  var link = { of: oldId, g: g };
  props.setProperty('rof_' + newId, JSON.stringify(link));
  props.setProperty('redone_' + oldId, newId);
  return link;
}

// ---------- הגשות בהיסטוריה - למורה ההיסטוריה ----------
// במאפייני הסקריפט: HISTORY_FOLDER_ID (תיקייה ב-Drive, משותפת עם מורה ההיסטוריה)
// ו-HISTORY_TEACHER_EMAIL (לשם נשלח המייל על הגשה חדשה). בלי HISTORY_FOLDER_ID -
// הגשות בהיסטוריה נשמרות כמו כל השאר. בתוך התיקייה: תיקייה לכל כיתה, ובה תיקייה לכל תלמיד.
function historyClassFolder_(cls, create) {
  var id = PropertiesService.getScriptProperties().getProperty('HISTORY_FOLDER_ID');
  if (!id) return null;
  var root;
  try { root = DriveApp.getFolderById(String(id).trim()); } catch (e) { return null; }
  var label = cls === 'יא' ? 'כיתה י"א' : (cls === 'יב' ? 'כיתה י"ב' : 'כיתה ' + cls);
  var it = root.getFoldersByName(label);
  if (it.hasNext()) return it.next();
  return create ? root.createFolder(label) : null;
}
function findOrCreateIn_(folder, name) {
  var key = nameKey_(name);
  var it = folder.getFolders();
  while (it.hasNext()) { var f = it.next(); if (nameKey_(f.getName()) === key) return f; }
  return folder.createFolder(name);
}
// מספר הכיתה בשכבה ("3", או "יא3" / "י"א 3") -> "3"
function normSection_(v) {
  var m = String(v || '').replace(/["'׳״\s.-]/g, '').match(/([1-9])$/);
  return m ? m[1] : '';
}

// ---------- התשובות שנשלחו (לבדיקה חוזרת) ----------
// לכל הגשה מהאתר נשמר גם קובץ ans_<מזהה העבודה>.json: מה התלמיד כתב בכל שדה (לפי data-id בדף).
// הקבצים בתיקייה אחת ליד תיקיות הכיתות. רק המורה (עם סיסמה) יכול לקרוא אותם (action=answers).
var ANSWERS_FOLDER_NAME = 'תשובות שנשלחו (נתונים לבדיקה חוזרת)';
var ANSWERS_MAX_FIELDS = 400, ANSWERS_MAX_VALUE = 5000, ANSWERS_MAX_BYTES = 300000;
function answersFolder_() {
  var root;
  try { root = DriveApp.getFolderById(ROOT_FOLDER_ID); } catch (e) { root = DriveApp.getRootFolder(); }
  var it = root.getFoldersByName(ANSWERS_FOLDER_NAME);
  return it.hasNext() ? it.next() : root.createFolder(ANSWERS_FOLDER_NAME);
}
function saveAnswers_(fileId, a, meta) {
  try {
    if (!a || typeof a !== 'object' || !a.values || typeof a.values !== 'object') return;
    var page = String(a.page || '');
    if (!/^[\w.-]+\.html$/.test(page) || page.length > 80) return;
    var values = {}, n = 0;
    Object.keys(a.values).forEach(function (k) {
      if (n >= ANSWERS_MAX_FIELDS || !/^[\w:.-]{1,80}$/.test(k)) return;
      var v = a.values[k];
      if (v == null || v === '') return;
      values[k] = String(v).slice(0, ANSWERS_MAX_VALUE);
      n++;
    });
    if (!n) return;
    var body = JSON.stringify({ v: 1, fileId: fileId, page: page, task: meta.task, student: meta.student,
                                cls: meta.cls, section: meta.section || '', t: Date.now(), values: values });
    if (body.length > ANSWERS_MAX_BYTES) return;
    answersFolder_().createFile('ans_' + fileId + '.json', body, 'application/json');
  } catch (e) { /* ההגשה עצמה כבר נשמרה - בלי התשובות זה לא נורא */ }
}
function answersGet_(fileId) {
  if (!/^[\w-]{10,}$/.test(String(fileId || ''))) return { ok: false, error: 'מזהה קובץ לא תקין' };
  var it = answersFolder_().getFilesByName('ans_' + fileId + '.json');
  while (it.hasNext()) {
    var f = it.next();
    if (f.isTrashed()) continue;
    try {
      var a = JSON.parse(f.getBlob().getDataAsString('UTF-8'));
      if (a && a.fileId === fileId) return { ok: true, answers: a };
    } catch (e) {}
  }
  return { ok: true, answers: null };   // הגשה ישנה, מלפני שמירת התשובות
}

// ---------- כיתות שאינן של המורה (SIDE_CLASSES למעלה) ----------
// תיקייה אחת ליד תיקיות הכיתות, ובה "כיתה י"א 2" וכו', ובכל אחת תיקייה לכל תלמיד.
function sideFolder_(cls, section) {
  var root;
  try { root = DriveApp.getFolderById(ROOT_FOLDER_ID); } catch (e) { root = DriveApp.getRootFolder(); }
  var it = root.getFoldersByName(SIDE_FOLDER_NAME);
  var side = it.hasNext() ? it.next() : root.createFolder(SIDE_FOLDER_NAME);
  var label = 'כיתה ' + (cls === 'יא' ? 'י"א' : 'י"ב') + ' ' + section;
  var ci = side.getFoldersByName(label);
  return ci.hasNext() ? ci.next() : side.createFolder(label);
}
// לוח ההגשות מציג בי"א רק תלמידים מרשימת הכיתה שהועלתה לאתר (ROSTER_יא - י"א 4).
// עבודות ישנות של תלמידים מכיתות אחרות נשארות בדרייב, רק לא מוצגות. בלי רשימה - מוצג הכול, כמו קודם.
function inMyClasses_(list) {
  var names = {};
  MONITOR_CLASSES.forEach(function (c) {
    if (c !== SIDE_CLASSES.cls) return;
    var r = roster_(c), arr = Object.keys(r).map(function (h) { return r[h]; });
    if (arr.length) names[c] = arr;
  });
  return list.filter(function (x) {
    var arr = names[x.cls];
    if (!arr || !x.student) return true;
    return arr.some(function (n) { return stuNameMatch_(x.student, n); });
  });
}

// ---------- עבודות למורה אחרת (OTHER_TEACHER למעלה) ----------
function isOtherTeacher_(cls, section, subject) {
  return matchesRoute_(OTHER_TEACHER, cls, section, subject);
}
function matchesRoute_(r, cls, section, subject) {
  return cls === r.cls && r.sections.indexOf(section) >= 0 && r.subjects.indexOf(subject) >= 0;
}
// בתוך התיקייה של המורה: תיקייה לכל כיתה ("כיתה י"א 3"), ובה תיקייה לכל תלמיד.
// בלי OTHER_TEACHER_FOLDER_ID - העבודה נשמרת כרגיל.
function otherTeacherFolder_(cls, section, prop) {
  var id = PropertiesService.getScriptProperties().getProperty(prop || 'OTHER_TEACHER_FOLDER_ID');
  if (!id) return null;
  var root;
  try { root = DriveApp.getFolderById(String(id).trim()); } catch (e) { return null; }
  var label = 'כיתה ' + (cls === 'יא' ? 'י"א' : 'י"ב') + ' ' + section;
  var it = root.getFoldersByName(label);
  return it.hasNext() ? it.next() : root.createFolder(label);
}
// הגדרה של הכתובת ל"תושב"ע י"א 2" - כשמסך "מאפייני סקריפט" נעול (יותר מ-50 מאפיינים, בגלל הציונים).
// כותבים את המייל בין המירכאות, שומרים, בוחרים בתפריט שלמעלה את setYa2TsbEmail ולוחצים "הפעלה".
// אפשר גם תיקייה (לא חובה). אחרי ההפעלה הכתובת שמורה, ואפשר למחוק אותה מכאן.
function setYa2TsbEmail() {
  var email = '';      // ← המייל, למשל 'name@gmail.com'
  var folderId = '';   // ← לא חובה: הקוד של התיקייה בדרייב (מה שבא אחרי /folders/ בכתובת)
  var props = PropertiesService.getScriptProperties();
  email = String(email).trim();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { Logger.log('❌ לא נשמר: כתבו מייל תקין בין המירכאות'); return; }
  props.setProperty('YA2_TSB_EMAIL', email);
  if (String(folderId).trim()) props.setProperty('YA2_TSB_FOLDER_ID', String(folderId).trim());
  Logger.log('✓ נשמר: עבודות תושב"ע של י"א 2 יישלחו ל-' + email + (String(folderId).trim() ? ' (ויישמרו בתיקייה)' : ''));
}

function otherTeacherEmail_() { return propEmail_('OTHER_TEACHER_EMAIL'); }
function propEmail_(prop) {
  var e = String(PropertiesService.getScriptProperties().getProperty(prop) || '').trim();
  return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e) ? e : '';
}

// ---------- סיכום יומי למורה האחרת ----------
// מפעילים כך: במאפייני הסקריפט OTHER_TEACHER_DIGEST = 1, ובעורך (שעון ⏰ "טריגרים") טריגר
// לפונקציה sendDailyDigest - "מבוסס זמן", "טיימר יומי", 20:00-21:00. ביום בלי הגשות - לא נשלח כלום.
function sendDailyDigest() {
  var props = PropertiesService.getScriptProperties();
  var all = props.getProperties();
  var keys = Object.keys(all).filter(function (k) { return k.indexOf('dg_') === 0; }).sort();
  if (!keys.length) return;
  var to = otherTeacherEmail_();
  if (to) {
    var byClass = {};
    keys.forEach(function (k) {
      var x; try { x = JSON.parse(all[k]); } catch (e) { return; }
      (byClass[x.c] = byClass[x.c] || []).push(x);
    });
    var lines = [];
    Object.keys(byClass).sort().forEach(function (c) {
      lines.push('כיתה ' + c + ':');
      byClass[c].forEach(function (x) {
        lines.push('• ' + x.n + ' - ' + x.t + (x.a ? ' (בדיקה אוטומטית: ' + x.a + ')' : '') + '\n  ' + x.u);
      });
      lines.push('');
    });
    var date = Utilities.formatDate(new Date(), TZ, DATE_FORMAT);
    MailApp.sendEmail({
      to: to,
      subject: 'הגשות של היום (' + date + ') - ' + keys.length + (keys.length === 1 ? ' עבודה' : ' עבודות'),
      body: 'אלה העבודות שהגיעו היום מהאתר:\n\n' + lines.join('\n') +
            '\nכל העבודות נמצאות גם בתיקייה המשותפת ב-Google Drive.'
    });
  }
  keys.forEach(function (k) { props.deleteProperty(k); });
}

function historyEmail_() {
  var e = String(PropertiesService.getScriptProperties().getProperty('HISTORY_TEACHER_EMAIL') || '').trim();
  return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e) ? e : '';
}

// מחפשים את התיקייה של התלמיד בשתי הכיתות (כמו בסקריפט הקודם):
// 1. אותו שם בדיוק ("אריה כהן", "אריה  כהן", "אריה-כהן").
// 2. אם התלמיד כתב לפחות שתי מילים, וכולן מופיעות בשם התיקייה - גם בלי שם אמצעי,
//    בסדר הפוך או בכתיב מלא/חסר ("איוב נועם" ← "נועם אדיסו איוב"). רק אם יש תיקייה אחת כזו.
// 3. אחרת - תיקייה חדשה בכיתה שנשלחה.
function findOrCreateStudentFolder_(classFolder, name) {
  var key = nameKey_(name);
  var typed = looseWords_(name);
  var close = [];
  var ids = Object.keys(CLASS_FOLDERS);
  for (var c = 0; c < ids.length; c++) {
    var it = DriveApp.getFolderById(CLASS_FOLDERS[ids[c]]).getFolders();
    while (it.hasNext()) {
      var f = it.next();
      if (nameKey_(f.getName()) === key) return f;
      if (typed.length >= 2 && containsAll_(looseWords_(f.getName()), typed)) close.push(f);
    }
  }
  if (close.length === 1) return close[0];
  return classFolder.createFolder(name); // תלמיד חדש - תיקייה אישית חדשה, באותו מבנה
}

// מפתח להשוואת שמות: בלי רווחים, מקפים, נקודות וגרשיים
function nameKey_(name) {
  return String(name || '').replace(/[\s\-_.'"`׳״]/g, '');
}

// מילים בשם, בכתיב "חסר" (בלי ו', י', ובלי א' באמצע מילה), כדי ש"משיח"/"מושיח" ייחשבו אותו שם
function looseWords_(name) {
  return String(name || '')
    .replace(/["'`׳״.]/g, '')
    .split(/[\s\-_־]+/)
    .map(function (w) { return w.replace(/[וי]/g, '').replace(/(?!^)א/g, ''); })
    .filter(function (w) { return w.length > 0; });
}

// האם כל המילים שהתלמיד כתב נמצאות בשם התיקייה (כל מילה פעם אחת)
function containsAll_(have, want) {
  var pool = have.slice();
  for (var i = 0; i < want.length; i++) {
    var j = pool.indexOf(want[i]);
    if (j < 0) return false;
    pool.splice(j, 1);
  }
  return true;
}

// ---------- לוח הגשות ----------
// מעבר על כל תיקיות התלמידים ב-Drive איטי (כל קובץ - כמה קריאות ל-Drive). לכן התוצאה נשמרת
// במטמון (CacheService) עד 6 שעות, וכל הגשה חדשה נוספת אליו מיד (subsCacheAdd_). מעבר מלא -
// רק כשהמטמון ריק או כשהמורה לוחץ "רענון" בלוח (fresh). הציונים, "נבדק", ההסתרה והמשובים
// נקראים בכל פעם מחדש, ולכן תמיד מעודכנים.
var SUBS_CACHE = 'subs_v1', SUBS_TTL = 21600, SUBS_CHUNK = 40000;
function subsCacheGet_() {
  var c = CacheService.getScriptCache();
  var n = Number(c.get(SUBS_CACHE + '_n'));
  if (!n) return null;
  var keys = [];
  for (var i = 0; i < n; i++) keys.push(SUBS_CACHE + '_' + i);
  var got = c.getAll(keys), s = '';
  for (i = 0; i < n; i++) { if (got[keys[i]] == null) return null; s += got[keys[i]]; }
  try { return JSON.parse(s); } catch (e) { return null; }
}
function subsCachePut_(list) {
  var s = JSON.stringify(list), map = {}, n = Math.max(1, Math.ceil(s.length / SUBS_CHUNK));
  for (var i = 0; i < n; i++) map[SUBS_CACHE + '_' + i] = s.slice(i * SUBS_CHUNK, (i + 1) * SUBS_CHUNK);
  map[SUBS_CACHE + '_n'] = String(n);
  try { CacheService.getScriptCache().putAll(map, SUBS_TTL); } catch (e) { /* בלי מטמון - פשוט איטי יותר */ }
}
// הגשה חדשה: נכנסת לראש הרשימה שבמטמון (אם יש), ושורת "לא הוגש" של אותה מטלה יורדת
function subsCacheAdd_(entry) {
  var list = subsCacheGet_();
  if (!list) return;
  var ns = normName_(entry.student), nt = normTask_(entry.task);
  list = list.filter(function (x) {
    return !(x.status === 'missing' && x.cls === entry.cls && normName_(x.student) === ns && normTask_(x.task) === nt);
  });
  list.unshift(entry);
  subsCachePut_(list);
}
function listSubmissions_(fresh) {
  var out = fresh ? null : subsCacheGet_();
  if (!out) { out = scanSubmissions_(); subsCachePut_(out); }
  var props = PropertiesService.getScriptProperties().getProperties();   // קריאה אחת לכל המאפיינים
  var checked = checkedMap_(props), grades = gradeMap_(props), hidden = hiddenMap_(props), autos = autoMap_(props);
  var fbs = feedbackIndex_(props, fresh);   // "רענון" - גם ציונים חדשים מהבדיקה עם Claude, בלי לחכות
  out.forEach(function (x) {
    if (x.status !== 'missing') x.status = checked[x.id] ? 'checked' : 'pending';
    x.auto = (x.id && autos[x.id]) || null;
    x.fb = (x.id && fbs.st[x.id]) || '';
    x.fbg = (x.id && fbs.g[x.id]) || '';
    var g = x.id && grades[x.id];
    x.grade = g ? g.g : '';
    x.comment = g ? g.c : '';
    x.hidden = !!(x.id && hidden[x.id]);
    x.redo = !!(x.id && props['redo_' + x.id] === '1');           // המורה ביקש תיקון
    x.redone = (x.id && props['redone_' + x.id]) || '';            // התלמיד כבר שלח תיקון (מזהה ההגשה המתוקנת)
    var rof = x.id && props['rof_' + x.id];                        // ההגשה הזו היא תיקון של עבודה קודמת
    if (rof) { try { x.redoOf = JSON.parse(rof); } catch (e) {} }
  });
  out.sort(function (a, b) { return b.time - a.time; });
  return inMyClasses_(out);
}
// להפעלה מטריגר זמן (כל 10 דקות, מוגדר ידנית בעורך: טריגרים ← הוספת טריגר ← keepWarm).
// שומר את הסקריפט "ער" כדי שיענה מהר יותר, ומכין מראש את רשימת ההגשות כשהמטמון התרוקן.
function keepWarm() {
  if (!subsCacheGet_()) subsCachePut_(scanSubmissions_());
}
function scanSubmissions_() {
  var checked = {};
  var out = [];
  Object.keys(CLASS_FOLDERS).forEach(function (cls) {
    var classFolder = DriveApp.getFolderById(CLASS_FOLDERS[cls]);
    collectFiles_(classFolder, cls, null, out, checked); // קבצים שנמצאים ישר בתיקיית הכיתה
    var students = [];
    var it = classFolder.getFolders();
    while (it.hasNext()) {
      var sf = it.next();
      students.push(sf.getName());
      collectFiles_(sf, cls, sf.getName(), out, checked);
    }
    addMissing_(cls, students, out);
    var hf = historyClassFolder_(cls, false);   // הגשות בהיסטוריה (תיקייה נפרדת, משותפת עם מורה ההיסטוריה)
    if (hf) {
      collectFiles_(hf, cls, null, out, checked);
      var hit = hf.getFolders();
      while (hit.hasNext()) { var hs = hit.next(); collectFiles_(hs, cls, hs.getName(), out, checked); }
    }
  });
  return out;
}

function collectFiles_(folder, cls, studentName, out, checked) {
  var it = folder.getFiles();
  while (it.hasNext()) out.push(subsEntry_(it.next(), cls, studentName, checked));
}
function subsEntry_(f, cls, studentName, checked) {
  var p = parseName_(f.getName());
  var created = f.getDateCreated();
  var task = p.task || p.raw;
  return {
    id: f.getId(),
    student: studentName || p.student || '',
    task: task,
    subject: subjectOf_(task),
    cls: cls,
    date: p.date || Utilities.formatDate(created, TZ, DATE_FORMAT),
    time: created.getTime(),
    status: checked && checked[f.getId()] ? 'checked' : 'pending',
    url: f.getUrl(),
    notes: f.getDescription() || ''
  };
}

// "שם התלמיד - מטלה - תאריך.pdf"  (המטלה עצמה יכולה להכיל " - ")
// מזהה גם את שמות הקבצים מהסקריפט הקודם: "... - 16-10-2026 1430"
function parseName_(fileName) {
  var raw = String(fileName).replace(/\.[A-Za-z0-9]{1,5}$/, '').trim();
  var parts = raw.split(' - ').map(function (s) { return s.trim(); });
  if (parts.length < 2) return { raw: raw };
  var student = parts.shift();
  var date = '';
  if (parts.length > 1 && /^\d{1,2}[.\/-]\d{1,2}([.\/-]\d{2,4})?( \d{3,4}| \d{1,2}:\d{2})?$/.test(parts[parts.length - 1])) {
    date = parts.pop().split(' ')[0].replace(/[\/-]/g, '.');
  }
  return { raw: raw, student: student, task: parts.join(' - '), date: date };
}

function addMissing_(cls, students, out) {
  (TRACKED_TASKS[cls] || []).forEach(function (task) {
    var nt = normTask_(task);
    students.forEach(function (s) {
      var ns = normName_(s);
      var has = out.some(function (x) { return x.cls === cls && normName_(x.student) === ns && normTask_(x.task) === nt; });
      if (!has) out.push({ id: '', student: s, task: task, subject: subjectOf_(task), cls: cls, date: '', time: 0, status: 'missing', url: '', notes: '' });
    });
  });
}

function subjectOf_(task) {
  var t = normTask_(task);
  if (/היסטוריה|לאומיות|סוציאליזם/.test(t)) return 'היסטוריה';
  if (/פתוח תפתח/.test(t)) return 'תנ"ך';   // יחידת תנ"ך (שאלון 2371), למרות שהנושאים בה הם מצוות
  if (/עברית|דקדוק|גזר|בניין|בנינים|משקל|שורש|נחי|חפנ|חפיצ|כפולים|שלמים/.test(t)) return 'עברית';
  if (/מחשבת/.test(t)) return 'מחשבת ישראל';
  if (/תושבע|מצוו|לקט|הלכ|אהבת|גרים/.test(t)) return 'תושב"ע';
  return 'תנ"ך';
}

function checkedMap_(props) {
  props = props || PropertiesService.getScriptProperties().getProperties();
  var map = {};
  Object.keys(props).forEach(function (k) { if (k.indexOf('chk_') === 0) map[k.slice(4)] = true; });
  return map;
}

function markChecked_(fileId, checked) {
  if (!/^[\w-]{10,}$/.test(String(fileId || ''))) return { ok: false, error: 'מזהה קובץ לא תקין' };
  var props = PropertiesService.getScriptProperties();
  if (checked) props.setProperty('chk_' + fileId, '1'); else props.deleteProperty('chk_' + fileId);
  return { ok: true };
}

// ---------- מפתחות בדיקה למבחנים - נשמרים רק בשרת ----------
// במבחנים עם תשובות סגורות (פעלים, גזרות, משקלים, בגרות בעברית) התשובות לא כתובות בדף.
// המורה מעלה אותן פעם אחת (teacher-exam-keys.html, אחרי קוד המחוונים) - והשרת בודק כל הגשה.
// הקובץ examkey_<דף>.json נשמר בתיקיית התשובות. מבנה (tools/closed-keys.js):
//   f:  { id: { a:[חלופות], s:1 בחירה מרשימה, r:1 שורש, w:1 מילה עם אות שימוש } }   (כמו assets/gzara-bagrut.js)
//   ca: { id: תשובה }, al: { תשובה: [כינויים] }                                       (כמו checkAnswer בדף)
//   mc: { מספר קבוצה: [מספרי האפשרויות הנכונות] }                                       (כמו assets/autoscore.js)
var EXAMKEY_MAX_BYTES = 300000;
function examKeyName_(page) { return 'examkey_' + page.replace(/\.html$/, '') + '.json'; }
function examKeyPageOk_(page) { return /^[\w.-]+\.html$/.test(String(page || '')) && String(page).length <= 80; }
function examKeySave_(page, key) {
  if (!examKeyPageOk_(page)) return { ok: false, error: 'שם דף לא תקין' };
  if (!key || typeof key !== 'object') return { ok: false, error: 'מפתח לא תקין' };
  var body = JSON.stringify({ v: 1, page: page, t: Date.now(), f: key.f || {}, ca: key.ca || {}, al: key.al || {}, mc: key.mc || {} });
  if (body.length > EXAMKEY_MAX_BYTES) return { ok: false, error: 'המפתח גדול מדי' };
  var folder = answersFolder_(), name = examKeyName_(page), it = folder.getFilesByName(name);
  if (it.hasNext()) it.next().setContent(body); else folder.createFile(name, body, 'application/json');
  try { CacheService.getScriptCache().remove(name); } catch (e) {}
  var n = Object.keys(key.f || {}).length + Object.keys(key.ca || {}).length + Object.keys(key.mc || {}).length;
  return { ok: true, page: page, count: n };
}
function examKeyGet_(page) {
  if (!examKeyPageOk_(page)) return null;
  var name = examKeyName_(page), cache = CacheService.getScriptCache(), hit = null;
  try { hit = cache.get(name); } catch (e) {}
  if (hit === '-') return null;
  if (hit) { try { return JSON.parse(hit); } catch (e) {} }
  var it = answersFolder_().getFilesByName(name), key = null, raw = '';
  if (it.hasNext()) { raw = it.next().getBlob().getDataAsString(); try { key = JSON.parse(raw); } catch (e) { key = null; } }
  try { cache.put(name, key && raw.length < 90000 ? raw : (key ? '' : '-'), 600); } catch (e) {}
  return key;
}
function examKeysInfo_(pages) {
  var out = {};
  (pages || []).forEach(function (p) {
    if (!examKeyPageOk_(p)) return;
    var k = examKeyGet_(p);
    out[p] = k ? { t: k.t || 0, n: Object.keys(k.f || {}).length + Object.keys(k.ca || {}).length + Object.keys(k.mc || {}).length } : null;
  });
  return { ok: true, keys: out };
}
// ---- הבדיקה עצמה: אותם כללים בדיוק כמו בדפדפן ----
var EK_FINALS_ = { 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' };
function ekLetters_(s) {
  return String(s || '').replace(/[֑-ׇ]/g, '').replace(/[^א-ת]/g, '')
    .replace(/[ךםןףץ]/g, function (c) { return EK_FINALS_[c]; });
}
function ekSlashVariants_(str) {
  str = String(str || '').replace(/[֑-ׇ]/g, '');
  var m = str.match(/()([א-ת])\s*[\/\\]\s*([א-ת])/);
  if (!m || !/^(יו|וי|הי|יה)$/.test(m[2] + m[3])) return [str];
  var i = m.index + m[1].length, rest = str.slice(m.index + m[0].length);
  if (/ה/.test(m[2] + m[3]) && /[א-ת]/.test(rest)) return [str];
  return ekSlashVariants_(str.slice(0, i) + m[2] + rest).concat(ekSlashVariants_(str.slice(0, i) + m[3] + rest));
}
function ekPairVariants_(s) {
  var out = [s];
  for (var i = 0; i < s.length - 1; i++) {
    if (/^(יו|וי)$/.test(s[i] + s[i + 1]) || (i === s.length - 2 && /^(יה|הי)$/.test(s[i] + s[i + 1])))
      out.push(s.slice(0, i) + s[i] + s.slice(i + 2), s.slice(0, i) + s[i + 1] + s.slice(i + 2));
  }
  return out;
}
function ekMatches_(k, got) {
  return (k.a || []).some(function (a) {
    var want = ekLetters_(a);
    if (got === want) return true;
    return !!k.w && /^[ושהכלבמ]{1,2}$/.test(got.slice(0, got.length - want.length)) && got.slice(-want.length) === want;
  });
}
function ekFieldRight_(k, v) {
  v = String(v == null ? '' : v);
  if (!v) return false;
  if (k.s) return (k.a || []).indexOf(v) !== -1;
  return ekSlashVariants_(v).some(function (x) {
    var L = ekLetters_(x);
    return ekMatches_(k, L) || (!!k.r && ekPairVariants_(L).some(function (y) { return ekMatches_(k, y); }));
  });
}
function ekNormFree_(s) { return String(s || '').replace(/[֑-ׇ]/g, '').replace(/["'׳״()\-.,\s]/g, '').trim(); }
// לפי מפתח ותשובות: { correct, total } - בדיוק כמו BM_AUTOSCORE בדף
// שורש בשאלות "ca": מספיקות האותיות (בלי נקודות/מקפים), ולוכסן נבדק כשתי אפשרויות (פני/ה, קו/ים, י/ורד).
// בנחי ל"י/ה מתקבלים גם ה׳ וגם י׳ בסוף, ובאותיות ו/י (ע"ו/ע"י, פ"י/פ"ו) - שתיהן.
function ekRootAlt_(a, b) {
  if (a.length !== b.length) return false;
  for (var i = 0; i < a.length; i++) {
    if (a[i] === b[i]) continue;
    var p = a[i] + b[i];
    if ((p === 'וי' || p === 'יו') || ((p === 'הי' || p === 'יה') && i === a.length - 1)) continue;
    return false;
  }
  return true;
}
function ekRootLoose_(raw, v) {
  var want = ekLetters_(raw);
  if (!want) return false;
  return ekSlashVariants_(v).some(function (x) {
    var L = ekLetters_(x);
    return L === want || ekRootAlt_(L, want) || ekPairVariants_(L).some(function (y) { return y === want || ekRootAlt_(y, want); });
  });
}
function examKeyScore_(key, values) {
  values = values || {};
  var correct = 0, total = 0;
  Object.keys(key.mc || {}).forEach(function (gi) {
    total++;
    var v = values['mc:' + gi];
    if (v != null && v !== '' && (key.mc[gi] || []).indexOf(Number(v)) !== -1) correct++;
  });
  Object.keys(key.ca || {}).forEach(function (id) {
    total++;
    var raw = key.ca[id], got = ekNormFree_(values[id]);
    if (!got) return;
    var al = /-gzara$/.test(id) && key.al && key.al[raw] ? key.al[raw].map(ekNormFree_) : null;
    var ok = al ? al.indexOf(got) !== -1 : ekNormFree_(raw) === got;
    if (!ok && /-shoresh$/.test(id)) ok = ekRootLoose_(raw, values[id]);   // שורש: פני/ה, עלי, קו/ים, י/ורד
    if (ok) correct++;
  });
  Object.keys(key.f || {}).forEach(function (id) {
    total++;
    if (ekFieldRight_(key.f[id], values[id])) correct++;
  });
  return total ? { correct: correct, total: total } : null;
}
function serverScore_(answers) {
  try {
    if (!answers || !answers.page || !answers.values) return null;
    var key = examKeyGet_(String(answers.page));
    return key ? examKeyScore_(key, answers.values) : null;
  } catch (e) { return null; }
}

// ---------- בדיקה אוטומטית ----------
// auto_<מזהה הקובץ> = {c: נכונות, t: מתוך}. נשלח מהאתר יחד עם ההגשה.
function autoScore_(a) {
  if (!a) return null;
  var c = Math.floor(Number(a.correct)), t = Math.floor(Number(a.total));
  if (!(t > 0 && t <= 1000 && c >= 0 && c <= t)) return null;
  return { c: c, t: t };
}
// בדיקה מחדש מלוח ההגשות (index.html): הדף בודק שוב את התשובות השמורות ומעדכן את הבדיקה האוטומטית.
// הציון שהמורה כבר אישר (grade_) לא משתנה.
function setAuto_(fileId, correct, total) {
  if (!/^[\w-]{10,}$/.test(String(fileId || ''))) return { ok: false, error: 'מזהה קובץ לא תקין' };
  var a = autoScore_({ correct: correct, total: total });
  if (!a) return { ok: false, error: 'תוצאת בדיקה לא תקינה' };
  PropertiesService.getScriptProperties().setProperty('auto_' + fileId, JSON.stringify(a));
  return { ok: true, auto: a };
}
function autoMap_(props) {
  props = props || PropertiesService.getScriptProperties().getProperties();
  var map = {};
  Object.keys(props).forEach(function (k) {
    if (k.indexOf('auto_') !== 0) return;
    try { map[k.slice(5)] = JSON.parse(props[k]); } catch (e) {}
  });
  return map;
}

// ---------- הסתרת עבודה מהלוח ----------
// hid_<מזהה הקובץ> = 1. הקובץ עצמו לא נמחק מהדרייב, ואפשר להחזיר אותו ללוח.
function hiddenMap_(props) {
  props = props || PropertiesService.getScriptProperties().getProperties();
  var map = {};
  Object.keys(props).forEach(function (k) { if (k.indexOf('hid_') === 0) map[k.slice(4)] = true; });
  return map;
}
function setHiddenUnlocked_(fileId, hidden) {
  if (!/^[\w-]{10,}$/.test(String(fileId || ''))) return { ok: false, error: 'מזהה קובץ לא תקין' };
  var props = PropertiesService.getScriptProperties();
  if (hidden) props.setProperty('hid_' + fileId, '1'); else props.deleteProperty('hid_' + fileId);
  return { ok: true, hidden: hidden };
}

// ---------- ציונים ----------
// נשמרים במאפייני הסקריפט, ליד הסימון "נבדק": grade_<מזהה הקובץ> = {g: ציון, c: הערה}
function gradeMap_(props) {
  props = props || PropertiesService.getScriptProperties().getProperties();
  var map = {};
  Object.keys(props).forEach(function (k) {
    if (k.indexOf('grade_') !== 0) return;
    try { map[k.slice(6)] = JSON.parse(props[k]); } catch (e) { /* ערך פגום - מדלגים */ }
  });
  return map;
}

// publishFb: true - המשוב המפורט (fb_<מזהה>.json) נחשף לתלמיד; false - מוסתר; בלי - לא משתנה
// redo: true - המורה מבקש מהתלמיד לתקן ולשלוח שוב (redo_<מזהה> = 1); false - בלי בקשה; בלי - לא משתנה
function setGradeUnlocked_(fileId, grade, comment, publishFb, redo) {
  if (!/^[\w-]{10,}$/.test(String(fileId || ''))) return { ok: false, error: 'מזהה קובץ לא תקין' };
  var g = String(grade == null ? '' : grade).trim();
  var c = clean_(comment).slice(0, 300);
  if (g !== '' && !/^\d{1,3}$/.test(g)) return { ok: false, error: 'הציון צריך להיות מספר בין 0 ל-100' };
  if (g !== '' && Number(g) > 100) return { ok: false, error: 'הציון צריך להיות מספר בין 0 ל-100' };
  var props = PropertiesService.getScriptProperties();
  // Validate ordinary corrections before changing any grade or publication state.
  if (redo === true && !props.getProperty('auto_' + fileId) && !feedbackRead_(fileId)) {
    var savedAnswers = answersGet_(fileId).answers;
    if (!savedAnswers || !savedAnswers.page) return { ok: false, error: 'בהגשה הישנה הזאת לא נשמר קישור לדף העבודה. אי אפשר לפתוח אותה לתיקון אוטומטי.' };
    if (!c) return { ok: false, error: 'כתבו לתלמיד מה עליו לתקן.' };
  }
  if (g === '' && c === '') {
    props.deleteProperty('grade_' + fileId);       // מחיקת ציון
  } else {
    props.setProperty('grade_' + fileId, JSON.stringify({ g: g, c: c, t: Date.now() }));
    props.setProperty('chk_' + fileId, '1');       // עבודה עם ציון נחשבת "נבדקה"
  }
  if (publishFb === true) props.setProperty('fbpub_' + fileId, '1');
  if (publishFb === false) props.deleteProperty('fbpub_' + fileId);
  if (redo === true) props.setProperty('redo_' + fileId, '1');
  if (redo === false) props.deleteProperty('redo_' + fileId);
  return { ok: true, grade: g, comment: c, fbPublished: props.getProperty('fbpub_' + fileId) === '1',
           redo: props.getProperty('redo_' + fileId) === '1' };
}

// רישום הציונים שהבדיקה עם Claude הציעה (fb_<מזהה>.json) כציון בלוח ההגשות - לכמה עבודות בבת אחת.
// רק לעבודות שעוד אין להן ציון. המשוב לא נשלח לתלמיד (את זה עושים ב"📨 שליחה").
function acceptSuggestedUnlocked_(ids) {
  ids = (ids || []).map(String).filter(function (id) { return /^[\w-]{10,}$/.test(id); }).slice(0, 300);
  var props = PropertiesService.getScriptProperties();
  var all = props.getProperties();
  var fbs = feedbackIndex_(all, true), grades = gradeMap_(all);
  var done = {};
  ids.forEach(function (id) {
    var g = fbs.g[id];
    if (!batchReviewCheck_(feedbackRead_(id)).ready) return;
    if (g == null || g === '' || (grades[id] && grades[id].g !== '')) return;
    props.setProperty('grade_' + id, JSON.stringify({ g: String(g), c: (grades[id] && grades[id].c) || '', t: Date.now() }));
    props.setProperty('chk_' + id, '1');
    done[id] = String(g);
  });
  return { ok: true, grades: done, n: Object.keys(done).length };
}

// ---------- משוב מפורט לתלמיד ----------
// המשוב (ציון מוצע, סיכום והסבר לכל שאלה) נשמר כקובץ טקסט ב-Drive בשם fb_<מזהה העבודה>.json.
// התלמיד רואה אותו רק אחרי שהמורה אישר בלוח ההגשות (fbpub_<מזהה> = 1), עם הציון שהמורה שמר.
// התלמיד ניגש לפי מזהה העבודה - הוא נשמר רק במכשיר שממנו נשלחה העבודה, או בקישור שהמורה שולח.
function feedbackFile_(id) {
  if (!/^[\w-]{10,}$/.test(String(id || ''))) return null;
  var it = DriveApp.getFilesByName('fb_' + id + '.json');
  while (it.hasNext()) { var f = it.next(); if (!f.isTrashed()) return f; }
  return null;
}
function feedbackRead_(id) {
  var f = feedbackFile_(id);
  if (!f) return null;
  try {
    var fb = JSON.parse(f.getBlob().getDataAsString('UTF-8'));
    return (fb && fb.fileId === id) ? fb : null;
  } catch (e) { return null; }
}
// אילו עבודות יש להן משוב: { st: { מזהה: 'draft' | 'pub' }, g: { מזהה: ציון מוצע } }
// הציון המוצע נשמר בתיאור הקובץ ("grade=73"), כדי לא לפתוח כל קובץ בכל טעינה של הלוח.
// קובץ בלי תיאור נקרא פעם אחת, והציון נכתב לתיאור שלו.
function feedbackGradeOf_(f) {
  var m = /^grade=(\d{0,3})/.exec(f.getDescription() || '');
  if (m) return m[1];
  var g = '';
  try {
    var fb = JSON.parse(f.getBlob().getDataAsString('UTF-8'));
    if (fb && fb.grade != null && /^\d{1,3}$/.test(String(fb.grade))) g = String(fb.grade);
  } catch (e) {}
  try { f.setDescription('grade=' + g); } catch (e) {}   // "grade=" ריק = אין ציון מוצע
  return g;
}
function feedbackIndex_(props, fresh) {
  props = props || PropertiesService.getScriptProperties().getProperties();
  var cache = CacheService.getScriptCache();
  var list = null;
  if (!fresh) { try { list = JSON.parse(cache.get('fb_idx2') || 'null'); } catch (e) { list = null; } }
  if (!list) {   // חיפוש ב-Drive - פעם בשתי דקות לכל היותר
    list = [];
    var it = DriveApp.searchFiles("title contains 'fb_' and trashed = false");
    while (it.hasNext()) {
      var f = it.next();
      var m = /^fb_([\w-]{10,})\.json$/.exec(f.getName());
      if (m) list.push([m[1], feedbackGradeOf_(f)]);
    }
    try { cache.put('fb_idx2', JSON.stringify(list), 120); } catch (e) {}
  }
  var out = { st: {}, g: {} };
  list.forEach(function (x) {
    out.st[x[0]] = props['fbpub_' + x[0]] === '1' ? 'pub' : 'draft';
    if (x[1] !== '') out.g[x[0]] = x[1];
  });
  return out;
}
function feedbackTeacher_(id) {
  var fb = feedbackRead_(String(id || ''));
  if (!fb) return { ok: false, error: 'אין משוב לעבודה הזאת' };
  return { ok: true, feedback: fb, published: PropertiesService.getScriptProperties().getProperty('fbpub_' + id) === '1' };
}
// עריכת המשוב המפורט ע"י המורה: הסיכום, ההסבר לכל שאלה והסימון (✅/🟡/❌).
// רק טקסטים וסימונים של שאלות שכבר קיימות במשוב - לא מוסיפים ולא מוחקים שאלות, והציון נשמר בנפרד (setGrade).
function feedbackEdit_(id, summary, items) {
  id = String(id || '');
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) return { ok: false, error: 'מתבצעת שמירה אחרת. נסו שוב' };
  try {
    var f = feedbackFile_(id), fb = feedbackRead_(id);
    if (!f || !fb) return { ok: false, error: 'אין משוב לעבודה הזאת' };
    if (summary != null) fb.summary = String(summary).replace(/\r/g, '').trim().slice(0, 1500);
    if (Array.isArray(items)) {
      var byId = {};
      items.slice(0, 80).forEach(function (x) { if (x && typeof x.id === 'string') byId[x.id] = x; });
      (fb.items || []).forEach(function (x) {
        var e = x && byId[String(x.id || '')];
        if (!e) return;
        if (typeof e.text === 'string' && e.text.trim()) x.text = e.text.replace(/\r/g, '').trim().slice(0, 2000);
        if (['full', 'partial', 'miss'].indexOf(e.s) !== -1) x.s = e.s;
      });
    }
    fb.editedAt = Date.now();
    f.setContent(JSON.stringify(fb));
    return { ok: true, feedback: fb };
  } finally { lock.releaseLock(); }
}
function feedbackPublic_(id) {
  id = String(id || '');
  if (!/^[\w-]{10,}$/.test(id)) return { ok: false, error: 'קישור לא תקין' };
  if (PropertiesService.getScriptProperties().getProperty('fbpub_' + id) !== '1') return { ok: true, feedback: null };
  var props = PropertiesService.getScriptProperties();
  var fb = feedbackRead_(id) || autoFeedback_(id, props) || ordinaryFeedback_(id, props);
  if (!fb) return { ok: true, feedback: null };
  var g = gradeMap_()[id];
  var redo = props.getProperty('redo_' + id) === '1', redoSent = !!props.getProperty('redone_' + id);
  // המורה ביקש תיקון: התשובות ששלח התלמיד חוזרות לדף - כדי שיוכל לתקן מכל מכשיר (גם אם המבחן נשלח לבד בסוף הזמן)
  var ans = null;
  if (redo && !redoSent) {
    try { var a = answersGet_(id).answers; if (a && a.values) ans = { page: a.page, values: a.values }; } catch (e) {}
  }
  return { ok: true, feedback: {
    student: fb.student || '', assignment: fb.assignment || '', page: fb.page || '', sent: fb.sent || '',
    redo: redo, redoSent: redoSent, answers: ans,
    grade: g && g.g !== '' ? g.g : (fb.grade == null ? '' : String(fb.grade)),
    comment: g ? g.c : '',
    summary: fb.summary || '',
    auto: !!fb.auto, ordinary: !!fb.ordinary,
    items: (fb.items || []).slice(0, 60).map(function (x) {
      return { id: String(x.id || ''), n: x.n, q: String(x.q || ''), s: String(x.s || ''), text: String(x.text || '') };
    })
  } };
}

// עבודה שנבדקה אוטומטית (auto_<מזהה>, למשל יחידות הגזרות בעברית) ואין לה משוב מפורט:
// התלמיד מקבל את הציון, ההערה ובקשת התיקון, ובדף העבודה עצמו מסומנים לו ❌ הסעיפים השגויים
// (assets/feedback.js בודק לפי התשובות השמורות בדף - בלי לחשוף את התשובות הנכונות).
function ordinaryFeedback_(id, props) {
  if (props.getProperty('redo_' + id) !== '1') return null;
  var a = answersGet_(id).answers;
  if (!a || !a.page) return null;
  return { student: a.student || '', assignment: a.task || '', page: a.page,
    sent: '', summary: '', items: [], ordinary: true };
}
function autoFeedback_(id, props) {
  if (!props.getProperty('auto_' + id)) return null;
  var task = '';
  try {
    var parts = DriveApp.getFileById(id).getName().replace(/\.[^.]+$/, '').split(' - ');
    if (parts.length >= 3) task = parts.slice(1, -1).join(' - ');
  } catch (e) { /* בלי שם המטלה - הדף יודע אותו לבד */ }
  return { student: '', assignment: task, page: '', sent: '', summary: '', items: [], auto: true };
}

// ---------- הודעה מהמורה ----------
function setAnnouncement_(text) {
  var t = clean_(text).slice(0, 300);
  var props = PropertiesService.getScriptProperties();
  if (!t) { props.deleteProperty('ANNOUNCEMENT'); return { ok: true, announcement: null }; }
  var a = { text: t, updated: Date.now() };
  props.setProperty('ANNOUNCEMENT', JSON.stringify(a));
  return { ok: true, announcement: a };
}

// ---------- לוח מבחנים ----------
// נשמר במאפייני הסקריפט (EXAMS). מבחן מופיע עד סוף יום המבחן, ואחר כך נמחק בשמירה הבאה.
var EXAMS_MAX = 40;
var EXAM_CLASSES = ['יא', 'יב', 'all'];
function examsUpcoming_() {
  var today = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd');
  var list = getJson_('EXAMS');
  return (Array.isArray(list) ? list : [])
    .filter(function (x) { return x && x.date >= today; })
    .sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
}
function examsWrite_(list) {
  PropertiesService.getScriptProperties().setProperty('EXAMS', JSON.stringify(list));
  return { ok: true, exams: list };
}
function examSave_(d) {
  var date = String(d.date || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { ok: false, error: 'חסר תאריך למבחן.' };
  if (date < Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd')) return { ok: false, error: 'התאריך כבר עבר.' };
  var title = clean_(d.title).slice(0, 120);
  if (!title) return { ok: false, error: 'כתבו על איזה חומר המבחן.' };
  var exam = {
    id: '',
    cls: EXAM_CLASSES.indexOf(d.cls) !== -1 ? d.cls : 'all',
    subject: clean_(d.subject).slice(0, 30),
    title: title,
    date: date,
    note: clean_(d.note).slice(0, 200)
  };
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var list = examsUpcoming_();
    var old = d.id ? list.filter(function (x) { return x.id === d.id; })[0] : null;
    exam.id = old ? old.id : Utilities.getUuid().slice(0, 8);
    list = list.filter(function (x) { return x.id !== exam.id; });
    if (list.length >= EXAMS_MAX) return { ok: false, error: 'יש כבר ' + EXAMS_MAX + ' מבחנים בלוח. מחקו מבחן לפני שמוסיפים חדש.' };
    list.push(exam);
    list.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
    return examsWrite_(list);
  } finally {
    lock.releaseLock();
  }
}
function examDelete_(id) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    return examsWrite_(examsUpcoming_().filter(function (x) { return x.id !== id; }));
  } finally {
    lock.releaseLock();
  }
}

// ---------- קוד לשיעור ----------
// כמה קודים יכולים להיות פעילים במקביל - כל מורה והקוד שלו, ולכל קוד דף, נעילה ובקרה משלו.
// נשמרים במאפיין LESSONS: { "4821": { code, url, label, created, monitor, cls, nav }, ... }.
// nav - הדף שהמורה שלח אליו את הכיתה (lessonNav_).
// קוד שעברו עליו LESSON_HOURS שעות נמחק לבד.
// keep - ״קוד קבוע״: לא פג אחרי LESSON_HOURS, נשאר עד שהמורה מבטל אותו. התוקף שנמסר לדפדפן מתחדש כל פעם (30 יום קדימה).
function lessonAlive_(l) { return !!(l && l.code && (l.keep || Date.now() - l.created < LESSON_HOURS * 3600 * 1000)); }
function lessonUntil_(l) { return l.keep ? Date.now() + 30 * 24 * 3600 * 1000 : l.created + LESSON_HOURS * 3600 * 1000; }
function lessons_() {
  var all = getJson_('LESSONS') || {};
  var old = getJson_('LESSON');   // קוד מהגרסה הקודמת, שבה היה רק קוד אחד
  if (old && old.code && !all[old.code]) all[old.code] = old;
  var out = {};
  Object.keys(all).forEach(function (c) { if (lessonAlive_(all[c])) out[c] = all[c]; });
  return out;
}
function saveLessons_(all) {
  var props = PropertiesService.getScriptProperties();
  props.setProperty('LESSONS', JSON.stringify(all));
  props.deleteProperty('LESSON');
}
function lessonsList_() {
  var all = lessons_();
  return Object.keys(all).map(function (c) {
    var l = all[c];
    return { code: l.code, url: l.url, label: l.label, monitor: !!l.monitor, cls: l.cls || '', created: l.created, until: lessonUntil_(l),
             exam: l.exam || null, keep: !!l.keep };
  }).sort(function (a, b) { return b.created - a.created; });
}

// דף מבחן (לפי שם הקובץ) - תמיד במצב מבחן המחמיר: עם בקרה ועם שעות
function isExamPage_(url) {
  var f = String(url || '').split('#')[0];
  return /(^|-)(exam|final-test)(-|\.)/.test(f) && !/-answers\.html$/.test(f);
}
function createLesson_(url, label, monitor, cls, exam, practice, keep) {
  url = String(url || '').trim();
  if (!/^[\w.-]+\.html(#[\w-]+)?$/.test(url)) return { ok: false, error: 'כתובת עמוד לא תקינה' };
  cls = normClass_(cls);
  // practice - המורה ביקש במפורש לפתוח דף מבחן כשיעור רגיל (תרגול / חזרה): בלי שעות, בלי נעילה ובלי חובת בקרה
  if (isExamPage_(url) && practice === true) exam = null;
  if (isExamPage_(url) && practice !== true) {
    if (!monitor) return { ok: false, error: 'מבחן נפתח תמיד עם בקרה - בחרו כיתה (י"א או י"ב)' };
    // לא נבחרו שעות - המבחן נפתח עכשיו ונסגר בעוד שעתיים (מצב מבחן מחמיר תמיד)
    if (!exam) { var n0 = Date.now(); exam = { s: n0, e: n0 + 2 * 3600 * 1000 }; }
  }
  if (monitor && MONITOR_CLASSES.indexOf(cls) < 0) return { ok: false, error: 'בקרת שיעור אפשרית רק לכיתה י"א או י"ב' };
  // מבחן עם שעות: פתיחה וסגירה (זמן מחשב, אלפיות שנייה). רק עם בקרה, ובתוך תוקף הקוד.
  var ex = null;
  if (exam) {
    var es = Number(exam.s), ee = Number(exam.e), nowMs = Date.now();
    if (!monitor) return { ok: false, error: 'מבחן עם שעות אפשרי רק עם בקרת שיעור - בחרו כיתה' };
    if (!(es > 0 && ee > es)) return { ok: false, error: 'שעת הסיום צריכה להיות אחרי שעת ההתחלה' };
    if (ee <= nowMs) return { ok: false, error: 'שעת הסיום כבר עברה' };
    if (ee - es > 6 * 3600 * 1000) return { ok: false, error: 'מבחן יכול להימשך עד 6 שעות' };
    if (ee > nowMs + (LESSON_HOURS - 1) * 3600 * 1000) return { ok: false, error: 'יוצרים את הקוד ביום המבחן - עד ' + (LESSON_HOURS - 1) + ' שעות לפני הסיום' };
    ex = { s: es, e: ee };
  }
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var all = lessons_();
    var code;
    do { code = String(Math.floor(1000 + Math.random() * 9000)); } while (all[code]);
    var lesson = { code: code, url: url, label: clean_(label).slice(0, 120), created: Date.now(),
                   monitor: !!monitor, cls: monitor ? cls : '' };
    if (ex) lesson.exam = ex;
    else if (keep) lesson.keep = true;   // מבחן עם שעות לא יכול להיות קוד קבוע
    all[code] = lesson;
    saveLessons_(all);
    return { ok: true, code: code, url: url, label: lesson.label, monitor: lesson.monitor, until: lessonUntil_(lesson), exam: ex, keep: !!lesson.keep };
  } finally {
    lock.releaseLock();
  }
}

// "שליחת הכיתה לדף": המורה בוחר דף, וכל תלמיד שנכנס עם הקוד (שיעור עם בקרה) עובר אליו לבד
// בדיווח הנוכחות הבא (presence_ מחזיר את nav). בלי url - מבטלים את השליחה.
// "העבר לכאן" מהר: עותק של השליחה במטמון, שהתלמידים בודקים כל 4 שניות (navPeek_) - בלי נעילה ובלי תור,
// בנוסף לדיווח הנוכחות הרגיל (כל 15 שניות), שממשיך להחזיר את אותה שליחה.
function navCache_(code, nav) {
  try {
    var c = CacheService.getScriptCache();
    if (nav) c.put('nav_' + code, JSON.stringify(nav), 21600);
    else c.remove('nav_' + code);
  } catch (e) {}
}
function navPeek_(code) {
  code = String(code || '');
  if (!/^\w{1,12}$/.test(code)) return { ok: false };
  var v = CacheService.getScriptCache().get('nav_' + code);
  return { ok: true, nav: v ? JSON.parse(v) : null };
}

function lessonNav_(code, url, label) {
  url = String(url || '').trim();
  if (url && !/^[\w.-]+\.html(#[\w-]+)?$/.test(url)) return { ok: false, error: 'כתובת עמוד לא תקינה' };
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var all = lessons_();
    var l = all[String(code || '')];
    if (!l) return { ok: false, error: 'הקוד כבר לא פעיל' };
    if (!l.monitor) return { ok: false, error: 'שליחה לדף עובדת רק בשיעור עם בקרה' };
    if (url && isExamPage_(url) && !(l.exam && String(l.url || '').split('#')[0] === url.split('#')[0]))
      return { ok: false, error: 'למבחן פותחים קוד מבחן נפרד (מצב מבחן מחמיר) - אי אפשר להעביר אליו כיתה משיעור רגיל' };
    l.nav = url ? { id: String(Date.now()), url: url, label: clean_(label).slice(0, 120), at: Date.now() } : null;
    saveLessons_(all);
    navCache_(code, l.nav);
    return { ok: true, nav: l.nav };
  } finally {
    lock.releaseLock();
  }
}

// ״קוד קבוע״: מסמנים (או מבטלים סימון) קוד פעיל כך שלא יפוג אחרי LESSON_HOURS שעות.
// כשמבטלים את הסימון - הקוד ממשיך לפעול עד 12 שעות מעכשיו.
function keepLesson_(code, keep) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var all = lessons_(), l = all[String(code)];
    if (!l) return { ok: false, error: 'הקוד כבר לא פעיל' };
    if (keep && l.exam) return { ok: false, error: 'קוד של מבחן עם שעות לא יכול להיות קבוע' };
    if (keep) l.keep = true;
    else { delete l.keep; l.created = Date.now(); }
    saveLessons_(all);
    return { ok: true, code: l.code, keep: !!l.keep, until: lessonUntil_(l) };
  } finally {
    lock.releaseLock();
  }
}

// ביטול קוד אחד. בלי קוד (גרסה ישנה של האתר) - מבטלים את כל הקודים.
function clearLesson_(code) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  var ending = [];
  try {
    var all = lessons_();
    var gone = code ? [String(code)] : Object.keys(all);
    gone.forEach(function (c) { if (all[c] && all[c].monitor) ending.push(all[c]); });
    if (code) delete all[String(code)];
    else all = {};
    saveLessons_(all);
    gone.forEach(clearRoom_);   // הפעילות והלוח של השיעור שבוטל נסגרים איתו
    gone.forEach(function (c) { navCache_(c, null); });
  } finally {
    lock.releaseLock();
  }
  // סוף שיעור עם בקרה - שומרים את הדוח (אחרי שחרור הנעילה)
  ending.forEach(function (l) { try { saveReportFor_(l, true); } catch (e) {} });
  return { ok: true };
}

function findLesson_(code) {
  var l = lessons_()[String(code || '')];
  if (l) {
    return { ok: true, url: l.url, label: l.label, monitor: !!l.monitor, cls: l.cls || '', until: lessonUntil_(l),
             idLogin: !!(l.monitor && rosterCount_(l.cls)), exam: l.exam || null, now: Date.now() };
  }
  return { ok: false, error: 'הקוד לא נמצא' };
}

// דף שיש לו קוד פעיל נפתח רק למי שנכנס עם אחד הקודים של אותו דף. שאר הדפים פתוחים.
// הקוד עצמו לא נשלח לדף - רק אם הדף נעול או לא.
function lessonLock_(page, code) {
  var all = lessons_();
  page = String(page || '');
  var here = Object.keys(all).map(function (c) { return all[c]; })
    .filter(function (l) { return String(l.url || '').split('#')[0] === page; });
  // דף שהמורה שלח אליו את הכיתה - פתוח למי שנכנס עם הקוד של אותו שיעור
  var mine = all[String(code || '')];
  if (mine && mine.nav && String(mine.nav.url).split('#')[0] === page) return { ok: true, locked: false, lessonPage: page, until: lessonUntil_(mine) };
  if (!here.length) return { ok: true, locked: false, lessonPage: '' };
  var until = Math.max.apply(null, here.map(lessonUntil_));
  var locked = !here.some(function (l) { return l.code === String(code || ''); });
  return { ok: true, locked: locked, lessonPage: page, until: until };
}

// ---------- בקרת שיעור ----------
// כל דף באתר שנפתח בזמן שיעור עם בקרה מדווח: "in" (התלמיד בדף), "out" (יצא מהדף),
// "bye" (יצא ממצב שיעור). שומרים רק בזיכרון זמני (CacheService) - נמחק לבד אחרי 6 שעות.
function monitoredLesson_(code) {
  var l = lessons_()[String(code || '')];
  return (l && l.monitor) ? l : null;
}

function graceMs_(reason, exam) {
  if (exam) return 0;   // במבחן כל יציאה נספרת, גם קצרה
  return (reason === 'blur' ? BLUR_GRACE_SEC : AWAY_GRACE_SEC) * 1000;
}

function presence_(d) {
  var l = monitoredLesson_(d.code);
  if (!l) return { ok: false, ended: true };
  var sid = String(d.sid || '').replace(/[^\w-]/g, '').slice(0, 40);
  if (!sid) return { ok: false, error: 'חסר מזהה' };
  var name = clean_(d.name).slice(0, 60);
  var isT = !!d.tok && d.tok === teacherTok_(l.code);   // כניסת מורה לבדיקה
  if (isT) name = TEACHER_TEST_NAME;
  // כשיש רשימת כיתה - נכנסים רק דרך תעודת זהות, והשם מגיע מן הרשימה (אי אפשר להקליד שם אחר)
  var idOk = !!rosterCount_(l.cls) && d.tok === rosterToken_(l.code, name);
  if (rosterCount_(l.cls) && !idOk && !isT) return { ok: false, needId: true };
  var page = String(d.page || '').slice(0, 80);
  if (!/^[\w.-]+\.html$/.test(page)) page = '';
  var state = d.state === 'out' ? 'out' : (d.state === 'bye' ? 'bye' : (d.state === 'paste' ? 'paste' : (d.state === 'exout' ? 'exout' : 'in')));
  // blur = חלון/אפליקציה אחרת כשהדף עדיין גלוי; split = מסך מפוצל (הדף נהיה צר/נמוך הרבה יותר מהמסך)
  var reason = (d.reason === 'blur' || d.reason === 'split' || d.reason === 'fs' || d.reason === 'tab') ? d.reason : 'hidden';   // fs = יצא ממסך מלא (מבחן), tab = פתח את המבחן בחלון נוסף
  var t = Number(d.t) || Date.now();

  var lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) return { ok: false, busy: true };
  try {
    var cache = CacheService.getScriptCache();
    var key = 'pres_' + l.code;
    var all = {};
    try { all = JSON.parse(cache.get(key) || '{}'); } catch (e) { all = {}; }
    var now = Date.now();
    var isNew = !all[sid];
    if (isNew && name && !isT) {
      // שם שכבר מחובר לשיעור ממכשיר אחר - לא נכנסים בו. מי שמחובר בשם הזה רואה אצל המורה "ניסו להיכנס בשם הזה".
      var nk = nameKey_(name);
      var twin = Object.keys(all).filter(function (k) {
        var o = all[k];
        return nameKey_(o.name) === nk && (o.kicked || (o.state !== 'bye' && now - (o.last || 0) < GONE_AFTER_SEC * 1000));
      })[0];
      if (twin) {
        var o = all[twin];
        if (o.kicked) return { ok: false, kicked: true };   // שם שהמורה הוציא מהשיעור - גם ממכשיר אחר לא נכנסים בו
        o.dups = (o.dups || 0) + 1;
        if (!o.ev) o.ev = [];
        o.ev.push({ k: 'dup', at: now });
        if (o.ev.length > PRES_LOG_MAX) o.ev = o.ev.slice(-PRES_LOG_MAX);
        cache.put(key, JSON.stringify(all), 21600);
        return { ok: false, nameTaken: true };
      }
    }
    var p = all[sid] || { name: name, leaves: 0, state: 'in', outSince: 0, t: 0, outTotal: 0, pastes: 0, ev: [] };
    if (p.kicked) return { ok: false, kicked: true };   // המורה הוציא את התלמיד מהשיעור
    if (!p.ev) p.ev = [];
    if (t < (p.t || 0)) return { ok: true, leaves: p.leaves };   // דיווח ישן שהגיע מאוחר - מתעלמים
    p.t = t;
    if (name && (!p.name || idOk || isT)) p.name = name;   // השם נקבע בכניסה הראשונה (או מרשימת הכיתה) - אי אפשר להחליף אותו באמצע השיעור
    if (isT) p.teacher = true;
    // מה התלמיד עושה בדף: משימה, כמה תשובות כתב, ומתי כתב לאחרונה (assets/lesson-mode.js)
    var w = d.work;
    if (w && typeof w === 'object') {
      var num = function (v, max) { v = Math.round(Number(v) || 0); return Math.max(0, Math.min(max, v)); };
      p.task = num(w.task, 999); p.tasks = num(w.tasks, 999); p.taskName = clean_(w.name).slice(0, 60);
      p.ans = num(w.ans, 999); p.fields = num(w.fields, 999);
      p.actAt = now - num(w.idle, 86400) * 1000;
    }
    // ✋ בקשת עזרה: המזהה מגיע מהתלמיד. אחרי "טיפלתי" של המורה (helpAck) - אותה בקשה לא עולה שוב
    var hid = String(d.helpId || '').replace(/[^\w]/g, '').slice(0, 20);
    if (hid && hid !== p.helpAck) {
      if (hid !== p.helpId) { p.help = now; p.helpId = hid; p.ev.push({ k: 'help', at: now }); }
    } else if (!hid && p.help) {
      p.help = 0; p.helpId = ''; p.ev.push({ k: 'helpOff', at: now });
    }
    if (page && page !== p.page && !isNew) p.ev.push({ k: 'page', at: now, page: page });
    if (page) p.page = page;
    if (isNew) p.ev.push({ k: 'join', at: now, page: page });
    if (state === 'paste') {
      // הדבקת טקסט בתיבת תשובה - לא משנה את המצב, רק נרשם
      p.pastes = (p.pastes || 0) + 1;
      p.ev.push({ k: 'paste', at: now, len: Math.max(0, Math.min(100000, Number(d.len) || 0)), page: page });
    } else if (state === 'exout') {
      // מבחן מחמיר: התלמיד הוצא מהמבחן אוטומטית (יציאה / חלון נוסף / העתק-הדבק) - המבחן נשלח וננעל
      p.exouts = (p.exouts || 0) + 1;
      p.ev.push({ k: 'exout', at: now, why: String(d.why || '').replace(/[^\w]/g, '').slice(0, 12) });
    } else if (state === 'out') {
      if (p.state !== 'out') { p.state = 'out'; p.outSince = now; p.outReason = reason; }
    } else if (state === 'in') {
      if (p.state === 'out') {
        var away = now - p.outSince;
        if (away > graceMs_(p.outReason, !!l.exam)) {
          p.leaves++;
          p.outTotal = (p.outTotal || 0) + Math.round(away / 1000);
          p.ev.push({ k: 'out', at: p.outSince, back: now, sec: Math.round(away / 1000), why: p.outReason || 'hidden' });
        }
      } else if (p.state === 'bye') {
        p.ev.push({ k: 'join', at: now, page: page });
      }
      p.state = 'in';
      p.outSince = 0;
    } else {
      p.state = 'bye';
      p.ev.push({ k: 'bye', at: now });
    }
    if (p.ev.length > PRES_LOG_MAX) p.ev = p.ev.slice(-PRES_LOG_MAX);
    p.last = now;
    all[sid] = p;
    cache.put(key, JSON.stringify(all), 21600);
    // נוכחות אוטומטית: תלמיד שנכנס עם תעודת זהות - נרשם (שם בלבד) באיזו שעה במערכת הוא היה בשיעור
    if (idOk && !isT && state !== 'bye' && l.cls && p.name) attJoinMark_(l.cls, p.name, now);
    var leaves = p.leaves, helpAck = p.helpAck || '';
  } finally {
    lock.releaseLock();
  }
  // מחוץ לנעילה - כדי שדיווחים של תלמידים אחרים לא יחכו
  var act = actFor_(l.code, true);
  var th = chatAll_(l.code)[sid];
  return { ok: true, leaves: leaves, helpAck: helpAck, act: (act && act.open) ? { id: act.id, prompt: act.prompt } : null,
           nav: l.nav ? { id: l.nav.id, url: l.nav.url, label: l.nav.label } : null, exam: l.exam || null, now: Date.now(),
           chatT: th ? th.m.filter(function (x) { return x.f === 't'; }).length : 0 };   // כמה תשובות של המורה יש בצ'אט
}

// ---------- מבחן עם שעות ----------
// התלמיד שולח כל חצי דקה טיוטה: בדיוק מה שהיה נשלח למורה בלחיצה על "שלחו למורה" (קובץ התשובות).
// הטיוטה נשמרת בזיכרון זמני (CacheService, 6 שעות). בסוף הזמן התלמיד שולח טיוטה אחרונה (final) והיא נשמרת
// כהגשה. מי שסגר את הדף - אחרי EXAM_COLLECT_AFTER_SEC שניות מהסיום, הטיוטה האחרונה שלו נשלחת לבד
// (בכל רענון של "שיעור חי" אצל המורה, או בלחיצה על "איסוף"). מי שכבר שלח בעצמו - לא נשלח שוב.
var EXAM_COLLECT_AFTER_SEC = 90;
var EXAM_DRAFT_MAX = 95000;   // תווים - מגבלת הזיכרון הזמני היא 100KB לערך
function examIndex_(code) {
  try { return JSON.parse(CacheService.getScriptCache().get('exi_' + code) || '{}') || {}; } catch (e) { return {}; }
}
function examIndexPut_(code, ix) { CacheService.getScriptCache().put('exi_' + code, JSON.stringify(ix), 21600); }
function examWho_(l, sid) {
  var all = {};
  try { all = JSON.parse(CacheService.getScriptCache().get('pres_' + l.code) || '{}') || {}; } catch (e) { all = {}; }
  return all[sid] || null;
}
function examDraft_(d) {
  var l = monitoredLesson_(d.code);
  if (!l || !l.exam) return { ok: false, error: 'אין מבחן פעיל בקוד הזה' };
  var sid = String(d.sid || '').replace(/[^\w-]/g, '').slice(0, 40);
  var p = sid ? examWho_(l, sid) : null;
  if (!p) return { ok: false, error: 'לא נמצאת בשיעור הזה' };
  if (p.kicked) return { ok: false, kicked: true };
  var now = Date.now();
  if (now < l.exam.s - 60000) return { ok: false, error: 'המבחן עוד לא התחיל' };
  var x = d.p || {};
  var f = String(x.fileBase64 || '');
  if (!f) return { ok: false, error: 'חסר קובץ' };
  if (f.length > EXAM_DRAFT_MAX) return { ok: false, error: 'הטיוטה גדולה מדי' };
  var draft = { n: p.name || clean_(x.studentName), c: clean_(x.studentClass), sec: clean_(x.section), a: clean_(x.assignment).slice(0, 200),
                fn: clean_(x.fileName).slice(0, 200), m: x.fileMimeType === 'application/pdf' ? 'application/pdf' : 'text/html',
                f: f, sc: x.autoScore || null, t: now, teacher: !!p.teacher };
  var str = JSON.stringify(draft);
  if (x.answers && str.length < EXAM_DRAFT_MAX) {
    var withAns = JSON.stringify(x.answers);
    if (str.length + withAns.length < EXAM_DRAFT_MAX) draft.ans = x.answers;
  }
  var cache = CacheService.getScriptCache();
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(8000)) return { ok: false, busy: true };
  try {
    var ix = examIndex_(l.code);
    var r = ix[sid] || {};
    if (r.sent && !d.final) return { ok: true, sent: r.sent };   // כבר נשלח - לא מעדכנים
    cache.put('exd_' + l.code + '_' + sid, JSON.stringify(draft), 21600);
    r.t = now; r.n = draft.n;
    ix[sid] = r;
    examIndexPut_(l.code, ix);
  } finally {
    lock.releaseLock();
  }
  if (d.final && d.forced) examKickMail_(l, sid, p, String(d.forced));
  if (d.final || now > l.exam.e) return examSubmitOne_(l, sid, 'auto');
  return { ok: true };
}
// מבחן מחמיר: מייל למורה כשתלמיד הוצא מהמבחן אוטומטית (פעם אחת לכל תלמיד במבחן)
var EXAM_KICK_WHY = { away: 'יצא מחלון המבחן (חלון או לשונית אחרים)', fs: 'יצא ממסך מלא', split: 'הקטין את החלון / פיצל מסך',
                      tab: 'פתח את המבחן בחלון נוסף', copy: 'ניסה להעתיק', paste: 'ניסה להדביק', inject: 'ניסה להכניס טקסט מוכן' };
function examKickMail_(l, sid, p, why) {
  var cache = CacheService.getScriptCache(), k = 'exk_' + l.code + '_' + sid;
  if (cache.get(k)) return;
  cache.put(k, '1', 21600);
  if (typeof NOTIFY_BY_EMAIL !== 'undefined' && !NOTIFY_BY_EMAIL) return;
  try {
    var w = EXAM_KICK_WHY[why] || 'יציאה מהמבחן';
    MailApp.sendEmail({
      to: Session.getEffectiveUser().getEmail(),
      subject: '⛔ הוצא מהמבחן: ' + (p.name || '') + ' - ' + w,
      body: 'תלמיד: ' + (p.name || '') + '\nסיבה: ' + w + '\nשעה: ' + Utilities.formatDate(new Date(), 'Asia/Jerusalem', 'HH:mm:ss') +
            '\nמבחן: ' + (l.label || '') + ' (קוד ' + l.code + ')\n\nהמבחן נשלח אוטומטית כמו שהיה באותו רגע, וננעל אצל התלמיד.'
    });
  } catch (e) { /* המבחן נשלח גם אם המייל נכשל */ }
}
// שמירת הטיוטה של תלמיד אחד כהגשה (פעם אחת בלבד)
function examSubmitOne_(l, sid, how) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(8000)) return { ok: false, busy: true };
  var draft;
  try {
    var ix = examIndex_(l.code), r = ix[sid];
    if (!r) return { ok: false, error: 'אין טיוטה' };
    if (r.sent) return { ok: true, sent: r.sent, already: true, fileId: r.fid || '' };
    if (r.sending && Date.now() - r.sending < 120000) return { ok: true, sending: true };
    try { draft = JSON.parse(CacheService.getScriptCache().get('exd_' + l.code + '_' + sid) || 'null'); } catch (e) { draft = null; }
    if (!draft) return { ok: false, error: 'הטיוטה לא נמצאה' };
    r.sending = Date.now();
    ix[sid] = r;
    examIndexPut_(l.code, ix);
  } finally {
    lock.releaseLock();
  }
  var res;
  if (draft.teacher) res = { ok: true, test: true };   // כניסת מורה לבדיקה - לא נשמרת הגשה
  else {
    var cls = normClass_(draft.c) || l.cls;
    res = saveSubmission_({
      studentName: draft.n, studentClass: cls, section: draft.sec || (cls === 'יא' ? EXAM_DEFAULT_SECTION : ''),
      assignment: draft.a, notes: how === 'auto' ? 'נשלח אוטומטית בסוף זמן המבחן' : '',
      fileName: draft.fn, fileMimeType: draft.m, fileBase64: draft.f, autoScore: draft.sc, answers: draft.ans || null
    });
  }
  var lock2 = LockService.getScriptLock();
  lock2.waitLock(10000);
  try {
    var ix2 = examIndex_(l.code), r2 = ix2[sid] || {};
    r2.sending = 0;
    if (res && res.ok) { r2.sent = how; if (res.fileId) r2.fid = String(res.fileId); }
    ix2[sid] = r2;
    examIndexPut_(l.code, ix2);
  } finally {
    lock2.releaseLock();
  }
  // fileId - כדי שהדף יזכור את ההגשה ויציג בה את המשוב ואת הבקשה לתיקון (assets/feedback.js)
  return res && res.ok ? { ok: true, sent: how, test: !!res.test, fileId: res.fileId || '' } : (res || { ok: false });
}
// התלמיד שלח בעצמו ("שלחו למורה") - כדי שהטיוטה לא תישלח שוב בסוף
function examSent_(code, sid) {
  var l = monitoredLesson_(code);
  sid = String(sid || '').replace(/[^\w-]/g, '').slice(0, 40);
  if (!l || !l.exam || !sid || !examWho_(l, sid)) return { ok: false };
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(8000)) return { ok: false, busy: true };
  try {
    var ix = examIndex_(l.code), r = ix[sid] || {};
    r.sent = 'self'; r.t = Date.now();
    ix[sid] = r;
    examIndexPut_(l.code, ix);
  } finally {
    lock.releaseLock();
  }
  return { ok: true };
}
// המורה מחזיר תלמיד למבחן (אחרי שהוצא אוטומטית או שלח בטעות). רק בזמן שהמבחן פתוח.
// מה שכבר נשלח נשאר אצל המורה כהגשה ("ניסיון ראשון"). הדף של התלמיד בודק כל כמה שניות (examReopenCheck) ונפתח מחדש.
function examReopen_(code, sid) {
  var l = lessons_()[String(code || '')];
  if (!l || !l.exam) return { ok: false, error: 'אין מבחן בקוד הזה' };
  if (Date.now() >= l.exam.e) return { ok: false, error: 'זמן המבחן כבר נגמר, ולכן אי אפשר להחזיר אליו.' };
  sid = String(sid || '').replace(/[^\w-]/g, '').slice(0, 40);
  if (!sid || !examWho_(l, sid)) return { ok: false, error: 'התלמיד לא נמצא במבחן הזה' };
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(8000)) return { ok: false, error: 'השרת עמוס - נסו שוב בעוד רגע' };
  var ts = Date.now();
  try {
    var ix = examIndex_(l.code), r = ix[sid] || {};
    if (r.sent) r.prev = (r.prev || []).concat([{ sent: r.sent, fid: r.fid || '', at: ts }]).slice(-5);
    r.sent = ''; r.fid = ''; r.sending = 0; r.reopen = ts;
    ix[sid] = r;
    examIndexPut_(l.code, ix);
  } finally {
    lock.releaseLock();
  }
  CacheService.getScriptCache().remove('exk_' + l.code + '_' + sid);   // אם יוצא שוב - המורה יקבל שוב מייל
  return { ok: true, reopen: ts };
}
function examReopenCheck_(code, sid) {
  var l = monitoredLesson_(code);
  sid = String(sid || '').replace(/[^\w-]/g, '').slice(0, 40);
  if (!l || !l.exam || !sid) return { ok: true, reopen: 0 };
  var r = examIndex_(l.code)[sid];
  return { ok: true, reopen: (r && r.reopen) || 0, open: Date.now() < l.exam.e };
}
// אחרי הסיום: שליחת הטיוטות של מי שלא שלח (עד max תלמידים בכל קריאה)
function examCollect_(code, max) {
  var l = lessons_()[String(code || '')];
  if (!l || !l.exam) return { ok: false, error: 'אין מבחן בקוד הזה' };
  if (Date.now() < l.exam.e) return { ok: false, error: 'המבחן עדיין לא הסתיים' };
  var ix = examIndex_(l.code);
  var todo = Object.keys(ix).filter(function (k) { return !ix[k].sent && !(ix[k].sending && Date.now() - ix[k].sending < 120000); });
  var done = 0;
  todo.slice(0, max || 4).forEach(function (sid) {
    try { var r = examSubmitOne_(l, sid, 'auto'); if (r && r.ok && r.sent) done++; } catch (e) {}
  });
  return { ok: true, sent: done, left: Math.max(0, todo.length - done) };
}

// ---------- צ'אט פרטי בזמן שיעור ----------
// כל תלמיד בשיעור עם בקרה יכול לכתוב למורה. ההודעות של כל תלמיד נשמרות בנפרד, לפי המזהה הסודי
// שלו (sid - נוצר אקראית במכשיר שלו). תלמיד רואה רק את השיחה שלו; המורה רואה את כולן (presenceList_).
// נשמר בזיכרון זמני (CacheService) כמו הבקרה - נמחק לבד אחרי 6 שעות.
var CHAT_MAX_MSGS = 40, CHAT_MAX_LEN = 500;
function chatAll_(code) {
  try { return JSON.parse(CacheService.getScriptCache().get('chat_' + code) || '{}') || {}; } catch (e) { return {}; }
}
function chatSend_(code, sid, text, fromTeacher) {
  var l = monitoredLesson_(code);
  if (!l) return { ok: false, ended: true, error: 'השיעור כבר לא פעיל' };
  sid = String(sid || '').replace(/[^\w-]/g, '').slice(0, 40);
  text = String(text == null ? '' : text).replace(/\s+/g, ' ').trim().slice(0, CHAT_MAX_LEN);
  if (!sid || !text) return { ok: false, error: 'ההודעה ריקה' };
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(8000)) return { ok: false, busy: true, error: 'השרת עסוק. נסו שוב בעוד רגע.' };
  try {
    var cache = CacheService.getScriptCache();
    var pres = {};
    try { pres = JSON.parse(cache.get('pres_' + l.code) || '{}'); } catch (e) { pres = {}; }
    var p = pres[sid];
    if (!p) return { ok: false, error: 'התלמיד לא נמצא בשיעור' };
    if (p.kicked && !fromTeacher) return { ok: false, kicked: true };
    var all = chatAll_(l.code);
    var th = all[sid] || { name: p.name || '', m: [], u: 0 };
    th.name = p.name || th.name;
    th.m.push({ f: fromTeacher ? 't' : 's', x: text, at: Date.now() });
    if (th.m.length > CHAT_MAX_MSGS) th.m = th.m.slice(-CHAT_MAX_MSGS);
    th.u = fromTeacher ? 0 : (th.u || 0) + 1;   // כמה הודעות של התלמיד המורה עוד לא ראה
    all[sid] = th;
    cache.put('chat_' + l.code, JSON.stringify(all), 21600);
    return { ok: true, m: th.m };
  } finally {
    lock.releaseLock();
  }
}
function chatGet_(code, sid) {
  var l = monitoredLesson_(code);
  if (!l) return { ok: false, ended: true };
  sid = String(sid || '').replace(/[^\w-]/g, '').slice(0, 40);
  var th = sid ? chatAll_(l.code)[sid] : null;
  return { ok: true, m: th ? th.m : [] };
}
// התלמיד ראה את הודעות המורה (החלון פתוח לפניו): r = הזמן של הודעת המורה האחרונה שהוצגה לו.
// אצל המורה: הודעה שנשלחה עד הזמן הזה מסומנת "✓✓ נקרא".
function chatRead_(code, sid, at) {
  var l = monitoredLesson_(code);
  if (!l) return { ok: false, ended: true };
  sid = String(sid || '').replace(/[^\w-]/g, '').slice(0, 40);
  var t = Math.min(Number(at) || 0, Date.now());
  if (!sid || !t) return { ok: false };
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) return { ok: false, busy: true };
  try {
    var all = chatAll_(l.code), th = all[sid];
    if (th && t > (th.r || 0)) { th.r = t; CacheService.getScriptCache().put('chat_' + l.code, JSON.stringify(all), 21600); }
    return { ok: true };
  } finally {
    lock.releaseLock();
  }
}
// הודעה מהמורה לכל התלמידים שבשיעור עכשיו (לא למי שהוצא, ולא למורה שנכנס לבדיקה) - כל אחד מקבל אותה בצ'אט הפרטי שלו.
function chatBroadcast_(code, text) {
  var l = monitoredLesson_(code);
  if (!l) return { ok: false, error: 'השיעור כבר לא פעיל' };
  text = String(text == null ? '' : text).replace(/\s+/g, ' ').trim().slice(0, CHAT_MAX_LEN);
  if (!text) return { ok: false, error: 'ההודעה ריקה' };
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(8000)) return { ok: false, busy: true, error: 'השרת עסוק. נסו שוב בעוד רגע.' };
  try {
    var cache = CacheService.getScriptCache(), pres = {};
    try { pres = JSON.parse(cache.get('pres_' + l.code) || '{}'); } catch (e) { pres = {}; }
    var all = chatAll_(l.code), now = Date.now(), n = 0;
    Object.keys(pres).forEach(function (sid) {
      var p = pres[sid];
      if (!p || p.kicked || p.teacher || p.state === 'bye') return;
      var th = all[sid] || { name: p.name || '', m: [], u: 0 };
      th.name = p.name || th.name;
      th.m.push({ f: 't', x: text, at: now, all: 1 });
      if (th.m.length > CHAT_MAX_MSGS) th.m = th.m.slice(-CHAT_MAX_MSGS);
      all[sid] = th; n++;
    });
    if (!n) return { ok: false, error: 'אין כרגע תלמידים בשיעור.' };
    cache.put('chat_' + l.code, JSON.stringify(all), 21600);
    return { ok: true, sent: n };
  } finally {
    lock.releaseLock();
  }
}
function chatSeen_(code, sid) {
  var l = monitoredLesson_(code);
  if (!l) return { ok: false, error: 'השיעור כבר לא פעיל' };
  sid = String(sid || '').replace(/[^\w-]/g, '').slice(0, 40);
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(8000)) return { ok: false, error: 'השרת עסוק' };
  try {
    var all = chatAll_(l.code);
    if (all[sid] && all[sid].u) { all[sid].u = 0; CacheService.getScriptCache().put('chat_' + l.code, JSON.stringify(all), 21600); }
    return { ok: true };
  } finally {
    lock.releaseLock();
  }
}

// הוצאת תלמיד מהשיעור (או החזרה, undo). התלמיד רואה בדיווח הבא שהוצא, ומצב השיעור אצלו נסגר.
// גם כניסה מחדש באותו שם (מאותו מכשיר או ממכשיר אחר) נחסמת, עד שהמורה מחזיר אותו.
function kickStudent_(code, sid, undo) {
  var l = monitoredLesson_(code);
  if (!l) return { ok: false, error: 'השיעור כבר לא פעיל' };
  sid = String(sid || '').replace(/[^\w-]/g, '').slice(0, 40);
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(8000)) return { ok: false, error: 'השרת עסוק. נסו שוב בעוד רגע.' };
  try {
    var cache = CacheService.getScriptCache(), key = 'pres_' + l.code, all = {};
    try { all = JSON.parse(cache.get(key) || '{}'); } catch (e) { all = {}; }
    var p = all[sid];
    if (!p) return { ok: false, error: 'התלמיד לא נמצא בשיעור' };
    p.kicked = !undo;
    if (!p.ev) p.ev = [];
    p.ev.push({ k: undo ? 'unkick' : 'kick', at: Date.now() });
    if (p.ev.length > PRES_LOG_MAX) p.ev = p.ev.slice(-PRES_LOG_MAX);
    cache.put(key, JSON.stringify(all), 21600);
    return { ok: true, kicked: p.kicked, name: p.name || '' };
  } finally {
    lock.releaseLock();
  }
}

// המורה לחץ "טיפלתי" על בקשת עזרה (✋). התלמיד רואה בדיווח הבא שהמורה ראה, והבקשה יורדת.
function helpDone_(code, sid) {
  var l = monitoredLesson_(code);
  if (!l) return { ok: false, error: 'השיעור כבר לא פעיל' };
  sid = String(sid || '').replace(/[^\w-]/g, '').slice(0, 40);
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(8000)) return { ok: false, error: 'השרת עסוק. נסו שוב בעוד רגע.' };
  try {
    var cache = CacheService.getScriptCache(), key = 'pres_' + l.code, all = {};
    try { all = JSON.parse(cache.get(key) || '{}'); } catch (e) { all = {}; }
    var p = all[sid];
    if (!p) return { ok: false, error: 'התלמיד לא נמצא בשיעור' };
    if (p.help) {
      p.helpAck = p.helpId || ''; p.help = 0;
      if (!p.ev) p.ev = [];
      p.ev.push({ k: 'helpAck', at: Date.now() });
      if (p.ev.length > PRES_LOG_MAX) p.ev = p.ev.slice(-PRES_LOG_MAX);
      cache.put(key, JSON.stringify(all), 21600);
    }
    return { ok: true };
  } finally {
    lock.releaseLock();
  }
}

// code - איזה שיעור להציג. בלי קוד (או קוד שכבר לא פעיל) - השיעור עם הבקרה שנוצר אחרון.
// lessons - כל השיעורים הפעילים עם בקרה, כדי שהמורה יוכל לבחור ביניהם.
function presenceList_(code) {
  var mon = lessonsList_().filter(function (x) { return x.monitor; });
  var pick = mon.filter(function (x) { return x.code === String(code || ''); })[0] || mon[0];
  var l = pick ? lessons_()[pick.code] : null;
  if (!l) return { ok: true, lesson: null, lessons: [], students: [] };
  var all = {};
  try { all = JSON.parse(CacheService.getScriptCache().get('pres_' + l.code) || '{}'); } catch (e) { all = {}; }
  var now = Date.now();
  var out = Object.keys(all).map(function (sid) {
    var p = all[sid];
    var status;
    if (p.kicked) status = 'kicked';
    else if (p.state === 'bye') status = 'bye';
    else if (p.state === 'out') status = (now - p.outSince > graceMs_(p.outReason, !!l.exam)) ? 'out' : 'in';
    else status = (now - p.last > GONE_AFTER_SEC * 1000) ? 'gone' : 'in';
    var outFor = p.state === 'out' ? Math.round((now - p.outSince) / 1000) : 0;
    return { sid: sid, name: p.name || '', page: p.page || '', status: status, leaves: p.leaves || 0,
             outFor: outFor, outWhy: p.state === 'out' ? (p.outReason || 'hidden') : '',
             outSince: p.state === 'out' ? p.outSince : 0,
             outTotal: (p.outTotal || 0) + (status === 'out' ? outFor : 0), pastes: p.pastes || 0, dups: p.dups || 0, kicked: !!p.kicked, exouts: p.exouts || 0,
             ev: p.ev || [], lastAgo: Math.round((now - (p.last || now)) / 1000), teacher: !!p.teacher,
             task: p.task || 0, tasks: p.tasks || 0, taskName: p.taskName || '', ans: p.ans || 0, fields: p.fields || 0,
             idle: p.actAt ? Math.max(0, Math.round((now - p.actAt) / 1000)) : -1,
             help: (p.help && !p.kicked && p.state !== 'bye') ? Math.round((now - p.help) / 1000) : -1 };
  });
  // הצ'אט הפרטי של כל תלמיד (רק המורה מקבל את כל השיחות)
  var chats = chatAll_(l.code);
  out.forEach(function (x) { var th = chats[x.sid]; x.chat = th ? { m: th.m, u: th.u || 0, r: th.r || 0 } : null; });
  // המורה (כניסה לבדיקה) מוחזר בנפרד, כדי שלא ייספר עם התלמידים ולא יקפיץ התראות
  var teachers = out.filter(function (x) { return x.teacher; });
  out = out.filter(function (x) { return !x.teacher; });
  if (out.length) {
    // דוח השיעור נשמר לבד בזמן השיעור (לכל היותר פעם ב-LREP_EVERY_SEC), כדי שיישאר גם אחרי שהקוד יפוג
    try {
      var rc = CacheService.getScriptCache(), tk = 'lrep_t_' + l.code;
      if (!rc.get(tk)) { rc.put(tk, '1', LREP_EVERY_SEC); saveReportFor_(l, false); }
    } catch (e) {}
  }
  // מבחן עם שעות: אחרי הסיום - מי שלא שלח, הטיוטה האחרונה שלו נשלחת למורה (כמה תלמידים בכל רענון)
  var exam = null;
  if (l.exam) {
    if (now > l.exam.e + EXAM_COLLECT_AFTER_SEC * 1000) { try { examCollect_(l.code, 4); } catch (e) {} }
    var ix = examIndex_(l.code), sids = Object.keys(ix);
    exam = { s: l.exam.s, e: l.exam.e, drafts: sids.length,
             sent: sids.filter(function (k) { return ix[k].sent; }).length,
             auto: sids.filter(function (k) { return ix[k].sent === 'auto'; }).length };
    out.forEach(function (x) { var r = ix[x.sid]; x.examSent = r ? (r.sent || '') : ''; x.examReopen = r ? (r.reopen || 0) : 0; });
  }
  // רשימת הכיתה: מי עוד לא נכנס, ומי סומן "נמצא בכיתה בלי מחשב" (attHere_)
  var notIn = [], manual = [];
  if (l.cls) {
    var ro = attRoster_(l.cls);
    try { manual = JSON.parse(CacheService.getScriptCache().get('man_' + l.code) || '[]'); } catch (e) { manual = []; }
    if (ro.ok) {
      var inKeys = {};
      out.forEach(function (x) { if (!x.kicked && x.name) inKeys[nameKey_(x.name)] = 1; });
      notIn = ro.names.filter(function (n) { return !inKeys[nameKey_(n)] && manual.indexOf(n) < 0; });
      manual = manual.filter(function (n) { return !inKeys[nameKey_(n)]; });
    }
  }
  return { ok: true, lesson: { code: l.code, label: l.label, url: l.url, cls: l.cls, nav: l.nav || null, exam: exam },
           notIn: notIn, manual: manual,
           lessons: mon.map(function (x) { return { code: x.code, label: x.label, cls: x.cls }; }), students: out, teachers: teachers, now: now };
}

// ---------- רשימות כיתה: כניסה לשיעור עם תעודת זהות ----------
// המורה מדביק באזור האישי שם + ת"ז לכל תלמיד. נשמרת רק "טביעת אצבע" (SHA-256 עם מלח סודי) של כל ת"ז,
// במאפיין ROSTER_<כיתה>: { טביעה: שם }. תעודות הזהות עצמן לא נשמרות בשום מקום ולא מוצגות באתר.
function sha256hex_(text) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, text, Utilities.Charset.UTF_8)
    .map(function (b) { return ('0' + ((b + 256) % 256).toString(16)).slice(-2); }).join('');
}
function rosterSalt_() {
  var props = PropertiesService.getScriptProperties(), salt = props.getProperty('ROSTER_SALT');
  if (!salt) { salt = Utilities.getUuid() + Utilities.getUuid(); props.setProperty('ROSTER_SALT', salt); }
  return salt;
}
function normId_(id) {
  var d = String(id || '').replace(/\D/g, '');
  return (d.length >= 5 && d.length <= 9) ? ('000000000' + d).slice(-9) : '';
}
// ספרת ביקורת של תעודת זהות ישראלית
function validId_(id) {
  if (!/^\d{9}$/.test(id)) return false;
  var sum = 0;
  for (var i = 0; i < 9; i++) { var n = Number(id[i]) * (i % 2 + 1); sum += n > 9 ? n - 9 : n; }
  return sum % 10 === 0;
}
function idHash_(id) { return sha256hex_(rosterSalt_() + '|' + id).slice(0, 32); }
// שם מרשימת הכיתה בלי מספר שורה שהודבק איתו (למשל "10 ישראל ישראלי" או "ישראל ישראלי 10")
function cleanName_(n) {
  var c = clean_(String(n || '').replace(/^\s*\d+\s*[.)\-–]?\s*/, '').replace(/\s*[(\[]?\d+[)\]]?\s*$/, ''));
  return c || clean_(n);
}
function roster_(cls) {
  var r = getJson_('ROSTER_' + normClass_(cls)) || {};
  Object.keys(r).forEach(function (h) { r[h] = cleanName_(r[h]); });
  return r;
}
function rosterCount_(cls) { return cls ? Object.keys(roster_(cls)).length : 0; }
// אסימון שמוכיח שהשם הגיע מזיהוי בת"ז (לשיעור הזה בלבד)
function rosterToken_(code, name) { return sha256hex_(rosterSalt_() + '|tok|' + code + '|' + nameKey_(name)).slice(0, 24); }
// כניסת מורה לבדיקה: המורה נכנס לשיעור כמו תלמיד (עם סיסמת האזור האישי, בלי ת"ז).
// בבקרה הוא מופיע בנפרד כ"מורה", לא נספר עם התלמידים, ולא נכנס לדוח השיעור.
var TEACHER_TEST_NAME = 'המורה (בדיקה)';
function teacherTok_(code) { return sha256hex_(rosterSalt_() + '|teach|' + code).slice(0, 24); }
function lessonTeacher_(code) {
  var l = monitoredLesson_(code);
  if (!l) return { ok: false, error: 'אין שיעור עם בקרה בקוד הזה' };
  return { ok: true, name: TEACHER_TEST_NAME, tok: teacherTok_(l.code) };
}

function rosterSave_(cls, text) {
  cls = normClass_(cls);
  if (MONITOR_CLASSES.indexOf(cls) < 0) return { ok: false, error: 'אפשר לשמור רשימה רק לכיתה י"א או י"ב' };
  var map = {}, bad = [], n = 0;
  String(text || '').split(/\r?\n/).forEach(function (line, i) {
    if (!line.trim()) return;
    var m = line.match(/\d[\d\- ]{3,11}\d/);
    var id = m ? normId_(m[0]) : '';
    var name = clean_(m ? line.replace(m[0], ' ') : line).replace(/^[\s,;|\t.\-–]+|[\s,;|\t.\-–]+$/g, '').replace(/\s*[,;|\t]\s*/g, ' ').trim();
    if (!id || !validId_(id) || name.length < 2) { bad.push((i + 1) + (name ? ' (' + name.slice(0, 30) + ')' : '')); return; }
    map[idHash_(id)] = cleanName_(name).slice(0, 60);
    n++;
  });
  if (!n) return { ok: false, error: 'לא נמצאו שורות תקינות. בכל שורה צריך שם ותעודת זהות.', bad: bad.slice(0, 20) };
  PropertiesService.getScriptProperties().setProperty('ROSTER_' + cls, JSON.stringify(map));
  return { ok: true, cls: cls, count: n, bad: bad.slice(0, 20) };
}
function rosterInfo_() {
  var out = {};
  MONITOR_CLASSES.forEach(function (c) { out[c] = rosterCount_(c); });
  return { ok: true, counts: out };
}
function rosterClear_(cls) {
  cls = normClass_(cls);
  PropertiesService.getScriptProperties().deleteProperty('ROSTER_' + cls);
  return { ok: true };
}
function lessonIdentify_(code, id) {
  var l = monitoredLesson_(code);
  if (!l) return { ok: false, error: 'הקוד לא נמצא' };
  id = normId_(id);
  if (!id || !validId_(id)) return { ok: false, error: 'מספר תעודת הזהות לא תקין. בדקו שהקלדתם את כל 9 הספרות.' };
  var name = roster_(l.cls)[idHash_(id)];
  if (!name) return { ok: false, error: 'תעודת הזהות לא נמצאה ברשימת הכיתה. פנו למורה.' };
  return { ok: true, name: name, tok: rosterToken_(l.code, name) };
}

// ---------- נוכחות - "המערכת שלי" באזור האישי ----------
// המורה מסמן בכל שיעור מי חסר ומי איחר (כל השאר נוכחים). בסוף היום יש סיכום להעתקה לסקולי.
// ATT_<yyyy-mm-dd> = { "<שעה>|<כיתה>": { s: מקצוע, t: נשמר ב-, k: בדיקת נוכחות ('p' פיזי / 'o' מקוון / 'v' קולי / 'x' לא התקיים),
//   m: { שם: 'a' (חיסור) / 'l' (איחור) }, e: { שם: ['c' מחמאה, 'b' הערת התנהגות, 'n' ללא מחשב נייד, 'h' ללא שיעורי בית] } } }
// השמות הם רק שמות מרשימת הכיתה השמורה (ROSTER_). נשמר ATT_KEEP_DAYS ימים ואז נמחק לבד.
var ATT_KEEP_DAYS = 45;
function attRoster_(cls) {
  cls = normClass_(cls);
  if (MONITOR_CLASSES.indexOf(cls) < 0) return { ok: false, error: 'כיתה לא מוכרת' };
  var r = roster_(cls), seen = {}, names = [], hide = attHide_(cls);
  Object.keys(r).forEach(function (h) { var n = r[h]; if (n && !seen[n] && !attHidden_(n, hide)) { seen[n] = 1; names.push(n); } });
  names.sort(function (a, b) { return a.localeCompare(b, 'he'); });
  return { ok: true, cls: cls, names: names };
}
// תלמידים שנמצאים ברשימת הכיתה (בשביל כניסה עם ת"ז למבחנים), אבל לא לומדים אצל המורה בשיעורים שבמערכת -
// למשל י"א 2 ברשימת י"א. המורה מדביק את השמות שלהם באזור האישי, והם לא מופיעים בנוכחות.
// נשמר במאפיין ATTHIDE_<כיתה> (רק שמות, בלי תעודות זהות).
function attHide_(cls) { var a = getJson_('ATTHIDE_' + normClass_(cls)); return Array.isArray(a) ? a : []; }
function attHidden_(name, hide) {
  return hide.some(function (h) {
    if (stuNameMatch_(name, h)) return true;
    var a = looseWords_(name), b = looseWords_(h);
    if (a.length < 2 || b.length < 2) return false;
    return a.length >= b.length ? containsAll_(a, b) : containsAll_(b, a);
  });
}
function attHideSave_(cls, text) {
  cls = normClass_(cls);
  if (MONITOR_CLASSES.indexOf(cls) < 0) return { ok: false, error: 'כיתה לא מוכרת' };
  var list = [];
  String(text || '').split(/\r?\n/).forEach(function (line) {
    var n = cleanName_(line).replace(/[\s,;|\t.\-–]+$/g, '').trim();
    if (n.length >= 2 && n.split(/\s+/).length <= 6 && list.indexOf(n) < 0) list.push(n.slice(0, 60));
  });
  if (list.length > 80) return { ok: false, error: 'יותר מדי שמות (עד 80)' };
  PropertiesService.getScriptProperties().setProperty('ATTHIDE_' + cls, JSON.stringify(list));
  var r = roster_(cls), all = Object.keys(r).map(function (h) { return r[h]; });
  var hidden = all.filter(function (n) { return attHidden_(n, list); });
  var unmatched = list.filter(function (h) { return !all.some(function (n) { return attHidden_(n, [h]); }); });
  return { ok: true, cls: cls, count: list.length, hidden: hidden.length, left: all.length - hidden.length, unmatched: unmatched.slice(0, 30) };
}
function attHideInfo_() {
  var out = {};
  MONITOR_CLASSES.forEach(function (c) { out[c] = attHide_(c).length; });
  return { ok: true, counts: out };
}
function attDate_(d) { d = String(d || ''); return /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : ''; }
function attDay_(date) {
  date = attDate_(date);
  if (!date) return { ok: false, error: 'תאריך לא תקין' };
  return { ok: true, date: date, day: getJson_('ATT_' + date) || {}, joins: getJson_('JOIN_' + date) || {} };
}
// ---------- נוכחות אוטומטית לפי הכניסות לשיעור באתר ----------
// שעות הצלצולים (דקות מחצות): שעה 0 (תפילה) עד שעה 8. כניסה בהפסקה נחשבת לשעה שאחריה.
// שעה 0 (תפילה) לא נרשמת - בה המורה לוקח נוכחות בעצמו.
// JOIN_<yyyy-mm-dd> = { "<כיתה>": { "<שם מרשימת הכיתה>": { "<שעה>": דקה ראשונה שבה התלמיד היה בשיעור } } }
// רק שמות (בלי תעודות זהות). "המערכת שלי" ממלאת מזה נוכח / איחור / חסר לשיעורים שהמורה לא שמר בעצמו.
var ATT_BELL_ = [[495, 525], [525, 570], [590, 635], [635, 680], [700, 745], [745, 790], [805, 845], [845, 885], [885, 930]];
function attBellHour_(mins) {
  if (mins < 420) return -1;   // לפני 7:00
  for (var h = 0; h < ATT_BELL_.length; h++) if (mins < ATT_BELL_[h][1]) return h === 0 ? -1 : h;
  return -1;
}
// נקרא מתוך presence_ (כבר בתוך הנעילה). כתיבה אחת לכל תלמיד בכל שעה - השאר נעצר בזיכרון הזמני.
// המורה מסמן בשיעור חי תלמיד שנמצא בכיתה בלי מחשב: נרשם כאילו נכנס (undo - מבטלים).
// הרשימה של מי שסומן נשמרת לשיעור (man_<קוד>) כדי להציג אותה בחלון "שיעור חי".
function attHere_(code, name, undo) {
  var l = monitoredLesson_(code);
  if (!l || !l.cls) return { ok: false, error: 'אין שיעור פתוח לכיתה' };
  var cls = normClass_(l.cls), roster = attRoster_(cls);
  name = clean_(name).slice(0, 60);
  if (!roster.ok || roster.names.indexOf(name) < 0) return { ok: false, error: 'השם לא ברשימת הכיתה' };
  var now = Date.now(), d = new Date(now);
  var mins = Number(Utilities.formatDate(d, TZ, 'H')) * 60 + Number(Utilities.formatDate(d, TZ, 'm'));
  var h = attBellHour_(mins);
  if (h < 0) return { ok: false, error: 'עכשיו אין שעת שיעור (תפילה או אחרי סוף היום) - מסמנים בנוכחות ב"המערכת שלי".' };
  var cache = CacheService.getScriptCache(), mk = 'man_' + l.code, man = [];
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(8000)) return { ok: false, error: 'השרת עסוק, נסו שוב' };
  try {
    try { man = JSON.parse(cache.get(mk) || '[]'); } catch (e) { man = []; }
    if (undo) {
      man = man.filter(function (n) { return n !== name; });
      var date = Utilities.formatDate(d, TZ, 'yyyy-MM-dd'), props = PropertiesService.getScriptProperties();
      var all = getJson_('JOIN_' + date) || {};
      if (all[cls] && all[cls][name] && all[cls][name][h] !== undefined) {
        delete all[cls][name][h];
        props.setProperty('JOIN_' + date, JSON.stringify(all));
      }
      cache.remove('jn|' + date + '|' + cls + '|' + h + '|' + nameKey_(name));
    } else {
      if (man.indexOf(name) < 0) man.push(name);
      attJoinMark_(cls, name, now);
    }
    cache.put(mk, JSON.stringify(man), 21600);
  } finally { lock.releaseLock(); }
  return { ok: true, manual: man };
}
function attJoinMark_(cls, name, now) {
  cls = normClass_(cls);
  if (MONITOR_CLASSES.indexOf(cls) < 0) return;
  var d = new Date(now), date = Utilities.formatDate(d, TZ, 'yyyy-MM-dd');
  var mins = Number(Utilities.formatDate(d, TZ, 'H')) * 60 + Number(Utilities.formatDate(d, TZ, 'm'));
  var h = attBellHour_(mins);
  if (h < 0) return;
  var cache = CacheService.getScriptCache(), ck = 'jn|' + date + '|' + cls + '|' + h + '|' + nameKey_(name);
  if (cache.get(ck)) return;
  try {
    var props = PropertiesService.getScriptProperties(), pk = 'JOIN_' + date;
    var raw = props.getProperty(pk), all = {};
    try { all = JSON.parse(raw || '{}') || {}; } catch (e) { all = {}; }
    var c = all[cls] || (all[cls] = {}), me = c[name] || (c[name] = {});
    if (me[h] === undefined) {
      me[h] = mins;
      props.setProperty(pk, JSON.stringify(all));
    }
    if (!raw) {   // יום חדש - מוחקים ימים ישנים
      var old = Utilities.formatDate(new Date(now - ATT_KEEP_DAYS * 864e5), TZ, 'yyyy-MM-dd');
      props.getKeys().forEach(function (k) { if (k.indexOf('JOIN_') === 0 && k.slice(5) < old) props.deleteProperty(k); });
    }
    cache.put(ck, '1', 21600);
  } catch (e) {}
}
function attSave_(d) {
  var date = attDate_(d.date), hour = Number(d.hour), cls = normClass_(d.cls);
  if (!date || !(hour >= 0 && hour <= 10) || MONITOR_CLASSES.indexOf(cls) < 0) return { ok: false, error: 'פרטי השיעור לא תקינים' };
  var r = roster_(cls), ok = {}, marks = {}, events = {}, n = 0;
  var kind = ['p', 'o', 'v', 'x'].indexOf(d.kind) >= 0 ? d.kind : 'p';
  Object.keys(r).forEach(function (h) { ok[r[h]] = 1; });
  if (kind !== 'x') {
    var m = d.marks || {};
    Object.keys(m).forEach(function (name) {
      var v = m[name];
      if (ok[name] && (v === 'a' || v === 'l')) { marks[name] = v; n++; }
    });
    var ev = d.events || {};
    Object.keys(ev).forEach(function (name) {
      if (!ok[name] || !Array.isArray(ev[name])) return;
      var list = ev[name].filter(function (x, i, a) { return ['c', 'b', 'n', 'h'].indexOf(x) >= 0 && a.indexOf(x) === i; });
      if (list.length) events[name] = list;
    });
  }
  var props = PropertiesService.getScriptProperties();
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var day = getJson_('ATT_' + date) || {};
    day[hour + '|' + cls] = { s: clean_(d.subject).slice(0, 40), t: Date.now(), k: kind, m: marks, e: events };
    props.setProperty('ATT_' + date, JSON.stringify(day));
    // ניקוי ימים ישנים
    var old = Utilities.formatDate(new Date(Date.now() - ATT_KEEP_DAYS * 864e5), 'Asia/Jerusalem', 'yyyy-MM-dd');
    props.getKeys().forEach(function (k) { if (k.indexOf('ATT_') === 0 && k.slice(4) < old) props.deleteProperty(k); });
  } finally { lock.releaseLock(); }
  return { ok: true, saved: n };
}

// ---------- גיבוי: כל מה שנשמר רק כאן (נוכחות, רשימות כיתה - שמות בלבד, מבחנים, משימות, הודעה) ----------
// האזור האישי הופך את זה לקובץ אקסל שנשמר אצל המורה. תעודות זהות לא נכללות (הן לא נשמרות בכלל).
function backup_() {
  var props = PropertiesService.getScriptProperties(), att = {};
  props.getKeys().filter(function (k) { return k.indexOf('ATT_') === 0; }).sort().forEach(function (k) { att[k.slice(4)] = getJson_(k) || {}; });
  var rosters = {};
  MONITOR_CLASSES.forEach(function (c) { rosters[c] = attRoster_(c).names || []; });
  var exams = getJson_('EXAMS');
  return { ok: true, at: Date.now(), attendance: att, rosters: rosters, exams: Array.isArray(exams) ? exams : [],
           assignments: assignAll_(), announcement: getJson_('ANNOUNCEMENT') };
}

// ---------- סיכום שבועי (להעתקה לקלוד) ----------
// כל מה שקרה באתר בימים האחרונים: הגשות וציונים, מה מחכה לבדיקה, שיעורים עם בקרה, נוכחות, משימות, מבחנים והודעה.
// בלי תעודות זהות. האזור האישי הופך את זה לטקסט מסודר.
function weekSummary_(days) {
  days = Math.min(Math.max(Number(days) || 7, 1), 31);
  var now = Date.now(), from = now - days * 864e5;
  var fromIso = Utilities.formatDate(new Date(from), TZ, 'yyyy-MM-dd'), toIso = Utilities.formatDate(new Date(now), TZ, 'yyyy-MM-dd');
  var props = PropertiesService.getScriptProperties().getProperties();
  var subs = listSubmissions_(false).filter(function (x) { return x.id && x.status !== 'missing' && !x.hidden; });
  var week = subs.filter(function (x) { return x.time >= from; }).map(function (x) {
    return { student: x.student, cls: x.cls, task: x.task, subject: x.subject || '', date: x.date, time: x.time, status: x.status,
             grade: x.grade, comment: x.comment || '', fbg: x.fbg || '', auto: x.auto ? x.auto.pct : '', redo: !!x.redo, isRedo: !!x.redoOf };
  });
  var pending = subs.filter(function (x) { return x.status === 'pending'; }).map(function (x) {
    return { student: x.student, cls: x.cls, task: x.task, date: x.date, days: Math.floor((now - x.time) / 864e5), fbg: x.fbg || '' };
  });
  var lessons = (getJson_('LREP_INDEX') || []).filter(function (x) { return x.t >= from; }).map(function (x) {
    var rep = null;
    try { rep = JSON.parse(DriveApp.getFileById(x.f).getBlob().getDataAsString()); } catch (e) { rep = null; }
    return { label: x.l, cls: x.k, created: x.t, url: rep ? rep.url || '' : '', count: x.n,
             students: rep ? rep.students.map(function (st) {
               return { name: st.name, leaves: st.leaves, outSec: st.outTotal, pastes: st.pastes, kicked: !!st.kicked };
             }) : [] };
  });
  var att = {};
  for (var d = 0; d < days; d++) {
    var iso = Utilities.formatDate(new Date(now - d * 864e5), TZ, 'yyyy-MM-dd');
    var day = getJson_('ATT_' + iso);
    if (day) att[iso] = day;
  }
  var tasks = assignAll_().filter(function (a) { return a.due >= fromIso; }).map(function (a) {
    var rows = assignRows_(a, props, subs);
    var done = rows.filter(function (r) { return a.page ? r.pct >= 100 : r.linkDone; });
    return { title: a.title, cls: a.cls, due: a.due, page: a.page || '', link: a.link || '', total: rows.length,
             done: done.map(function (r) { return r.name; }),
             notDone: rows.filter(function (r) { return done.indexOf(r) < 0; }).map(function (r) { return r.name + (a.page && r.pct > 0 ? ' (' + r.pct + '%)' : ''); }),
             sent: rows.filter(function (r) { return r.sent; }).map(function (r) { return r.name; }) };
  });
  var exams = getJson_('EXAMS');
  return { ok: true, from: fromIso, to: toIso, days: days, submissions: week, pending: pending, lessons: lessons,
           attendance: att, assignments: tasks, exams: Array.isArray(exams) ? exams.filter(function (x) { return x.date >= fromIso; }) : [],
           announcement: getJson_('ANNOUNCEMENT') };
}

// ---------- אזור אישי לתלמיד (my.html) ----------
// התלמיד נכנס עם ת"ז (שחייבת להופיע ברשימת הכיתה) וסיסמה שהוא בוחר בכניסה הראשונה.
// נשמר רק STU_<טביעת ת"ז> = { s: מלח, p: גיבוב הסיסמה, c: נוצר, last: כניסה אחרונה, v: גרסה }.
// הסיסמה עצמה ותעודת הזהות לא נשמרות בשום מקום. המורה יכול רק לאפס (מחיקת החשבון - התלמיד בוחר סיסמה חדשה).
// אחרי STU_MAX_FAILS ניסיונות שגויים - נעילה ל-STU_LOCK_SEC שניות.
var STU_TOKEN_DAYS = 180, STU_MAX_FAILS = 5, STU_LOCK_SEC = 600;
function stuFind_(id) {
  id = normId_(id);
  if (!id || !validId_(id)) return { error: 'מספר תעודת הזהות לא תקין. בדקו שהקלדתם את כל 9 הספרות.' };
  var h = idHash_(id);
  for (var i = 0; i < MONITOR_CLASSES.length; i++) {
    var name = roster_(MONITOR_CLASSES[i])[h];
    if (name) return { h: h, name: name, cls: MONITOR_CLASSES[i] };
  }
  return { error: 'תעודת הזהות לא נמצאה ברשימת הכיתה. פנו למורה.' };
}
function stuAcc_(h) { return getJson_('STU_' + h); }
function stuPwHash_(salt, pw) {
  var x = salt + '|' + pw, pepper = rosterSalt_();
  for (var i = 0; i < 200; i++) x = sha256hex_(pepper + x);
  return x;
}
function stuSig_(h, exp, v) { return sha256hex_(rosterSalt_() + '|stu|' + h + '|' + exp + '|' + (v || 0)).slice(0, 32); }
function stuTok_(h, acc) {
  var exp = Date.now() + STU_TOKEN_DAYS * 864e5;
  return h + '.' + exp + '.' + stuSig_(h, exp, acc.v);
}
// אסימון הכניסה של התלמיד -> { h, name, cls } (או null אם פג, אופס או מזויף)
function stuAuth_(tok) {
  var m = String(tok || '').match(/^([0-9a-f]{32})\.(\d{10,15})\.([0-9a-f]{32})$/);
  if (!m || Number(m[2]) < Date.now()) return null;
  var acc = stuAcc_(m[1]);
  if (!acc || stuSig_(m[1], m[2], acc.v) !== m[3]) return null;
  for (var i = 0; i < MONITOR_CLASSES.length; i++) {
    var name = roster_(MONITOR_CLASSES[i])[m[1]];
    if (name) return { h: m[1], name: name, cls: MONITOR_CLASSES[i] };
  }
  return null;   // התלמיד כבר לא ברשימת הכיתה
}
function studentCheck_(id) {
  var f = stuFind_(id);
  if (f.error) return { ok: false, error: f.error };
  return { ok: true, exists: !!stuAcc_(f.h) };
}
function studentLogin_(d) {
  var f = stuFind_(d.id);
  if (f.error) return { ok: false, error: f.error };
  var cache = CacheService.getScriptCache(), fk = 'stuf_' + f.h;
  var fails = Number(cache.get(fk) || 0);
  if (fails >= STU_MAX_FAILS) return { ok: false, error: 'היו יותר מדי ניסיונות שגויים. נסו שוב בעוד 10 דקות, או בקשו מהמורה לאפס את הסיסמה.' };
  var pw = String(d.pw || '');
  var props = PropertiesService.getScriptProperties();
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(8000)) return { ok: false, error: 'השרת עסוק. נסו שוב בעוד רגע.' };
  try {
    var acc = stuAcc_(f.h);
    if (!acc) {
      if (d.create !== true) return { ok: false, needCreate: true };
      if (pw.length < 6 || pw.length > 64) return { ok: false, error: 'הסיסמה צריכה להיות לפחות 6 תווים.' };
      var salt = Utilities.getUuid();
      acc = { s: salt, p: stuPwHash_(salt, pw), c: Date.now(), v: 1 };
    } else if (d.create === true) {
      return { ok: false, error: 'כבר יש חשבון לתעודת הזהות הזו. היכנסו עם הסיסמה, ואם שכחתם - בקשו מהמורה לאפס.' };
    } else if (stuPwHash_(acc.s, pw) !== acc.p) {
      fails++;
      cache.put(fk, String(fails), STU_LOCK_SEC);
      var left = STU_MAX_FAILS - fails;
      return { ok: false, error: 'הסיסמה לא נכונה.' + (left > 0 ? (left === 1 ? ' נשאר ניסיון אחד' : ' נשארו ' + left + ' ניסיונות') + ' לפני נעילה ל-10 דקות.' : ' החשבון ננעל ל-10 דקות.') };
    }
    cache.remove(fk);
    acc.last = Date.now();
    props.setProperty('STU_' + f.h, JSON.stringify(acc));
  } finally {
    lock.releaseLock();
  }
  return { ok: true, tok: stuTok_(f.h, acc), name: f.name, cls: f.cls };
}
// הדף הראשי של האזור האישי: שם, כיתה, ומבחנים ומשימות קרובים של הכיתה
function studentHome_(tok) {
  var me = stuAuth_(tok);
  if (!me) return { ok: false, login: true };
  var exams = examsUpcoming_().filter(function (x) { return x.cls === 'all' || x.cls === me.cls; });
  return { ok: true, name: me.name, cls: me.cls, exams: exams, progress: getJson_('STUP_' + me.h) || {},
           tasks: (function () {
             var mine = getJson_('STUT_' + me.h) || {};
             return assignFor_(me.cls, me.name).map(function (t) { t.selfDone = !!mine[t.id]; return t; });
           })() };
}
// העבודות של התלמיד, מכל מכשיר: מלוח ההגשות של המורה, לפי השם ברשימת הכיתה (תיקיית התלמיד ב-Drive).
// ציון ומשוב מוצגים רק אחרי שהמורה פרסם את המשוב (fbpub_<id> = 1) - בדיוק כמו בקישור המשוב.
// לא נשלחים קישורי Drive או הערות פנימיות של המורה.
function stuNameMatch_(folderName, name) {
  if (nameKey_(folderName) === nameKey_(name)) return true;
  var a = looseWords_(folderName), b = looseWords_(name);
  return a.length >= 2 && a.length === b.length && containsAll_(a, b);
}
function studentWork_(tok) {
  var me = stuAuth_(tok);
  if (!me) return { ok: false, login: true };
  var props = PropertiesService.getScriptProperties().getProperties();
  var mine = listSubmissions_(false).filter(function (x) {
    return x.id && x.status !== 'missing' && !x.hidden && x.cls === me.cls && stuNameMatch_(x.student, me.name);
  });
  return { ok: true, work: mine.slice(0, 100).map(function (x) {
    var pub = props['fbpub_' + x.id] === '1';
    return { id: x.id, task: x.task, subject: x.subject || '', date: x.date, time: x.time,
             pub: pub, checked: x.status === 'checked',
             grade: pub ? (x.grade !== '' && x.grade != null ? String(x.grade) : String(x.fbg || '')) : '',
             redo: pub && x.redo && !x.redone, fixed: !!x.redoOf };
  }) };
}

// ההתקדמות של התלמיד בדפי העבודה (מדווח מהדף כשהתלמיד מחובר - assets/class-dock.js).
// STUP_<טביעת ת"ז> = { "דף.html": [אחוז, תשובות שנכתבו, תיבות תשובה, זמן] } - עד STUP_MAX דפים (הישנים יורדים).
var STUP_MAX = 150;
function studentProgress_(d) {
  var me = stuAuth_(d.tok);
  if (!me) return { ok: false, login: true };
  var page = String(d.page || '');
  if (!/^[\w.-]+\.html$/.test(page) || page.length > 80) return { ok: false, error: 'דף לא תקין' };
  var num = function (v, max) { v = Math.round(Number(v) || 0); return Math.max(0, Math.min(max, v)); };
  var rec = [num(d.pct, 100), num(d.ans, 999), num(d.fields, 999), Date.now()];
  var key = 'STUP_' + me.h, map = getJson_(key) || {};
  var old = map[page];
  if (old && old[0] === rec[0] && old[1] === rec[1] && old[2] === rec[2]) return { ok: true, same: true };
  map[page] = rec;
  var pages = Object.keys(map);
  if (pages.length > STUP_MAX) {
    pages.sort(function (a, b) { return (map[a][3] || 0) - (map[b][3] || 0); });
    pages.slice(0, pages.length - STUP_MAX).forEach(function (k) { delete map[k]; });
  }
  PropertiesService.getScriptProperties().setProperty(key, JSON.stringify(map));
  return { ok: true };
}

// "מי בפעילות עכשיו": תלמיד מחובר (אזור אישי) ששוהה בדף שולח אות קצר פעם בדקה.
// נשמר רק בזיכרון זמני (CacheService) ל-APH_TTL שניות - לא במאפיינים ולא בדרייב.
// state: i = הדף פתוח לפניו, o = הדף פתוח בלשונית אחרת, g = יצא מהדף.
var APH_TTL = 180, APH_FRESH_MS = 150000;
function studentHere_(d) {
  var me = stuAuth_(d.tok);
  if (!me) return { ok: false, login: true };
  var page = String(d.page || '');
  if (!/^[\w.-]+\.html$/.test(page) || page.length > 80) return { ok: false, error: 'דף לא תקין' };
  var st = d.state === 'o' ? 'o' : d.state === 'g' ? 'g' : 'i';
  CacheService.getScriptCache().put('aph_' + page + '_' + me.h, Date.now() + '|' + st, APH_TTL);
  return { ok: true };
}
function aphFor_(page, hashes) {
  if (!page || !hashes.length) return {};
  var got = {};
  try { got = CacheService.getScriptCache().getAll(hashes.map(function (h) { return 'aph_' + page + '_' + h; })); } catch (e) { got = {}; }
  var out = {}, now = Date.now();
  hashes.forEach(function (h) {
    var v = got['aph_' + page + '_' + h]; if (!v) return;
    var p = v.split('|'), t = Number(p[0]);
    if (p[1] !== 'g' && now - t < APH_FRESH_MS) out[h] = { st: p[1], ago: Math.round((now - t) / 1000) };
  });
  return out;
}

// ---------- שיוך משימות (המורה משייך דף מהאתר לכיתה או לתלמידים, עם תאריך הגשה) ----------
// ASSIGN = [{ id, cls, page, title, task, due, note, names: [] (ריק = כל הכיתה), at }]
// task = שם המטלה כפי שהדף שולח אותו למורה ("יחידה · נושא") - כדי לזהות "נשלח" בלוח ההגשות.
// משימה נשמרת עד ASSIGN_KEEP_DAYS אחרי תאריך ההגשה, ואחר כך יורדת לבד.
var ASSIGN_KEEP_DAYS = 21, ASSIGN_MAX = 80;
function assignAll_() {
  var list = getJson_('ASSIGN');
  if (!Array.isArray(list)) return [];
  var cut = Utilities.formatDate(new Date(Date.now() - ASSIGN_KEEP_DAYS * 864e5), TZ, 'yyyy-MM-dd');
  return list.filter(function (a) { return a && a.due >= cut; })
    .sort(function (a, b) { return a.due < b.due ? -1 : a.due > b.due ? 1 : (b.at || 0) - (a.at || 0); });
}
function assignSave_(d) {
  var cls = normClass_(d.cls);
  if (MONITOR_CLASSES.indexOf(cls) < 0) return { ok: false, error: 'בחרו כיתה.' };
  var page = String(d.page || '').split('#')[0];
  var link = String(d.link || '').trim().slice(0, 500);
  if (link && !/^https:\/\/[^\s"'<>]+$/.test(link)) return { ok: false, error: 'הקישור צריך להתחיל ב-https:// (העתיקו אותו משורת הכתובת).' };
  if (page && (!/^[\w.-]+\.html$/.test(page) || page.length > 80)) return { ok: false, error: 'בחרו דף מהאתר.' };
  if (!page && !link) return { ok: false, error: 'בחרו דף מהאתר, או הדביקו קישור.' };
  var due = String(d.due || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(due)) return { ok: false, error: 'בחרו תאריך הגשה.' };
  if (due < Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd')) return { ok: false, error: 'תאריך ההגשה כבר עבר.' };
  var title = clean_(d.title).slice(0, 140);
  if (!title) return { ok: false, error: 'חסר שם למשימה.' };
  var roster = roster_(cls), rosterNames = Object.keys(roster).map(function (h) { return roster[h]; });
  var names = (Array.isArray(d.names) ? d.names : []).map(function (n) { return cleanName_(n).slice(0, 60); })
    .filter(function (n) { return rosterNames.indexOf(n) !== -1; });
  var a = { id: Utilities.getUuid().slice(0, 8), cls: cls, page: page, title: title, task: page ? clean_(d.task).slice(0, 200) : '',
            link: link, linkLabel: link ? (clean_(d.linkLabel).slice(0, 30) || 'לקישור') : '',
            due: due, note: clean_(d.note).slice(0, 200), names: names, at: Date.now() };
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(8000)) return { ok: false, error: 'השרת עסוק. נסו שוב בעוד רגע.' };
  try {
    var list = assignAll_();
    list.push(a);
    if (list.length > ASSIGN_MAX) list = list.slice(list.length - ASSIGN_MAX);
    PropertiesService.getScriptProperties().setProperty('ASSIGN', JSON.stringify(list));
  } finally {
    lock.releaseLock();
  }
  return { ok: true, assign: a, list: assignAll_() };
}
function assignDelete_(id) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(8000)) return { ok: false, error: 'השרת עסוק. נסו שוב בעוד רגע.' };
  try {
    var list = assignAll_().filter(function (a) { return a.id !== String(id || ''); });
    PropertiesService.getScriptProperties().setProperty('ASSIGN', JSON.stringify(list));
    return { ok: true, list: list };
  } finally {
    lock.releaseLock();
  }
}
// המשימות של תלמיד (לאזור האישי): של הכיתה שלו, לכולם או לו בשמו
function assignFor_(cls, name) {
  var nk = nameKey_(name);
  return assignAll_().filter(function (a) {
    return a.cls === cls && (!a.names || !a.names.length || a.names.some(function (n) { return nameKey_(cleanName_(n)) === nk; }));
  }).map(function (a) { return { id: a.id, page: a.page, title: a.title, task: a.task, due: a.due, note: a.note, link: a.link || '', linkLabel: a.linkLabel || '' }; });
}
// התלמיד מסמן "✓ סיימתי" במשימה עם קישור (פאדלט, טופס וכו' - האתר לא רואה מה קורה שם).
// STUT_<טביעת ת"ז> = { מזהה משימה: זמן הסימון }
function studentTaskDone_(d) {
  var me = stuAuth_(d.tok);
  if (!me) return { ok: false, login: true };
  var id = String(d.id || '').replace(/[^\w-]/g, '').slice(0, 20);
  var a = assignFor_(me.cls, me.name).filter(function (x) { return x.id === id; })[0];
  if (!a) return { ok: false, error: 'המשימה לא נמצאה.' };
  var key = 'STUT_' + me.h, map = getJson_(key) || {};
  if (d.done === false) delete map[id]; else map[id] = Date.now();
  var live = {};
  assignAll_().forEach(function (x) { live[x.id] = 1; });
  Object.keys(map).forEach(function (k) { if (!live[k]) delete map[k]; });   // משימות שכבר ירדו
  PropertiesService.getScriptProperties().setProperty(key, JSON.stringify(map));
  return { ok: true, done: !!map[id] };
}
// למורה: מצב המשימה אצל כל תלמיד - נכנס לאזור האישי? התקדמות בדף (מהאזור האישי), ונשלח למורה? (מלוח ההגשות)
function assignStatus_(id) {
  var a = assignAll_().filter(function (x) { return x.id === String(id || ''); })[0];
  if (!a) return { ok: false, error: 'המשימה לא נמצאה.' };
  var roster = roster_(a.cls);
  var rows = assignRows_(a, PropertiesService.getScriptProperties().getProperties(), listSubmissions_(false));
  return { ok: true, assign: a, rows: rows, noRoster: !Object.keys(roster).length };
}
function assignRows_(a, props, allSubs) {
  var roster = roster_(a.cls);
  var subs = a.task ? allSubs.filter(function (x) {
    return x.id && x.status !== 'missing' && x.cls === a.cls && normTask_(x.task) === normTask_(a.task);
  }) : [];
  var hs = Object.keys(roster).filter(function (h) {
    return !a.names || !a.names.length || a.names.some(function (n) { return cleanName_(n) === roster[h]; });
  });
  var here = aphFor_(a.page, hs);
  var rows = hs.map(function (h) {
    var name = roster[h], prog = null, selfDone = 0;
    try { prog = (a.page && props['STUP_' + h]) ? (JSON.parse(props['STUP_' + h])[a.page] || null) : null; } catch (e) {}
    try { selfDone = props['STUT_' + h] ? (JSON.parse(props['STUT_' + h])[a.id] || 0) : 0; } catch (e) {}
    var sent = subs.filter(function (x) { return stuNameMatch_(x.student, name); })
      .sort(function (x, y) { return y.time - x.time; })[0];
    return { name: name, account: !!props['STU_' + h], pct: prog ? prog[0] : -1, ans: prog ? prog[1] : 0, fields: prog ? prog[2] : 0,
             at: prog ? prog[3] : 0, sent: sent ? sent.date || '✓' : '', linkDone: !!selfDone,
             here: here[h] ? here[h].st : '', hereAgo: here[h] ? here[h].ago : -1 };
  }).sort(function (x, y) { return String(x.name).localeCompare(String(y.name), 'he'); });
  return rows;
}

// המסך הראשי של המורה (assets/teacher-home.js): מה מחכה היום - בקריאה אחת
function teacherSummary_() {
  var props = PropertiesService.getScriptProperties().getProperties();
  var subs = listSubmissions_(false).filter(function (x) { return x.id && x.status !== 'missing' && !x.hidden; });
  var now = Date.now(), week = 7 * 864e5;
  var pending = subs.filter(function (x) { return x.status === 'pending'; });
  var old = pending.filter(function (x) { return x.time && now - x.time > week; });
  var byTask = {};
  old.forEach(function (x) { var k = x.task + ' (' + (x.cls === 'יב' ? 'י"ב' : 'י"א') + ')'; byTask[k] = (byTask[k] || 0) + 1; });
  var redo = pending.filter(function (x) { return x.redoOf; }).length;
  var today = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd');
  var tasks = assignAll_().filter(function (a) { return a.due >= today; }).map(function (a) {
    var rows = assignRows_(a, props, subs);
    return { id: a.id, title: a.title, cls: a.cls, due: a.due, total: rows.length,
             done: rows.filter(function (r) { return a.page ? r.pct >= 100 : r.linkDone; }).length,
             sent: rows.filter(function (r) { return r.sent; }).length,
             notStarted: rows.filter(function (r) { return r.account && (a.page ? r.pct < 0 : !r.linkDone); }).length,
             noAccount: rows.filter(function (r) { return !r.account; }).length };
  });
  var noAcc = {};
  MONITOR_CLASSES.forEach(function (c) {
    var r = roster_(c), hs = Object.keys(r);
    noAcc[c] = { roster: hs.length, missing: hs.filter(function (h) { return !props['STU_' + h]; }).length };
  });
  return { ok: true, pending: pending.length, pendingOld: old.length,
           oldTop: Object.keys(byTask).sort(function (a, b) { return byTask[b] - byTask[a]; }).slice(0, 3).map(function (k) { return k + (byTask[k] > 1 ? ' ×' + byTask[k] : ''); }),
           redo: redo, tasks: tasks, accounts: noAcc };
}

// למורה: מי ברשימות הכיתה כבר פתח חשבון באזור האישי
function studentAccounts_() {
  var all = PropertiesService.getScriptProperties().getProperties();
  var out = {};
  MONITOR_CLASSES.forEach(function (c) {
    var r = roster_(c);
    out[c] = Object.keys(r).map(function (h) {
      var acc = null;
      try { acc = all['STU_' + h] ? JSON.parse(all['STU_' + h]) : null; } catch (e) {}
      return { name: r[h], has: !!acc, last: acc ? (acc.last || acc.c || 0) : 0 };
    }).sort(function (a, b) { return String(a.name).localeCompare(String(b.name), 'he'); });
  });
  return { ok: true, classes: out };
}
// למורה: איפוס - מוחקים את החשבון. בכניסה הבאה התלמיד בוחר סיסמה חדשה (וכל הכניסות הקודמות מתנתקות).
function studentReset_(cls, name) {
  var r = roster_(cls), nk = nameKey_(name);
  var h = Object.keys(r).filter(function (k) { return nameKey_(r[k]) === nk; })[0];
  if (!h) return { ok: false, error: 'התלמיד לא נמצא ברשימת הכיתה.' };
  PropertiesService.getScriptProperties().deleteProperty('STU_' + h);
  CacheService.getScriptCache().remove('stuf_' + h);
  return { ok: true };
}

// ---------- דוחות שיעור ----------
// בכל שיעור עם בקרה נשמר דוח: מי היה, כמה פעמים יצא מהדף, כמה זמן היה בחוץ, הדבקות וניסיונות כניסה בשמו.
// הדוח נשמר כקובץ JSON בתיקייה "דוחות שיעור" (בתוך תיקיית ההגשות), והאתר מציג את LREP_MAX האחרונים
// לפי אינדקס קטן במאפיין LREP_INDEX. כל השמירות דורסות את אותו קובץ - קובץ אחד לכל שיעור.
function lessonReportFolder_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('LREP_FOLDER_ID');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  var f = DriveApp.getFolderById(ROOT_FOLDER_ID).createFolder('דוחות שיעור (בקרת שיעור)');
  props.setProperty('LREP_FOLDER_ID', f.getId());
  return f;
}
function lessonReportData_(l) {
  var all = {};
  try { all = JSON.parse(CacheService.getScriptCache().get('pres_' + l.code) || '{}'); } catch (e) { all = {}; }
  var now = Date.now();
  var students = Object.keys(all).filter(function (sid) { return !all[sid].teacher; }).map(function (sid) {
    var p = all[sid], ev = p.ev || [];
    var status = p.kicked ? 'kicked' : p.state === 'bye' ? 'bye' : p.state === 'out' ? ((now - p.outSince > graceMs_(p.outReason)) ? 'out' : 'in')
      : ((now - (p.last || 0) > GONE_AFTER_SEC * 1000) ? 'gone' : 'in');
    var outNow = status === 'out' ? Math.round((now - p.outSince) / 1000) : 0;
    var join = ev.filter(function (e) { return e.k === 'join'; })[0];
    return { name: p.name || '', status: status, joined: join ? join.at : 0,
             leaves: (p.leaves || 0) + (status === 'out' ? 1 : 0), outTotal: (p.outTotal || 0) + outNow,
             pastes: p.pastes || 0, dups: p.dups || 0, kicked: !!p.kicked,
             exits: ev.filter(function (e) { return e.k === 'out'; }).map(function (e) { return { at: e.at, sec: e.sec, why: e.why }; })
               .concat(status === 'out' ? [{ at: p.outSince, sec: outNow, why: p.outReason || 'hidden', now: true }] : []),
             pasteEv: ev.filter(function (e) { return e.k === 'paste'; }).map(function (e) { return { at: e.at, len: e.len }; }) };
  }).sort(function (a, b) { return (b.leaves - a.leaves) || (b.outTotal - a.outTotal) || String(a.name).localeCompare(String(b.name)); });
  return { v: 1, code: l.code, label: l.label || '', url: l.url || '', cls: l.cls || '', created: l.created, savedAt: now, students: students };
}
function saveReportFor_(l, force) {
  var rep = lessonReportData_(l);
  if (!rep.students.length) return { ok: true, empty: true };
  var cache = CacheService.getScriptCache(), key = l.code + '_' + l.created, hk = 'lrep_h_' + key;
  var sig = JSON.stringify(rep.students.map(function (s) { return [s.name, s.status, s.leaves, s.pastes, s.dups, s.exits.length]; }));
  if (!force && cache.get(hk) === sig) return { ok: true, same: true };
  var idx = getJson_('LREP_INDEX') || [];
  var old = idx.filter(function (x) { return x.key === key; })[0], file = null;
  if (old) { try { file = DriveApp.getFileById(old.f); } catch (e) { file = null; } }
  var content = JSON.stringify(rep);
  if (file) file.setContent(content);
  else file = lessonReportFolder_().createFile('דוח שיעור ' + Utilities.formatDate(new Date(l.created), TZ, 'yyyy-MM-dd HH-mm') +
    (l.cls ? ' כיתה ' + l.cls : '') + ' קוד ' + l.code + '.json', content, 'application/json');
  var entry = { key: key, f: file.getId(), c: l.code, l: String(l.label || '').slice(0, 40), k: l.cls || '', t: l.created, s: rep.savedAt,
                n: rep.students.length, o: rep.students.filter(function (x) { return x.leaves > 0; }).length };
  var lock = LockService.getScriptLock();
  if (lock.tryLock(5000)) {
    try {
      idx = (getJson_('LREP_INDEX') || []).filter(function (x) { return x.key !== key; });
      idx.push(entry);
      idx.sort(function (a, b) { return b.t - a.t; });
      PropertiesService.getScriptProperties().setProperty('LREP_INDEX', JSON.stringify(idx.slice(0, LREP_MAX)));
    } finally { lock.releaseLock(); }
  }
  cache.put(hk, sig, 21600);
  return { ok: true, saved: true, id: entry.f };
}
function saveLessonReport_(code) {
  var l = lessons_()[String(code || '')];
  if (!l || !l.monitor) return { ok: false, error: 'אין שיעור עם בקרה בקוד הזה' };
  return saveReportFor_(l, true);
}
function lessonReportsList_() {
  var id = PropertiesService.getScriptProperties().getProperty('LREP_FOLDER_ID');
  return { ok: true, reports: (getJson_('LREP_INDEX') || []).map(function (x) {
    return { id: x.f, code: x.c, label: x.l, cls: x.k, created: x.t, savedAt: x.s, students: x.n, left: x.o };
  }), folder: id ? 'https://drive.google.com/drive/folders/' + id : '' };
}
function lessonReportGet_(id) {
  id = String(id || '');
  var known = (getJson_('LREP_INDEX') || []).some(function (x) { return x.f === id; });
  if (!known) return { ok: false, error: 'הדוח לא נמצא' };
  try { return { ok: true, report: JSON.parse(DriveApp.getFileById(id).getBlob().getDataAsString()) }; }
  catch (e) { return { ok: false, error: 'לא הצלחנו לפתוח את הדוח' }; }
}

// ---------- "חדרים": פעילות ולוח לכל שיעור ----------
// חדר = קוד השיעור. מורה מפעיל פעילות / לוח לחדר שבחר; תלמיד רואה את מה שפתוח בחדר של הקוד
// שהקליד, ואם שם אין כלום - את מה שנפתח בלי קוד (חדר ""). כך כמה מורים עובדים במקביל.
function roomOf_(room) { return String(room || '').replace(/[^0-9]/g, '').slice(0, 6); }
// חדר של שיעור שכבר נגמר (או קוד לא נכון) = חדר "" - כדי שמורה ותלמיד תמיד יגיעו לאותו מקום
function liveRoom_(room) {
  room = roomOf_(room);
  return (room && lessons_()[room]) ? room : '';
}
function clearRoom_(room) {
  room = roomOf_(room);
  if (!room) return;
  var m = acts_();
  if (m[room]) { actDeleteResponses_(m[room].id); delete m[room]; saveActs_(m); }
  var q = qbActives_();
  if (q[room]) { delete q[room]; saveQbActives_(q); }
}

// ---------- לוח שאלות ----------
// כל שאלה נשמרת במאפיין נפרד: qb_<דף>_<מזהה>. הלוח הפעיל בכל חדר - במאפיין QB_ACTIVES.
function qbActives_() {
  var m = getJson_('QB_ACTIVES') || {};
  var old = getJson_('QB_ACTIVE');   // מהגרסה הקודמת, שבה היה לוח פעיל אחד לכולם
  if (old && old.id && !m['']) m[''] = old;
  return m;
}
function saveQbActives_(m) {
  var props = PropertiesService.getScriptProperties();
  props.setProperty('QB_ACTIVES', JSON.stringify(m));
  props.deleteProperty('QB_ACTIVE');
}
function qbBoard_(board) {
  board = String(board || '');
  if (QBOARDS.indexOf(board) !== -1) return board;
  if (/^d[a-z0-9]{4,14}$/.test(board) && qbBoardsList_().some(function (b) { return b.id === board; })) return board;
  return '';
}
// לוח פתוח לכתיבה רק כשהוא הלוח הפעיל בסרגל.
function qbIsOpen_(board) {
  var m = qbActives_();
  return Object.keys(m).some(function (r) { return m[r] && m[r].id === board; });
}
function qbBoardsList_() { return getJson_('QB_LIST') || []; }
function boardOpen_(title, page, room) {
  room = liveRoom_(room);
  title = clean_(title).slice(0, 120);
  if (title.length < 2) return { ok: false, error: 'כתבו כותרת ללוח.' };
  page = String(page || '').slice(0, 80);
  if (!/^[\w.-]+\.html$/.test(page)) page = '';
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var props = PropertiesService.getScriptProperties();
    var b = { id: 'd' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36), title: title, page: page, created: Date.now() };
    var list = [b].concat(qbBoardsList_());
    list.slice(QB_KEEP).forEach(function (old) {          // לוחות ישנים מאוד - נמחקים עם השאלות שלהם
      Object.keys(props.getProperties()).forEach(function (k) { if (k.indexOf('qb_' + old.id + '_') === 0) props.deleteProperty(k); });
    });
    props.setProperty('QB_LIST', JSON.stringify(list.slice(0, QB_KEEP)));
    var m = qbActives_();
    m[room] = { id: b.id, title: b.title };
    saveQbActives_(m);
    return { ok: true, board: b };
  } finally {
    lock.releaseLock();
  }
}
function boardSet_(id, open, room) {
  room = liveRoom_(room);
  var m = qbActives_();
  if (!open) { delete m[room]; saveQbActives_(m); return { ok: true, active: null }; }
  id = qbBoard_(id);
  if (!id) return { ok: false, error: 'הלוח לא נמצא' };
  var b = qbBoardsList_().concat(QBOARD_TITLES).filter(function (x) { return x.id === id; })[0] || { id: id, title: 'לוח שאלות' };
  m[room] = { id: b.id, title: b.title };
  saveQbActives_(m);
  return { ok: true, active: { id: b.id, title: b.title } };
}
// מה פתוח עכשיו לתלמידים - הסרגל בודק את זה כל כמה שניות
// exact - למורה: רק מה שפתוח בחדר שלו, בלי מה שנפתח בלי קוד
function dockState_(room, exact) {
  room = liveRoom_(room);
  var q = qbActives_();
  var b = q[room] || (room && !exact ? q[''] : null), a = actFor_(room, !exact);
  return { ok: true,
           board: b ? { id: b.id, title: b.title } : null,
           activity: (a && a.open) ? { id: a.id, type: a.type, prompt: a.prompt } : null };
}
function qbItems_(board) {
  var props = PropertiesService.getScriptProperties().getProperties();
  var prefix = 'qb_' + board + '_';
  var out = [];
  Object.keys(props).forEach(function (k) {
    if (k.indexOf(prefix) !== 0) return;
    try {
      var v = JSON.parse(props[k]);
      out.push({ id: k.slice(prefix.length), name: v.n || '', text: v.q || '', t: v.t || 0, likes: v.l || 0, done: !!v.d });
    } catch (e) {}
  });
  out.sort(function (a, b) { return b.t - a.t; });
  return out;
}
function qbList_(board) {
  board = qbBoard_(board);
  if (!board) return { ok: false, error: 'אין לוח שאלות בדף הזה' };
  return { ok: true, items: qbItems_(board), open: qbIsOpen_(board), now: Date.now() };
}
function qbAdd_(d) {
  var board = qbBoard_(d.board);
  if (!board) return { ok: false, error: 'אין לוח שאלות בדף הזה' };
  var name = clean_(d.name).slice(0, 40);
  var text = clean_(d.text).slice(0, QB_MAX_LEN);
  if (name.length < 2) return { ok: false, error: 'כתבו את השם שלכם.' };
  if (text.length < 4) return { ok: false, error: 'כתבו שאלה.' };
  if (!qbIsOpen_(board)) return { ok: false, closed: true, error: 'המורה סגר את הלוח.' };
  var cache = CacheService.getScriptCache();
  var burst = Number(cache.get('qbBurst_' + board) || 0);
  if (burst >= 60) return { ok: false, error: 'נשלחו הרבה שאלות בבת אחת. נסו שוב בעוד דקה.' };
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(8000)) return { ok: false, error: 'השרת עמוס. נסו שוב.' };
  try {
    if (qbItems_(board).length >= QB_MAX_ITEMS) return { ok: false, error: 'הלוח מלא. בקשו מהמורה לפנות מקום.' };
    var id = Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
    var item = { n: name, q: text, t: Date.now(), l: 0, d: false };
    PropertiesService.getScriptProperties().setProperty('qb_' + board + '_' + id, JSON.stringify(item));
    cache.put('qbBurst_' + board, String(burst + 1), 60);
    return { ok: true, item: { id: id, name: name, text: text, t: item.t, likes: 0, done: false } };
  } finally {
    lock.releaseLock();
  }
}
function qbUpdate_(board, id, fn) {
  board = qbBoard_(board);
  id = String(id || '').replace(/[^a-z0-9]/g, '');
  if (!board || !id) return { ok: false, error: 'שאלה לא נמצאה' };
  var key = 'qb_' + board + '_' + id;
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(8000)) return { ok: false, error: 'השרת עמוס. נסו שוב.' };
  try {
    var props = PropertiesService.getScriptProperties();
    var v = props.getProperty(key);
    if (!v) return { ok: false, gone: true, error: 'השאלה כבר לא בלוח' };
    var item = JSON.parse(v);
    if (fn(item) === 'delete') { props.deleteProperty(key); return { ok: true }; }
    props.setProperty(key, JSON.stringify(item));
    return { ok: true, likes: item.l || 0, done: !!item.d };
  } finally {
    lock.releaseLock();
  }
}
function qbLike_(board, id) { return qbUpdate_(board, id, function (it) { it.l = (it.l || 0) + 1; }); }
function qbMark_(board, id, done) { return qbUpdate_(board, id, function (it) { it.d = done; }); }
function qbDelete_(board, id) { return qbUpdate_(board, id, function () { return 'delete'; }); }

// ---------- פעילות חיה (ענן מילים / הצבעה / סקר) ----------
// הפעילות של כל חדר במאפיין ACTIVITIES ({ חדר: פעילות }), וכל תשובה במאפיין נפרד: ar_<פעילות>_<תלמיד>
function acts_() {
  var m = getJson_('ACTIVITIES') || {};
  var old = getJson_('ACTIVITY');   // מהגרסה הקודמת, שבה הייתה פעילות אחת לכולם
  if (old && old.id && !m['']) m[''] = old;
  return m;
}
function saveActs_(m) {
  var props = PropertiesService.getScriptProperties();
  props.setProperty('ACTIVITIES', JSON.stringify(m));
  props.deleteProperty('ACTIVITY');
}
// הפעילות של חדר. fallback - לתלמיד: אם בחדר שלו אין פעילות, הפעילות שנפתחה בלי קוד
function actFor_(room, fallback) {
  var m = acts_();
  return m[room] || (fallback && room ? m[''] : null) || null;
}
function actPublic_(a) {
  return { id: a.id, type: a.type, prompt: a.prompt, options: a.options || [], questions: a.questions || [],
           anonymous: !!a.anonymous, open: !!a.open, created: a.created };
}
function actResponses_(a) {
  var props = PropertiesService.getScriptProperties().getProperties();
  var prefix = 'ar_' + a.id + '_';
  var out = [];
  Object.keys(props).forEach(function (k) {
    if (k.indexOf(prefix) !== 0) return;
    try { var v = JSON.parse(props[k]); v.sid = k.slice(prefix.length); out.push(v); } catch (e) {}
  });
  out.sort(function (x, y) { return (x.t || 0) - (y.t || 0); });
  return out;
}
function actWordKey_(w) {
  return String(w || '').replace(/[\u0591-\u05C7]/g, '').replace(/["'״׳.,!?;:()\-–—]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
}
function actResults_(a, withNames) {
  var list = actResponses_(a);
  if (a.type === 'cloud') {
    var map = {}, order = [];
    list.forEach(function (r) {
      (r.v || []).forEach(function (w) {
        var k = actWordKey_(w);
        if (!k) return;
        if (!map[k]) { map[k] = { w: w, c: 0 }; order.push(k); }
        map[k].c++;
      });
    });
    var words = order.map(function (k) { return map[k]; }).sort(function (x, y) { return y.c - x.c; });
    var res = { count: list.length, words: words };
    if (withNames) res.people = list.map(function (r) { return { name: r.n, words: r.v || [] }; });
    return res;
  }
  if (a.type === 'survey') {
    var named = withNames && !a.anonymous;
    var qs = (a.questions || []).map(function (q, qi) {
      var r = { kind: q.kind, answered: 0 };
      if (q.kind === 'choice') r.counts = q.options.map(function () { return 0; });
      if (q.kind === 'scale') { r.counts = [0, 0, 0, 0, 0]; r.sum = 0; }
      if (q.kind === 'text') r.texts = [];
      list.forEach(function (resp) {
        var v = (resp.v || [])[qi];
        if (v === null || v === undefined || v === '') return;
        r.answered++;
        if (q.kind === 'choice' && v >= 0 && v < r.counts.length) r.counts[v]++;
        if (q.kind === 'scale' && v >= 1 && v <= 5) { r.counts[v - 1]++; r.sum += v; }
        if (q.kind === 'text') { var x = { t: String(v) }; if (named) x.n = resp.n; r.texts.push(x); }
      });
      if (q.kind === 'scale') r.avg = r.answered ? Math.round(r.sum / r.answered * 10) / 10 : 0;
      if (r.texts) r.texts = r.texts.reverse().slice(0, 80);
      return r;
    });
    var sres = { count: list.length, questions: qs };
    if (named) sres.people = list.map(function (resp) { return { name: resp.n }; });
    return sres;
  }
  var counts = (a.options || []).map(function () { return 0; });
  var reasons = [];
  list.forEach(function (r) {
    if (r.v >= 0 && r.v < counts.length) counts[r.v]++;
    if (r.r) { var x = { o: r.v, r: r.r }; if (withNames) x.n = r.n; reasons.push(x); }
  });
  var out = { count: list.length, counts: counts, reasons: reasons.reverse().slice(0, 60) };
  if (withNames) out.people = list.map(function (r) { return { name: r.n, o: r.v }; });
  return out;
}
function actCurrent_(room, exact) {   // exact - למקרן: רק הפעילות של הכיתה הזאת
  var a = actFor_(liveRoom_(room), !exact);
  if (!a) return { ok: true, activity: null };
  return { ok: true, activity: actPublic_(a), results: actResults_(a, false) };
}
function actTeacher_(room) {
  var a = acts_()[liveRoom_(room)];
  if (!a) return { ok: true, activity: null };
  return { ok: true, activity: actPublic_(a), results: actResults_(a, true) };
}
function actRespond_(d) {
  var m = acts_();
  var a = Object.keys(m).map(function (r) { return m[r]; }).filter(function (x) { return x && x.id === String(d.id || ''); })[0];
  if (!a) return { ok: false, ended: true, error: 'הפעילות הזאת כבר הסתיימה.' };
  if (!a.open) return { ok: false, closed: true, error: 'המורה סגר את התשובות.' };
  var sid = String(d.sid || '').replace(/[^\w-]/g, '').slice(0, 40);
  var name = a.anonymous ? '' : clean_(d.name).slice(0, 40);
  if (!sid) return { ok: false, error: 'חסר מזהה' };
  if (!a.anonymous && name.length < 2) return { ok: false, error: 'כתבו את השם שלכם.' };
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(8000)) return { ok: false, error: 'השרת עמוס. נסו שוב.' };
  try {
    var props = PropertiesService.getScriptProperties();
    var key = 'ar_' + a.id + '_' + sid;
    var prev = null;
    try { prev = JSON.parse(props.getProperty(key) || 'null'); } catch (e) {}
    var item = { n: name, t: Date.now() };
    if (a.type === 'survey') {
      var given = d.answers || [];
      var answers = (a.questions || []).map(function (q, qi) {
        var v = given[qi];
        if (v === null || v === undefined || v === '') return null;
        if (q.kind === 'choice') { v = Number(v); return (v >= 0 && v < q.options.length && Math.floor(v) === v) ? v : null; }
        if (q.kind === 'scale') { v = Number(v); return (v >= 1 && v <= 5 && Math.floor(v) === v) ? v : null; }
        v = clean_(v).slice(0, 300);
        return v || null;
      });
      if (!answers.some(function (x) { return x !== null; })) return { ok: false, error: 'ענו לפחות על שאלה אחת.' };
      item.v = answers;
    } else if (a.type === 'cloud') {
      var w = clean_(d.word).slice(0, 25);
      if (!actWordKey_(w)) return { ok: false, error: 'כתבו מילה.' };
      var words = (prev && prev.v) || [];
      if (words.some(function (x) { return actWordKey_(x) === actWordKey_(w); })) return { ok: false, error: 'כבר כתבתם את המילה הזאת.' };
      if (words.length >= 3) return { ok: false, error: 'אפשר לכתוב עד 3 מילים.' };
      words.push(w);
      item.v = words;
    } else {
      var v = Number(d.option);
      if (!(v >= 0 && v < (a.options || []).length) || Math.floor(v) !== v) return { ok: false, error: 'בחרו תשובה.' };
      item.v = v;
      item.r = clean_(d.reason).slice(0, 140);
    }
    props.setProperty(key, JSON.stringify(item));
    return { ok: true, mine: item.v, reason: item.r || '', results: actResults_(a, false) };

  } finally {
    lock.releaseLock();
  }
}
function actDeleteResponses_(id) {
  var props = PropertiesService.getScriptProperties();
  var prefix = 'ar_' + id + '_';
  Object.keys(props.getProperties()).forEach(function (k) { if (k.indexOf(prefix) === 0) props.deleteProperty(k); });
}
function actStart_(type, prompt, options, questions, anonymous, room) {
  room = liveRoom_(room);
  type = (type === 'poll' || type === 'survey') ? type : 'cloud';
  prompt = clean_(prompt).slice(0, 160);
  if (prompt.length < 3) return { ok: false, error: type === 'survey' ? 'כתבו כותרת לסקר.' : 'כתבו את השאלה לתלמידים.' };
  var qs = [];
  if (type === 'survey') {
    qs = (questions || []).slice(0, 8).map(function (q) {
      var kind = (q && (q.kind === 'choice' || q.kind === 'scale')) ? q.kind : 'text';
      var item = { q: clean_(q && q.q).slice(0, 160), kind: kind };
      if (kind === 'choice') item.options = ((q && q.options) || []).map(function (o) { return clean_(o).slice(0, 40); }).filter(function (o) { return o; }).slice(0, 6);
      return item;
    }).filter(function (q) { return q.q && (q.kind !== 'choice' || q.options.length >= 2); });
    if (!qs.length) return { ok: false, error: 'הוסיפו לפחות שאלה אחת (בשאלת בחירה - לפחות שתי אפשרויות).' };
  }
  var opts = [];
  if (type === 'poll') {
    opts = (options || []).map(function (o) { return clean_(o).slice(0, 40); }).filter(function (o) { return o; }).slice(0, 4);
    if (opts.length < 2) return { ok: false, error: 'צריך לפחות שתי אפשרויות להצבעה.' };
  }
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var m = acts_(), alive = lessons_();
    Object.keys(m).forEach(function (r) {   // פעילות קודמת באותו חדר, ופעילויות של שיעורים שכבר נגמרו - נמחקות עם התשובות
      if (r === room || (r && !alive[r])) { actDeleteResponses_(m[r].id); delete m[r]; }
    });
    var a = { id: Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36), type: type, prompt: prompt, options: opts, questions: qs,
              anonymous: type === 'survey' && !!anonymous, open: true, created: Date.now(), room: room };
    m[room] = a;
    saveActs_(m);
    return { ok: true, activity: actPublic_(a), results: actResults_(a, true) };
  } finally {
    lock.releaseLock();
  }
}
function actOpen_(open, room) {
  room = liveRoom_(room);
  var m = acts_();
  var a = m[room];
  if (!a) return { ok: false, error: 'אין פעילות פעילה' };
  a.open = open;
  saveActs_(m);
  return { ok: true, activity: actPublic_(a) };
}
function actClear_(room) {
  room = liveRoom_(room);
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var m = acts_();
    if (m[room]) { actDeleteResponses_(m[room].id); delete m[room]; saveActs_(m); }
    return { ok: true };
  } finally {
    lock.releaseLock();
  }
}

// ---------- סקר בתוך דף לימוד ----------
// כל סקר נשמר במאפיין אחד: PP_<מזהה הסקר> = { מזהה תלמיד: מספר האפשרות }.
// תלמיד מצביע פעם אחת ואינו רואה את התוצאות; המורה רואה אותן (ומאפס) עם הסיסמה.
function pagePollKey_(poll) {
  var id = String(poll || '').replace(/[^\w-]/g, '').slice(0, 60);
  return id ? 'PP_' + id : '';
}
function pagePollVote_(d) {
  var key = pagePollKey_(d.poll);
  var sid = String(d.sid || '').replace(/[^\w-]/g, '').slice(0, 40);
  var v = Number(d.option);
  if (!key || !sid) return { ok: false, error: 'חסר מזהה' };
  if (!(v >= 0 && v < 6) || Math.floor(v) !== v) return { ok: false, error: 'בחרו תשובה.' };
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(8000)) return { ok: false, error: 'השרת עמוס. נסו שוב.' };
  try {
    var votes = getJson_(key) || {};
    if (votes.hasOwnProperty(sid)) return { ok: true, already: true, mine: votes[sid] };
    if (Object.keys(votes).length >= 300) return { ok: false, error: 'הסקר מלא.' };
    votes[sid] = v;
    PropertiesService.getScriptProperties().setProperty(key, JSON.stringify(votes));
    return { ok: true, mine: v };
  } finally {
    lock.releaseLock();
  }
}
function pagePollResults_(poll) {
  var key = pagePollKey_(poll);
  if (!key) return { ok: false, error: 'חסר מזהה' };
  var votes = getJson_(key) || {}, counts = [0, 0, 0, 0, 0, 0], total = 0;
  Object.keys(votes).forEach(function (s) { var v = votes[s]; if (v >= 0 && v < 6) { counts[v]++; total++; } });
  return { ok: true, counts: counts, total: total };
}
function pagePollReset_(poll) {
  var key = pagePollKey_(poll);
  if (!key) return { ok: false, error: 'חסר מזהה' };
  PropertiesService.getScriptProperties().deleteProperty(key);
  return { ok: true };
}

// ---------- סיסמה ----------
// ---------- נתוני בוגרים (פרטי - רק עם סיסמת המורה) ----------
// הרשימה יושבת בדרייב (גיליון לעריכה, ובגיבוי הקובץ bogrim-data.json) ולא באתר.
var BOGRIM_DATA_FILE_ID = '1QoC1FAdw4hWfiemlduUUj3rwGwMvniP0';
// קוד המורה (אותו קוד של דפי המחוונים) - שמור רק במאפייני הסקריפט, לא בקוד
function checkAreaCode_(code) {
  var real = PropertiesService.getScriptProperties().getProperty('AREA_CODE');
  return !!real && String(code || '').trim() === String(real).trim();
}

// הנתונים נקראים מגיליון ה-Google Sheets "בוגרים - נתונים (לעריכה)" בדרייב - שם עורכים אותם.
// אם הגיליון לא נמצא, נקרא הקובץ הישן bogrim-data.json (גיבוי).
var BOGRIM_SHEET_ID = '10E6lLy9aYEJPPQRhBB7eBG2yKrZYIVdsVc8_dkc4PVE';
// כותרות העמודות בלשונית "בוגרים" -> שמות השדות שהאתר מכיר. אפשר לשנות את סדר העמודות.
var BOGRIM_COLS_ = { 'מחזור': 'm', 'שנת סיום': 'y', 'שם': 'n', 'מגדר': 'g', 'תאריך לידה': 'b', 'סטטוס שירות': 's',
  'פרטי שירות': 'd', 'קרבי': 'c', 'השכלה': 'e', 'עיסוק נוכחי': 'w', 'הערות שירות': 'sr', 'הערות השכלה': 'ed' };

function bogrimFromSheet_() {
  var ss = null;
  try { ss = SpreadsheetApp.openById(BOGRIM_SHEET_ID); } catch (e) { return null; }
  function rows(name) { var sh = ss.getSheetByName(name); return sh ? sh.getDataRange().getDisplayValues() : []; }
  function t(x) { return String(x == null ? '' : x).trim(); }
  var v = rows('בוגרים');
  if (!v.length) return null;
  var head = v[0].map(function (h) { return BOGRIM_COLS_[t(h)] || ''; });
  var roster = [];
  for (var i = 1; i < v.length; i++) {
    var r = { m: '', y: '', n: '', g: '', s: '', d: '', c: false, e: '', w: '', sr: '', ed: '', b: '' };
    head.forEach(function (k, j) { if (k) r[k] = t(v[i][j]); });
    if (!r.n) continue;   // שורה בלי שם - לא נכנסת
    r.g = r.g === 'בן' ? 'M' : r.g === 'בת' ? 'F' : '';
    r.c = /^(כן|v|✓|✔|true|1)$/i.test(t(r.c));
    roster.push(r);
  }
  var bm = rows('בית המדרש').slice(1).map(function (x) { return t(x[0]); }).filter(function (x) { return x; });
  var sp = rows('ניצוצות').slice(1).map(function (x) { return [t(x[0]), t(x[1])]; }).filter(function (x) { return x[0] || x[1]; });
  return { v: 1, roster: roster, beitMidrash: bm, sparks: sp };
}

function bogrimData_() {
  var fromSheet = bogrimFromSheet_();
  if (fromSheet) return { ok: true, data: fromSheet };
  var f = null;
  try { f = DriveApp.getFileById(BOGRIM_DATA_FILE_ID); } catch (e) {}
  if (!f) {
    var it = DriveApp.getFilesByName('bogrim-data.json');
    if (it.hasNext()) f = it.next();
  }
  if (!f) return { ok: false, error: 'לא נמצא הקובץ bogrim-data.json בדרייב' };
  return { ok: true, data: JSON.parse(f.getBlob().getDataAsString('UTF-8')) };
}

function checkPassword_(pw) {
  var cache = CacheService.getScriptCache();
  var fails = Number(cache.get('pwFails') || 0);
  if (fails >= 10) throw new Error('יותר מדי ניסיונות. נסו שוב בעוד 10 דקות.');
  var real = PropertiesService.getScriptProperties().getProperty('TEACHER_PASSWORD');
  if (!real) throw new Error('עוד לא נקבעה סיסמה (TEACHER_PASSWORD במאפייני הסקריפט).');
  if (String(pw || '') === real) return true;
  cache.put('pwFails', String(fails + 1), 600);
  return false;
}

// ---------- עזר ----------
function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
// ---------- מנתח המילים (ivrit-mila.html): מילים שחיפשו ולא נמצאו ----------
// נשמרת רק המילה עצמה, כמה פעמים חיפשו אותה ומתי לאחרונה. בלי שם, בלי קוד שיעור ובלי פרטים מזהים.
var MILA_MISS_MAX = 250;
function milaMiss_(w) {
  w = String(w || '').replace(/[\u0591-\u05C7]/g, '').replace(/[^\u05D0-\u05EA]/g, '');
  if (w.length < 2 || w.length > 15) return { ok: true };
  var cache = CacheService.getScriptCache();
  var burst = Number(cache.get('milaBurst') || 0);
  if (burst >= 120) return { ok: true };
  cache.put('milaBurst', String(burst + 1), 60);
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) return { ok: true };
  try {
    var m = getJson_('MILA_MISS') || {};
    var day = Math.floor(Date.now() / 86400000);
    var e = m[w] || [0, day];
    e[0] = Number(e[0] || 0) + 1; e[1] = day; m[w] = e;
    var keys = Object.keys(m);
    if (keys.length > MILA_MISS_MAX) {
      keys.sort(function (a, b) { return (m[a][0] - m[b][0]) || (m[a][1] - m[b][1]); });
      keys.slice(0, keys.length - MILA_MISS_MAX).forEach(function (k) { delete m[k]; });
    }
    PropertiesService.getScriptProperties().setProperty('MILA_MISS', JSON.stringify(m));
    return { ok: true };
  } finally {
    lock.releaseLock();
  }
}
function milaMissList_() {
  var m = getJson_('MILA_MISS') || {};
  var list = Object.keys(m).map(function (w) { return { w: w, n: m[w][0], t: m[w][1] * 86400000 }; });
  list.sort(function (a, b) { return (b.n - a.n) || (b.t - a.t); });
  return { ok: true, list: list };
}
function milaMissClear_(words) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(8000)) return { ok: false, error: 'השרת עמוס. נסו שוב.' };
  try {
    var props = PropertiesService.getScriptProperties();
    if (!words || !words.length) { props.deleteProperty('MILA_MISS'); return { ok: true }; }
    var m = getJson_('MILA_MISS') || {};
    words.forEach(function (w) { delete m[String(w)]; });
    props.setProperty('MILA_MISS', JSON.stringify(m));
    return { ok: true };
  } finally {
    lock.releaseLock();
  }
}

function getJson_(key) {
  var v = PropertiesService.getScriptProperties().getProperty(key);
  try { return v ? JSON.parse(v) : null; } catch (e) { return null; }
}
function msg_(err) { return String((err && err.message) || err); }
// ---------- שינויים במערכת של המורה ("המערכת שלי", assets/my-schedule.js) ----------
// המערכת הבסיסית כתובה בקוד האתר. כאן נשמרים רק השינויים שהמורה הכניס באתר:
// perm - שינוי קבוע מתאריך (from) ליום בשבוע d ושעה h; once - שינוי לתאריך אחד (date) ושעה h.
// cell = null - השעה פנויה / בוטלה. רק מקצועות וכיתות - בלי שום מידע על תלמידים.
var SCHED_KINDS_ = { lesson: 1, tutor: 1, role: 1, meet: 1, prep: 1 };
function schedCell_(c) {
  if (c === null) return null;
  if (!c || typeof c !== 'object' || !SCHED_KINDS_[c.kind]) return undefined;
  var out = { kind: c.kind, subject: clean_(c.subject).slice(0, 40), note: clean_(c.note).slice(0, 60) };
  if (!out.subject) return undefined;
  if (c.kind === 'lesson') {
    if (['יא', 'יב', 'both'].indexOf(c.cls) < 0) return undefined;
    out.cls = c.cls;
  }
  return out;
}
function schedEditsGet_() {
  var e = {};
  try { e = JSON.parse(PropertiesService.getScriptProperties().getProperty('SCHED_EDITS') || '{}') || {}; } catch (x) { e = {}; }
  return { ok: true, edits: { perm: e.perm || [], once: e.once || [] } };
}
function schedEditsSave_(edits) {
  edits = edits || {};
  var D = /^\d{4}-\d{2}-\d{2}$/, perm = [], once = [];
  var old = new Date(Date.now() - 120 * 86400000);
  var cut = old.getFullYear() + '-' + ('0' + (old.getMonth() + 1)).slice(-2) + '-' + ('0' + old.getDate()).slice(-2);
  var hourOk = function (h) { return typeof h === 'number' && h % 1 === 0 && h >= 0 && h <= 8; };
  (Array.isArray(edits.perm) ? edits.perm : []).slice(0, 200).forEach(function (x) {
    if (!x || !D.test(String(x.from)) || !hourOk(x.h) || !(typeof x.d === 'number' && x.d % 1 === 0 && x.d >= 0 && x.d <= 4)) return;
    var c = schedCell_(x.cell);
    if (c !== undefined) perm.push({ from: String(x.from), d: x.d, h: x.h, cell: c });
  });
  (Array.isArray(edits.once) ? edits.once : []).slice(0, 300).forEach(function (x) {
    if (!x || !D.test(String(x.date)) || String(x.date) < cut || !hourOk(x.h)) return;   // שינויים ישנים מאוד - נמחקים
    var c = schedCell_(x.cell);
    if (c !== undefined) once.push({ date: String(x.date), h: x.h, cell: c });
  });
  var str = JSON.stringify({ perm: perm, once: once });
  if (str.length > 8500) return { ok: false, error: 'יש יותר מדי שינויים שמורים. מחקו שינויים ישנים ונסו שוב.' };
  PropertiesService.getScriptProperties().setProperty('SCHED_EDITS', str);
  return { ok: true, edits: { perm: perm, once: once } };
}

// ---------- שינויים במערכת של הכיתות (י"א / י"ב) ----------
// מוצגים לכולם (גם לתלמידים) בפס "מערכת הכיתה" בדף הבית - לכן הקריאה פתוחה (classSchedEdits) והשמירה רק למורה.
// לכל כיתה: perm - שינוי קבוע מתאריך (from, יום d 0-5, שעה h); once - לתאריך אחד. cell = { name, detail, mine } או null (אין שיעור).
var SCHED_CLASSES_ = ['יא', 'יב'];
function classSchedCell_(c) {
  if (c === null) return null;
  if (!c || typeof c !== 'object') return undefined;
  var out = { name: clean_(c.name).slice(0, 40), detail: clean_(c.detail).slice(0, 60), mine: c.mine === true };
  return out.name ? out : undefined;
}
function classSchedGet_() {
  var e = {};
  try { e = JSON.parse(PropertiesService.getScriptProperties().getProperty('SCHED_CLS_EDITS') || '{}') || {}; } catch (x) { e = {}; }
  var out = {};
  SCHED_CLASSES_.forEach(function (k) { out[k] = { perm: (e[k] && e[k].perm) || [], once: (e[k] && e[k].once) || [] }; });
  return { ok: true, edits: out };
}
function classSchedSave_(edits) {
  edits = edits || {};
  var D = /^\d{4}-\d{2}-\d{2}$/, out = {};
  var old = new Date(Date.now() - 120 * 86400000);
  var cut = old.getFullYear() + '-' + ('0' + (old.getMonth() + 1)).slice(-2) + '-' + ('0' + old.getDate()).slice(-2);
  var hourOk = function (h) { return typeof h === 'number' && h % 1 === 0 && h >= 0 && h <= 8; };
  SCHED_CLASSES_.forEach(function (k) {
    var src = edits[k] || {}, perm = [], once = [];
    (Array.isArray(src.perm) ? src.perm : []).slice(0, 150).forEach(function (x) {
      if (!x || !D.test(String(x.from)) || !hourOk(x.h) || !(typeof x.d === 'number' && x.d % 1 === 0 && x.d >= 0 && x.d <= 5)) return;
      var c = classSchedCell_(x.cell);
      if (c !== undefined) perm.push({ from: String(x.from), d: x.d, h: x.h, cell: c });
    });
    (Array.isArray(src.once) ? src.once : []).slice(0, 150).forEach(function (x) {
      if (!x || !D.test(String(x.date)) || String(x.date) < cut || !hourOk(x.h)) return;
      var c = classSchedCell_(x.cell);
      if (c !== undefined) once.push({ date: String(x.date), h: x.h, cell: c });
    });
    out[k] = { perm: perm, once: once };
  });
  var str = JSON.stringify(out);
  if (str.length > 8500) return { ok: false, error: 'יש יותר מדי שינויים שמורים. מחקו שינויים ישנים ונסו שוב.' };
  PropertiesService.getScriptProperties().setProperty('SCHED_CLS_EDITS', str);
  return { ok: true, edits: out };
}

function clean_(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }
function safe_(s) { return String(s).replace(/[\\\/:*?"<>|]/g, ' ').replace(/\s+/g, ' ').trim(); }
function normName_(s) { return clean_(s).replace(/["'׳״]/g, ''); }
function normTask_(s) { return clean_(s).replace(/["'׳״]/g, '').replace(/[-–—,.:]/g, ' ').replace(/\s+/g, ' ').trim(); }
function normClass_(c) {
  var v = String(c || '').replace(/["'׳״\s.-]/g, '').replace(/[0-9]+$/, '');
  return CLASS_FOLDERS[v] ? v : '';
}
function extension_(fileName, mime) {
  var m = String(fileName || '').match(/\.[A-Za-z0-9]{1,5}$/);
  if (m) return m[0].toLowerCase();
  var map = { 'application/pdf': '.pdf', 'image/jpeg': '.jpg', 'image/png': '.png', 'text/html': '.html',
    'application/msword': '.doc', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx' };
  return map[mime] || '';
}

// ---------- בדיקה ידנית ----------
// בוחרים "בדיקה" ברשימת הפונקציות למעלה ולוחצים "הפעלה".
// ביומן יופיע כמה הגשות נמצאו (אמור להיות בערך 40) ודוגמה של 3 הראשונות.
function בדיקה() {
  var list = listSubmissions_();
  Logger.log('נמצאו ' + list.length + ' הגשות');
  Logger.log(JSON.stringify(list.slice(0, 3), null, 2));
}

function setGrade_(fileId, grade, comment, publishFb, redo) {
  var lock=LockService.getScriptLock();
  if(!lock.tryLock(5000)) return {ok:false,error:"מתבצעת שמירה אחרת. נסו שוב"};
  try {return setGradeUnlocked_(fileId, grade, comment, publishFb, redo);} finally {lock.releaseLock();}
}

function setHidden_(fileId, hidden) {
  var lock=LockService.getScriptLock();
  if(!lock.tryLock(5000)) return {ok:false,error:"מתבצעת שמירה אחרת. נסו שוב"};
  try {return setHiddenUnlocked_(fileId, hidden);} finally {lock.releaseLock();}
}

function acceptSuggested_(ids) {
  var lock=LockService.getScriptLock();
  if(!lock.tryLock(5000)) return {ok:false,error:"מתבצעת שמירה אחרת. נסו שוב"};
  try {return acceptSuggestedUnlocked_(ids);} finally {lock.releaseLock();}
}

// Draft only. These actions run behind the existing teacher password check.
// review metadata comes from the validated grading process, never from pupil input.
function batchReviewCheck_(fb) {
  var reasons = [];
  if (!fb || fb.v !== 1 || !Array.isArray(fb.items) || !fb.items.length)
    return { ready:false, reasons:['לא נמצא משוב מלא ותקין'] };
  var r = fb.review;
  if (!r || r.version !== 1 || r.ready !== true || !Array.isArray(r.reasons) || r.reasons.length)
    reasons.push('המשוב דורש עיון מורה או נוצר לפני בדיקות התקינות החדשות');
  var checks = r && r.checks;
  if (!checks || checks.rubricMatched !== true || checks.complete !== true || checks.scoresValid !== true || checks.evidenceValid !== true)
    reasons.push('אין אישור מלא להתאמת המחוון, שלמות הבדיקה והראיות');
  if (typeof fb.grade !== 'number' || !Number.isInteger(fb.grade) || fb.grade < 0 || fb.grade > 100)
    reasons.push('הציון אינו תקין');
  var expected = r && r.expectedItemIds, ids = Object.create(null), valid = true;
  if (!Array.isArray(expected) || !expected.length || expected.some(function(id){return typeof id !== 'string' || !id;}) || new Set(expected).size !== expected.length)
    valid = false;
  fb.items.forEach(function(x){
    if (!x || typeof x.id !== 'string' || !x.id || ids[x.id] || !['full','partial','miss'].includes(x.s) || typeof x.text !== 'string' || !x.text.trim()) valid = false;
    else ids[x.id] = true;
    if (x && (x.copied === true || x.needsReview === true)) reasons.push('שאלה שסומנה לעיון או חשד להעתקה');
  });
  if (!valid || expected.length !== fb.items.length || expected.some(function(id){return !ids[id];}))
    reasons.push('רשימת השאלות אינה מלאה או כוללת כפילות');
  return {ready:reasons.length === 0,reasons:Array.from(new Set(reasons))};
}

function batchReviewSnapshot_(fb, saved, published, hidden) {
  var text = JSON.stringify({feedback:fb, saved:saved || null, published:published || '', hidden:hidden || ''});
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,text,Utilities.Charset.UTF_8)
    .map(function(b){return ('0'+((b+256)%256).toString(16)).slice(-2);}).join('');
}

function batchReviewOne_(id) {
  var props = PropertiesService.getScriptProperties(), fb = feedbackRead_(id);
  var saved = props.getProperty('grade_'+id), published = props.getProperty('fbpub_'+id), hidden = props.getProperty('hid_'+id);
  var check = batchReviewCheck_(fb), selected = fb && fb.grade;
  if (published === '1') check = {ready:false,reasons:['המשוב כבר פורסם']};
  if (hidden === '1') check = {ready:false,reasons:['העבודה מוסתרת']};
  if (saved) {
    try {
      var old = JSON.parse(saved);
      if (old.g !== '' && old.g != null) {
        if (!/^\d{1,3}$/.test(String(old.g)) || Number(old.g)>100) throw Error('grade');
        selected = Number(old.g); // Preserve a grade the teacher has already changed.
      }
    } catch(e) {check={ready:false,reasons:['הציון השמור דורש עיון']};}
  }
  return {id:id,ready:check.ready,reasons:check.reasons,grade:selected == null ? null : selected,
    snapshot:batchReviewSnapshot_(fb,saved,published,hidden)};
}

function feedbackBatchPreview_(ids) {
  if (!Array.isArray(ids) || ids.length > 30) return {ok:false,error:'בחרו עד 30 עבודות בכל סבב'};
  var seen = {}, rows = [];
  ids.forEach(function(raw){
    var id = String(raw || '');
    if (!/^[\w-]{10,}$/.test(id) || seen[id]) return;
    seen[id]=true;
    try {rows.push(batchReviewOne_(id));}
    catch(e) {rows.push({id:id,ready:false,reasons:['לא הצלחנו לקרוא את המשוב'],grade:null});}
  });
  return {ok:true,rows:rows};
}

function approveFeedbackBatch_(entries, confirmed) {
  if (!confirmed || !Array.isArray(entries) || !entries.length || entries.length > 30)
    return {ok:false,error:'נדרש אישור מפורש לסיכום של עד 30 עבודות'};
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) return {ok:false,error:'מתבצעת שמירה אחרת. נסו שוב בעוד רגע'};
  var done=[], failed=[], seen={};
  try {
    entries.forEach(function(entry){
      var id=entry && String(entry.id || '');
      if (!/^[\w-]{10,}$/.test(id) || seen[id]) {failed.push({id:id,error:'מזהה לא תקין או כפול'});return;}
      seen[id]=true;
      try {
        var fresh=batchReviewOne_(id);
        if (!fresh.ready || !entry.snapshot || fresh.snapshot !== entry.snapshot) {
          failed.push({id:id,error:'המשוב או הציון השתנו, או שהעבודה דורשת עיון. רעננו את הסיכום'});return;
        }
        var props=PropertiesService.getScriptProperties(), saved=props.getProperty('grade_'+id), comment='';
        if(saved) comment=JSON.parse(saved).c || '';
        var result=setGradeUnlocked_(id,String(fresh.grade),comment,true);
        if (!result.ok || result.fbPublished !== true) throw Error('save');
        done.push({id:id,grade:result.grade});
      } catch(e) {failed.push({id:id,error:'לא הצלחנו לשמור. בדקו את מצב העבודה לפני ניסיון נוסף'});}
    });
  } finally {lock.releaseLock();}
  return {ok:true,done:done,failed:failed};
}

// Pure self-test: does not read or write student submissions, Drive or properties.
function batchReviewSelfTest() {
  var fb={v:1,grade:60,items:[{id:'q1',s:'partial',text:'תשובת דמה'}],review:{version:1,ready:true,reasons:[],expectedItemIds:['q1'],checks:{rubricMatched:true,complete:true,scoresValid:true,evidenceValid:true}}};
  if(!batchReviewCheck_(fb).ready) throw Error('valid');
  fb.grade=0;if(!batchReviewCheck_(fb).ready)throw Error('low grade');
  fb.grade=101;if(batchReviewCheck_(fb).ready)throw Error('invalid grade');
  fb.grade=60;fb.items[0].needsReview=true;if(batchReviewCheck_(fb).ready)throw Error('review flag');
  fb.items[0].needsReview=false;delete fb.review;if(batchReviewCheck_(fb).ready)throw Error('legacy');
  console.log('Batch review self-test: 5 pure checks passed; no submissions read or changed.');
  return {ok:true,checks:5};
}

