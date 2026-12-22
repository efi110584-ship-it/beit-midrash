# -*- coding: utf-8 -*-
import json, re, sys
from conj import conjugate, nofin, fin, expand
from vconj import vforms
from roots import R
from nouns import N

NIQ = re.compile('[\u0591-\u05C7]')
def strip(s): return NIQ.sub('', s).replace('״','').replace('"','').replace("'",'').replace('׳','')
def key(s): return nofin(strip(s)).replace(' ','')

def to_full(voc):
    """כתיב מלא (בקירוב לכללי האקדמיה) ממילה מנוקדת"""
    out = []
    letters = re.findall(r'([\u05D0-\u05EA])([\u0591-\u05C7]*)', voc)
    for i, (ch, m) in enumerate(letters):
        nxt = letters[i+1] if i+1 < len(letters) else None
        first = i == 0
        if ch == 'ו' and ('\u05B9' in m or ('\u05BC' in m and not re.search('[\u05B0-\u05BB]', m))):
            out.append('ו'); continue                    # חולם מלא / שורוק
        if ch == 'ו' and not first and re.search('[\u05B0-\u05BB]', m.replace('\u05BC','')):
            out.append('וו'); continue                   # ו׳ עיצורית באמצע מילה
        if ch == 'י' and not first and ('\u05BC' in m or re.search('[\u05B1-\u05BB]', m)) and not (out and out[-1].endswith('י')):
            out.append('יי' if '\u05BC' in m or (letters[i-1][1].find('\u05B4') < 0) else 'י'); continue
        if ch == 'י' and not first and ('\u05BC' in m or re.search('[\u05B1-\u05BB]', m)) and out and out[-1].endswith('י'):
            out[-1] = out[-1]; out.append('י'); continue
        out.append(ch)
        if '\u05B9' in m and not (nxt and nxt[0] == 'ו'): out.append('ו')      # חולם חסר
        elif '\u05BB' in m: out.append('ו')                                   # קובוץ
        elif '\u05B4' in m and nxt and nxt[0] != 'י' and ('\u05B0' not in nxt[1] or '\u05BC' in nxt[1]):
            out.append('י')                                                    # חיריק לפני תנועה
    return ''.join(out)

def variants(voc):
    s = {key(voc), key(to_full(voc))}
    return [x for x in s if x]

SIN = {'שים': (0,), 'עשה': (1,), 'שנא': (0,), 'חפש': (2,), 'נשג': (1,), 'שכר': (0,)}
VCHK = []
# צורות חריגות (מנוקדות) שהתבניות לא מכסות
VFIX = {
 ('נתן','kal'): {('past','1s'):'נָתַתִּי',('past','2ms'):'נָתַתָּ',('past','2fs'):'נָתַתְּ',('past','1p'):'נָתַנּוּ',('past','2mp'):'נְתַתֶּם',('past','2fp'):'נְתַתֶּן',
   ('fut','1s'):'אֶתֵּן',('fut','2ms'):'תִּתֵּן',('fut','3ms'):'יִתֵּן',('fut','3fs'):'תִּתֵּן',('fut','1p'):'נִתֵּן',('fut','2fp'):'תִּתֵּנָּה',
   ('imp','ms'):'תֵּן',('imp','fs'):'תְּנִי',('imp','mp'):'תְּנוּ',('imp','fp'):'תֵּנָּה'},
 ('מות','kal'): {('past','3ms'):'מֵת',('past','1s'):'מַתִּי',('past','2ms'):'מַתָּ',('past','2fs'):'מַתְּ',('past','1p'):'מַתְנוּ',('past','2mp'):'מַתֶּם',('past','2fp'):'מַתֶּן',('past','3fs'):'מֵתָה',('past','3p'):'מֵתוּ',
   ('pres','ms'):'מֵת',('pres','fs'):'מֵתָה',('pres','mp'):'מֵתִים',('pres','fp'):'מֵתוֹת'},
 ('בוא','kal'): {('fut','2fp'):'תָּבֹאנָה',('imp','fp'):'בֹּאנָה'},
 ('נגע','kal'): {('imp','ms'):'גַּע',('imp','fs'):'גְּעִי',('imp','mp'):'גְּעוּ'},
 ('נסע','kal'): {('imp','ms'):'סַע',('imp','fs'):'סְעִי',('imp','mp'):'סְעוּ'},
 ('ילד','kal'): {('past','3ms'):'יָלַד'},
 ('ראה','hifil'): {('past','3ms'):'הֶרְאָה',('past','1s'):'הֶרְאֵיתִי',('past','2ms'):'הֶרְאֵיתָ',('past','2fs'):'הֶרְאֵית',('past','1p'):'הֶרְאֵינוּ',('past','2mp'):'הֶרְאֵיתֶם',('past','2fp'):'הֶרְאֵיתֶן',('past','3fs'):'הֶרְאֲתָה',('past','3p'):'הֶרְאוּ'},
 ('שנא','kal'): {('past','3ms'):'שָׂנֵא',('past','1s'):'שָׂנֵאתִי',('past','2ms'):'שָׂנֵאתָ',('past','2fs'):'שָׂנֵאת',('past','1p'):'שָׂנֵאנוּ',('past','2mp'):'שְׂנֵאתֶם',('past','2fp'):'שְׂנֵאתֶן'},
 ('גדל','kal'): {('pres','ms'):'גָּדֵל',('pres','fs'):'גְּדֵלָה',('pres','mp'):'גְּדֵלִים',('pres','fp'):'גְּדֵלוֹת'},
 ('מצא','kal'): {('pail','ms'):'מָצוּי',('pail','fs'):'מְצוּיָה',('pail','mp'):'מְצוּיִים',('pail','fp'):'מְצוּיוֹת'},
 ('חזר','kal'): {('fut','1s'):'אֶחֱזֹר',('fut','2ms'):'תַּחֲזֹר',('fut','2fs'):'תַּחַזְרִי',('fut','3ms'):'יַחֲזֹר',('fut','3fs'):'תַּחֲזֹר',('fut','1p'):'נַחֲזֹר',('fut','2mp'):'תַּחַזְרוּ',('fut','3mp'):'יַחַזְרוּ',('fut','2fp'):'תַּחֲזֹרְנָה',
   ('imp','ms'):'חֲזֹר',('imp','fs'):'חִזְרִי',('imp','mp'):'חִזְרוּ'},
}
B_ORDER = ['kal','nifal','piel','pual','hifil','hufal','hitpael']
lex = []          # ערכי שורש+בניין: [שורש, גזרה, בניין, עבר, שם פועל, שם פעולה, פירוש]
idx = {}
def put(k, rec):
    idx.setdefault(k, [])
    if rec not in idx[k]: idx[k].append(rec)

for e in R:
    for b in B_ORDER:
        if b not in e['b']: continue
        past, inf, noun, gloss = e['b'][b]
        g = e['gb'].get(b, e['g'])
        li = len(lex)
        lex.append([e['root'], g, b, past, inf, noun, gloss])
        ov = dict(e['ov'].get(b, {}))
        set_past = ov.pop('set_past', None); inf2 = ov.pop('set_inf2', None)
        over = {k: v for k, v in ov.items()}
        T_over = {}
        drop = []
        for k, v in over.items():
            if v is None or v == []: drop.append(k)
            else: T_over[k] = v
        forms = conjugate(e['root'], b, g, tuple(e['flags']), T_over)
        if 'P' not in e['flags'] and 'pail' not in T_over: forms = [f for f in forms if f[1] != 'pail']
        if 'pail' in drop: forms = [f for f in forms if f[1] != 'pail']
        if 'pres' in drop: forms = [f for f in forms if f[1] != 'pres']
        if 'futc' in drop: forms = [f for f in forms if f[1] != 'fut']
        if 'impc' in drop: forms = [f for f in forms if f[1] != 'imp']
        if 'inf' in drop: forms = [f for f in forms if f[1] != 'inf']
        if set_past is not None:
            forms = [f for f in forms if f[1] != 'past'] + [(nofin(x.split(':')[0]), 'past', x.split(':')[1]) for x in set_past]
        if inf2: forms.append((nofin(inf2), 'inf', ''))
        sin = SIN.get(e['root'], ())
        vf = vforms(nofin(e['root']), b, g, e['flags'], sin)
        vf.update(VFIX.get((e['root'], b), {}))
        if e['root'] == 'יעץ' and b == 'hitpael': vf = {k: v.replace('תְיַע', 'תְיָע') for k, v in vf.items()}   # הִתְיָעֵץ (תשלום דגש)
        if inf: vf[('inf', '')] = inf
        VCHK.append((e['root'], b, past, vf.get(('past', '3ms'))))
        for f, t, p in forms:
            put(nofin(f), [li, t, p, vf.get((t, p), '')])
        if noun:
            for k in variants(noun):
                put(k, [li, 'noun', ''])
                if k.endswith('ה'): put(k[:-1] + 'ת', [li, 'noun', 'c'])   # סמיכות: סגירת, הבנת
                if k.endswith('ה'): put(k[:-1] + 'ות', [li, 'noun', 'p'])   # רבים: בדיקות
                elif not k.endswith('ות'): put(k + 'ימ', [li, 'noun', 'p'])  # רבים: ביטויים, שינויים
nl = []
for n in N:
    ni = len(nl); nl.append(n)
    for k in variants(n['w']) + [key(x) for x in n.get('alt', [])]:
        put(k, ['n', ni])
        if k.endswith('ה'):
            if n['pos'] == 'שם עצם': put(k[:-1] + 'ות', ['n', ni])   # רבים: שגיאות
        elif n['way'] in ('sm', 'bz') and not k.endswith('ת'): put(k + ('מ' if k.endswith('אי') else 'ימ'), ['n', ni])   # רבים: עיתונאים

import unicodedata
NF = lambda x: unicodedata.normalize('NFC', x)
bad = [x for x in VCHK if x[3] and NF(x[3]) != NF(x[2])]
for x in bad: print('PAST3 MISMATCH', x)
data = {'lex': lex, 'nouns': nl, 'idx': idx}
js = '/* נוצר אוטומטית מ-tools/mila (שורשים, בניינים ומילים). לא לערוך ידנית. */\nwindow.BM_MILA=' + json.dumps(data, ensure_ascii=False, separators=(',',':')) + ';\n'
open(sys.argv[1] if len(sys.argv) > 1 else 'assets/ivrit-mila-data.js', 'w', encoding='utf-8').write(js)
print('lex', len(lex), 'nouns', len(nl), 'keys', len(idx), 'bytes', len(js.encode()))
