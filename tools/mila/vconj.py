# -*- coding: utf-8 -*-
"""מנוע ניקוד: לכל צורה שמנוע ההטיה (conj.py) מייצר - הצורה המנוקדת.
תבניות מנוקדות לכל בניין וגזרה + כללים: גרוניות (חטף, תנועת התחילית, תשלום דגש),
פתח גנובה, ל"א נחה, דגש קל בבגדכפ"ת (לפי שווא נח / תחילת מילה)."""
import re
SH, HP, HS, HQ = '\u05B0', '\u05B2', '\u05B1', '\u05B3'
HI, TS, SE, PA, QA, HO, QU, DG = '\u05B4', '\u05B5', '\u05B6', '\u05B7', '\u05B8', '\u05B9', '\u05BB', '\u05BC'
QQ = '\u05C7'          # קמץ קטן
SHIN, SIN = '\u05C1', '\u05C2'
VOW = set([SH, HP, HS, HQ, HI, TS, SE, PA, QA, HO, QU, QQ])
LONG = set([QA, TS, HO])
GUT = set('אהחע')
BGD = set('בגדכפת')
TOFIN = {'כ':'ך','מ':'ם','נ':'ן','פ':'ף','צ':'ץ'}
FIN = {v: k for k, v in TOFIN.items()}

class T:   # אות אחת: האות, סימנים, תג (r1..r4 = אות שורש, p = תחילית/סיומת)
    __slots__ = ('c', 'm', 'tag', 'nolene', 'virt')
    def __init__(s, c, tag): s.c, s.m, s.tag, s.nolene, s.virt = c, [], tag, False, False
    def v(s):
        for x in s.m:
            if x in VOW: return x
        return ''
    def setv(s, x):
        s.m = [y for y in s.m if y not in VOW] + ([x] if x else [])
    def dg(s): return DG in s.m

def parse(tpl, root, sin=()):
    toks = []
    for ch in tpl:
        if ch in '1234':
            i = int(ch) - 1
            t = T(FIN.get(root[i], root[i]), 'r%d' % (i + 1)); toks.append(t)
            if root[i] == 'ש': t.m.append(SIN if i in sin else SHIN)
        elif '\u05D0' <= ch <= '\u05EA':
            toks.append(T(FIN.get(ch, ch), 'p'))
        elif toks:
            toks[-1].m.append(ch)
    return toks

def mater(toks, i):
    """האם האות היא אם קריאה (ו בחולם/שורוק, י אחרי חיריק/צירי, ה/א בסוף בלי תנועה)"""
    t = toks[i]
    if t.c == 'ו' and t.tag == 'p' and (HO in t.m or (DG in t.m and not t.v())): return True
    if t.c == 'י' and not t.v() and not t.dg() and i > 0 and toks[i-1].v() in (HI, TS, SE): return True
    if t.c in 'הא' and not t.v() and not t.dg() and i == len(toks) - 1: return True
    return False

def vowel_before(toks, i):
    """התנועה של ההברה שלפני האות i (מדלג על אם קריאה)"""
    j = i - 1
    while j >= 0:
        t = toks[j]
        if t.c == 'ו' and HO in t.m and not t.v().replace(HO, ''): return HO
        if t.c == 'ו' and DG in t.m and not t.v(): return 'U'          # שורוק
        if mater(toks, j): j -= 1; continue
        if t.c == 'א' and not t.v() and t.tag == 'r3': j -= 1; continue   # א נחה
        return t.v()
    return None

def sheva_na(toks, i):
    if i == 0: return True
    if toks[i].dg() or getattr(toks[i], 'virt', False): return True
    pv = vowel_before(toks, i)
    if pv is None: return True
    if pv == SH: return True
    if pv in LONG or pv == 'U': return True
    j = i - 1
    while j >= 0 and mater(toks, j): j -= 1
    if j >= 0 and toks[j].c == 'י' and toks[j].tag == 'p' and toks[j].v() == '': return True   # חיריק מלא
    if j >= 0 and toks[j].c == 'י' and mater(toks, j): return True
    return False

def vocalize(tpl, root, ctx):
    """ctx: b (בניין), t (זמן), g (גזרה), flags"""
    b, tn, g = ctx['b'], ctx['t'], ctx['g']
    toks = parse(tpl, root, ctx.get('sin', ()))
    if b == 'kal' and tn == 'imp':
        for t in toks:
            if t.tag == 'r3': t.nolene = True
    r = {t.tag: k for k, t in enumerate(toks) if t.tag != 'p'}
    i1 = r.get('r1')
    # 1. תשלום דגש: גרונית או ר׳ אינן מקבלות דגש חזק
    for k, t in enumerate(toks):
        if t.dg() and t.c in 'אהחער' and t.tag != 'p':
            t.m.remove(DG)
            if (t.c in 'הח' or (t.c == 'ע' and b != 'pual')) and b != 'nifal': t.virt = True      # הכפלה תשלומית: מִהֲרָה, הִצְטַעֲרָה
            if (t.c in 'אר' or b == 'nifal' or (t.c == 'ע' and b == 'pual')) and k > 0:
                p = toks[k-1]; pv = p.v()
                p.setv({HI: TS, PA: QA, QU: HO}.get(pv, pv))
    # 2. תנועת התחילית לפני ר1 גרונית שאין לה תנועה מלאה
    if i1 is not None and i1 > 0 and toks[i1].c in GUT and toks[i1].v() in (SH, ''):
        p = toks[i1-1]; pv = p.v()
        if p.tag == 'p':
            if b == 'kal' and tn in ('fut', 'inf') and pv == HI: p.setv(SE if toks[i1].c == 'א' else PA)
            elif b == 'nifal' and tn in ('past', 'pres') and pv == HI: p.setv(PA if (g == 'lh' and toks[i1].c == 'ע') else SE)
            elif b == 'hifil' and tn == 'past' and pv == HI: p.setv(SE)
            elif b == 'hufal' and pv == QU and toks[i1].c in 'עא': p.setv(QQ)
    if b == 'hifil' and tn == 'past' and 'he' in ctx.get('flags', '') and toks[0].c == 'ה': toks[0].setv(SE)
    # 3. ר1 גרונית בשווא נח אחרי תחילית: ע/א -> חטף לפי תנועת התחילית (יַעֲמֹד, הֶעֱמִיד, הָעֳמַד)
    if i1 is not None and i1 > 0 and toks[i1].c in GUT and toks[i1].v() == SH and not sheva_na(toks, i1):
        if toks[i1].c in 'עא' or (toks[i1].c == 'ה' and 'Z' not in ctx.get('flags', '')) or ('H' in ctx.get('flags', '') and toks[i1].c == 'ח'):
            pv = toks[i1-1].v()
            toks[i1].setv({PA: HP, SE: HS, QQ: HQ, QA: HQ}.get(pv, HP))
    # 4. ל"א: א בסוף השורש בלי תנועה (נחה)
    i3 = r.get('r3')
    if i3 is not None and toks[i3].c == 'א' and toks[i3].v() == SH:
        toks[i3].setv('')
        nx = toks[i3+1] if i3 + 1 < len(toks) else None
        p = toks[i3-1]
        if nx is not None and nx.c == 'נ' and i3 + 2 < len(toks) and toks[i3+2].c == 'ה': p.setv(SE)   # תִּקְרֶאנָה
        elif p.v() in (PA, TS, QA): p.setv(QA if b == 'kal' else TS)
    if i3 is not None and toks[i3].c == 'א' and toks[i3].v() == '' and i3 == len(toks) - 1:
        p = toks[i3-1]
        if p.v() == PA: p.setv(QA)
    # בינוני נקבה סגולי: כּוֹתֶבֶת -> שׁוֹמַעַת (ל3 גרונית), קוֹרֵאת (ל"א)
    if i3 is not None and i3 + 1 < len(toks) and toks[i3+1].c == 'ת' and toks[i3].v() == SE and toks[i3-1].v() == SE:
        if toks[i3].c in 'חע': toks[i3].setv(PA); toks[i3-1].setv(PA)
        elif toks[i3].c == 'א': toks[i3].setv(''); toks[i3-1].setv(TS)
    # עבר נוכחת עם ל3 גרונית: שָׁמַעַתְּ
    if i3 is not None and toks[i3].c in 'חע' and toks[i3].v() == SH and i3 + 1 == len(toks) - 1 and toks[-1].c == 'ת' and toks[-1].v() == SH:
        toks[i3].setv(PA)
    # 5. גרונית בשווא נע -> חטף פתח
    for k, t in enumerate(toks):
        if t.c in GUT and t.v() == SH and k != len(toks) - 1 and sheva_na(toks, k):
            t.setv(HS if (t.c == 'א' and k == 0 and ctx.get('t') == 'imp') else HP)
    # 6. חטף לפני שווא -> תנועה מלאה (יַעֲמֹד -> יַעַמְדוּ); חיריק לפני חטף פתח -> פתח
    for k, t in enumerate(toks):
        if t.v() in (HP, HS, HQ) and k + 1 < len(toks) and toks[k+1].v() == SH:
            t.setv({HP: PA, HS: SE, HQ: QQ}[t.v()])
            if k + 2 < len(toks): toks[k+2].nolene = True     # שווא מרחף: יַעַמְדוּ
        if t.v() == HI and k + 1 < len(toks) and toks[k+1].v() == HP and not toks[k+1].virt: t.setv(PA)
    # 7. גרונית בסוף (ח/ע): פתח במקום צירי (יִשָּׁמַע, הַשְׁמַע, יֵדַע) או פתח גנובה (שׁוֹמֵעַ, הִשְׁמִיעַ)
    last = toks[-1]
    if last.c in 'חע' and last.v() == '' and last.tag != 'p':
        pv_tok = toks[-2] if len(toks) > 1 else None
        to_pa = (b == 'nifal' and tn in ('fut', 'imp', 'inf')) or (b == 'hifil' and tn == 'imp') or (b == 'kal' and g == 'py' and tn in ('fut', 'imp'))
        if pv_tok is not None and pv_tok.v() == TS and to_pa: pv_tok.setv(PA)
        elif vowel_before(toks, len(toks) - 1) not in (PA, QA, HP): last.setv(PA)
    # 8. דגש קל בבגדכפ"ת: בתחילת מילה או אחרי שווא נח
    for k, t in enumerate(toks):
        if t.c in BGD and not t.dg():
            if k == 0: t.m.append(DG); continue
            if t.nolene: continue
            p = toks[k-1]
            if p.v() == SH and not sheva_na(toks, k-1) and not mater(toks, k-1): t.m.append(DG)
    # כתיבה: אות + דגש + שין/שׂין + תנועה; אות סופית
    out = []
    for k, t in enumerate(toks):
        c = t.c
        if k == len(toks) - 1: c = TOFIN.get(c, c)
        ms = sorted(t.m, key=lambda x: (0 if x == DG else 1 if x in (SHIN, SIN) else 2))
        if k == len(toks) - 1 and c == 'ך' and not [x for x in ms if x in VOW]: ms.append(SH)
        out.append(c + ''.join(ms))
    import unicodedata
    return unicodedata.normalize('NFC', ''.join(out).replace(QQ, QA))

# ---------- תבניות מנוקדות ----------
# pv = תנועת התחילית בעתיד: (רגילה, לאל"ף של "אני")
def vtemplates(b, g, flags=''):
    A = 'A' in flags or g == 'la'
    if g == 'kf' and b in ('piel', 'pual', 'hitpael'): return vtemplates(b, 'sh', flags)
    if g == 'kfp': return vtemplates(b, 'aw', flags)
    if g == 'kf' and 'S' in flags and b in ('kal', 'nifal'): return vtemplates(b, 'sh', flags)
    if g == 'pyy':
        return dict(past3='הֵי2ִי3', pastc='הֵי2ַ3ְ', past3f='הֵי2ִי3ָה', past3p='הֵי2ִי3וּ',
            pres=['מֵי2ִי3', 'מֵי2ִי3ָה', 'מֵי2ִי3ִים', 'מֵי2ִי3וֹת'],
            pv=(TS, TS), futc='י2ִי3', futv='י2ִי3', futn='י2ֵ3ְ',
            impc='הֵי2ֵ3', impv='הֵי2ִי3', impn='הֵי2ֵ3ְ')
    if g == 'pyc': return vtemplates(b, 'pn' if b in ('hifil', 'hufal') else 'py', flags)
    if g == 'pylh':
        if b == 'hifil':
            return dict(past3='הוֹ2ָה', pastc='הוֹ2ֵי', past3f='הוֹ2ְתָה', past3p='הוֹ2וּ',
                pres=['מוֹ2ֶה', 'מוֹ2ָה', 'מוֹ2ִים', 'מוֹ2וֹת'],
                pv=('', ''), futc='וֹ2ֶה', futv='וֹ2', futn='וֹ2ֶי',
                impc='הוֹ2ֵה', impv='הוֹ2', impn='הוֹ2ֶי')
        if b == 'hufal':
            return dict(past3='הוּ2ָה', pastc='הוּ2ֵי', past3f='הוּ2ְתָה', past3p='הוּ2וּ',
                pres=['מוּ2ֶה', 'מוּ2ָה', 'מוּ2ִים', 'מוּ2וֹת'],
                pv=('', ''), futc='וּ2ֶה', futv='וּ2', futn='וּ2ֶי')
        return vtemplates(b, 'lh', flags)
    if g == 'pnlh':
        if b == 'hifil':
            return dict(past3='הִ2ָּה', pastc='הִ2ֵּי', past3f='הִ2ְּתָה', past3p='הִ2ּוּ',
                pres=['מַ2ֶּה', 'מַ2ָּה', 'מַ2ִּים', 'מַ2ּוֹת'],
                pv=(PA, PA), futc='2ֶּה', futv='2ּ', futn='2ֶּי',
                impc='הַ2ֵּה', impv='הַ2ּ', impn='הַ2ֶּי')
        if b == 'hufal':
            return dict(past3='הֻ2ָּה', pastc='הֻ2ֵּי', past3f='הֻ2ְּתָה', past3p='הֻ2ּוּ',
                pres=['מֻ2ֶּה', 'מֻ2ָּה', 'מֻ2ִּים', 'מֻ2ּוֹת'],
                pv=(QU, QU), futc='2ֶּה', futv='2ּ', futn='2ֶּי')
        return vtemplates(b, 'lh', flags)
    if g == 'kf':
        if b == 'kal':
            return dict(past3='1ַ2', pastc='1ַ2ּוֹ', past3f='1ַ2ָּה', past3p='1ַ2ּוּ',
                pres=['1ַ2', '1ַ2ָּה', '1ַ2ִּים', '1ַ2ּוֹת'],
                pv=(QA, QA), futc='1ֹ2', futv='1ֹ2ּ', futn='1ֻ2ֶּי',
                impc='1ֹ2', impv='1ֹ2ּ', impn='1ֻ2ֶּי')
        if b == 'nifal':
            return dict(past3='נָ1ַ2', pastc='נְ1ַ2ּוֹ', past3f='נָ1ַ2ָּה', past3p='נָ1ַ2ּוּ',
                pres=['נָ1ָ2', 'נְ1ַ2ָּה', 'נְ1ַ2ִּים', 'נְ1ַ2ּוֹת'],
                pv=(HI, SE), futc='1ַּ2', futv='1ַּ2ּ', futn='1ַּ2ֶּי',
                impc='הִ1ַּ2', impv='הִ1ַּ2ּ', impn='הִ1ַּ2ֶּי')
        if b == 'hifil':
            return dict(past3='הֵ1ֵ2', pastc='הֵ1ַ2ְ', past3f='הֵ1ֵ2ָּה', past3p='הֵ1ֵ2ּוּ',
                pres=['מֵ1ֵ2', 'מְ1ִ2ָּה', 'מְ1ִ2ִּים', 'מְ1ִ2ּוֹת'],
                pv=(QA, QA), futc='1ֵ2', futv='1ֵ2ּ', futn='1ֵ2ְ',
                impc='הָ1ֵ2', impv='הָ1ֵ2ּ', impn='הָ1ֵ2ְ')
        if b == 'hufal':
            return dict(past3='הוּ1ַ2', pastc='הוּ1ַ2ְ', past3f='הוּ1ַ2ָּה', past3p='הוּ1ַ2ּוּ',
                pres=['מוּ1ָ2', 'מוּ1ַ2ָּה', 'מוּ1ַ2ִּים', 'מוּ1ַ2ּוֹת'],
                pv=('', ''), futc='וּ1ַ2', futv='וּ1ַ2ּ', futn='וּ1ַ2ְ')
    if g == 'pn' and b == 'nifal':      # נִתַּן, נִצַּל: הנ׳ נבלעת בעבר ובהווה
        return dict(past3='נִ2ַּ3', pastc='נִ2ַּ3ְ', past3f='נִ2ְּ3ָה', past3p='נִ2ְּ3וּ',
            pres=['נִ2ָּ3', 'נִ2ֶּ3ֶת', 'נִ2ָּ3ִים', 'נִ2ָּ3וֹת'],
            pv=(HI, SE), futc='1ָּ2ֵ3', futv='1ָּ2ְ3', futn='1ָּ2ַ3ְ',
            impc='הִ1ָּ2ֵ3', impv='הִ1ָּ2ְ3', impn='הִ1ָּ2ַ3ְ')
    if g in ('sh', 'la', 'pn', 'py') and b in ('piel', 'pual', 'hitpael') or (g in ('sh', 'la') and b in ('kal', 'nifal', 'hifil', 'hufal')) or (g == 'pn' and b == 'nifal'):
        if b == 'kal':
            if g == 'pn' or g == 'py': pass
            else:
                return dict(past3='1ָ2ַ3', pastc='1ָ2ַ3ְ', past2p='1ְ2ַ3ְ', past3f='1ָ2ְ3ָה', past3p='1ָ2ְ3וּ',
                    pres=['1וֹ2ֵ3', '1וֹ2ֶ3ֶת', '1וֹ2ְ3ִים', '1וֹ2ְ3וֹת'],
                    pv=(HI, SE), futc='1ְ2ַ3' if A else '1ְ2ֹ3', futv='1ְ2ְ3', futn='1ְ2ַ3ְ' if A else '1ְ2ֹ3ְ',
                    impc='1ְ2ַ3' if A else '1ְ2ֹ3', impv='1ִ2ְ3', impn='1ְ2ַ3ְ' if A else '1ְ2ֹ3ְ',
                    pail=['1ָ2וּ3', '1ְ2וּ3ָה', '1ְ2וּ3ִים', '1ְ2וּ3וֹת'])
        if b == 'nifal':
            return dict(past3='נִ1ְ2ַ3', pastc='נִ1ְ2ַ3ְ', past3f='נִ1ְ2ְ3ָה', past3p='נִ1ְ2ְ3וּ',
                pres=['נִ1ְ2ָ3', 'נִ1ְ2ֶ3ֶת', 'נִ1ְ2ָ3ִים', 'נִ1ְ2ָ3וֹת'],
                pv=(HI, SE), futc='1ָּ2ֵ3', futv='1ָּ2ְ3', futn='1ָּ2ַ3ְ',
                impc='הִ1ָּ2ֵ3', impv='הִ1ָּ2ְ3', impn='הִ1ָּ2ַ3ְ')
        if b == 'piel':
            return dict(past3='1ִ2ֵּ3', pastc='1ִ2ַּ3ְ', past3f='1ִ2ְּ3ָה', past3p='1ִ2ְּ3וּ',
                pres=['מְ1ַ2ֵּ3', 'מְ1ַ2ֶּ3ֶת', 'מְ1ַ2ְּ3ִים', 'מְ1ַ2ְּ3וֹת'],
                pv=(SH, HP), futc='1ַ2ֵּ3', futv='1ַ2ְּ3', futn='1ַ2ֵּ3ְ',
                impc='1ַ2ֵּ3', impv='1ַ2ְּ3', impn='1ַ2ֵּ3ְ')
        if b == 'pual':
            return dict(past3='1ֻ2ַּ3', pastc='1ֻ2ַּ3ְ', past3f='1ֻ2ְּ3ָה', past3p='1ֻ2ְּ3וּ',
                pres=['מְ1ֻ2ָּ3', 'מְ1ֻ2ֶּ3ֶת', 'מְ1ֻ2ָּ3ִים', 'מְ1ֻ2ָּ3וֹת'],
                pv=(SH, HP), futc='1ֻ2ַּ3', futv='1ֻ2ְּ3', futn='1ֻ2ַּ3ְ')
        if b == 'hifil':
            return dict(past3='הִ1ְ2ִי3', pastc='הִ1ְ2ַ3ְ', past3f='הִ1ְ2ִי3ָה', past3p='הִ1ְ2ִי3וּ',
                pres=['מַ1ְ2ִי3', 'מַ1ְ2ִי3ָה', 'מַ1ְ2ִי3ִים', 'מַ1ְ2ִי3וֹת'],
                pv=(PA, PA), futc='1ְ2ִי3', futv='1ְ2ִי3', futn='1ְ2ֵ3ְ',
                impc='הַ1ְ2ֵ3', impv='הַ1ְ2ִי3', impn='הַ1ְ2ֵ3ְ')
        if b == 'hufal':
            return dict(past3='הֻ1ְ2ַ3', pastc='הֻ1ְ2ַ3ְ', past3f='הֻ1ְ2ְ3ָה', past3p='הֻ1ְ2ְ3וּ',
                pres=['מֻ1ְ2ָ3', 'מֻ1ְ2ֶ3ֶת', 'מֻ1ְ2ָ3ִים', 'מֻ1ְ2ָ3וֹת'],
                pv=(QU, QU), futc='1ְ2ַ3', futv='1ְ2ְ3', futn='1ְ2ַ3ְ')
        if b == 'hitpael':
            return dict(past3='הִX2ֵּ3', pastc='הִX2ַּ3ְ', past3f='הִX2ְּ3ָה', past3p='הִX2ְּ3וּ',
                pres=['מִX2ֵּ3', 'מִX2ֶּ3ֶת', 'מִX2ְּ3ִים', 'מִX2ְּ3וֹת'],
                pv=(HI, SE), futc='X2ֵּ3', futv='X2ְּ3', futn='X2ֵּ3ְ',
                impc='הִX2ֵּ3', impv='הִX2ְּ3', impn='הִX2ֵּ3ְ')
    if g == 'm':
        if b == 'piel':
            return dict(past3='1ִ2ְ3ֵ4', pastc='1ִ2ְ3ַ4ְ', past3f='1ִ2ְ3ְ4ָה', past3p='1ִ2ְ3ְ4וּ',
                pres=['מְ1ַ2ְ3ֵ4', 'מְ1ַ2ְ3ֶ4ֶת', 'מְ1ַ2ְ3ְ4ִים', 'מְ1ַ2ְ3ְ4וֹת'],
                pv=(SH, HP), futc='1ַ2ְ3ֵ4', futv='1ַ2ְ3ְ4', futn='1ַ2ְ3ֵ4ְ',
                impc='1ַ2ְ3ֵ4', impv='1ַ2ְ3ְ4', impn='1ַ2ְ3ֵ4ְ')
        if b == 'pual':
            return dict(past3='1ֻ2ְ3ַ4', pastc='1ֻ2ְ3ַ4ְ', past3f='1ֻ2ְ3ְ4ָה', past3p='1ֻ2ְ3ְ4וּ',
                pres=['מְ1ֻ2ְ3ָ4', 'מְ1ֻ2ְ3ֶ4ֶת', 'מְ1ֻ2ְ3ָ4ִים', 'מְ1ֻ2ְ3ָ4וֹת'],
                pv=(SH, HP), futc='1ֻ2ְ3ַ4', futv='1ֻ2ְ3ְ4', futn='1ֻ2ְ3ַ4ְ')
        if b == 'hitpael':
            return dict(past3='הִX2ְ3ֵ4', pastc='הִX2ְ3ַ4ְ', past3f='הִX2ְ3ְ4ָה', past3p='הִX2ְ3ְ4וּ',
                pres=['מִX2ְ3ֵ4', 'מִX2ְ3ֶ4ֶת', 'מִX2ְ3ְ4ִים', 'מִX2ְ3ְ4וֹת'],
                pv=(HI, SE), futc='X2ְ3ֵ4', futv='X2ְ3ְ4', futn='X2ְ3ֵ4ְ',
                impc='הִX2ְ3ֵ4', impv='הִX2ְ3ְ4', impn='הִX2ְ3ֵ4ְ')
    if g == 'pn':
        if b == 'kal':
            return dict(past3='1ָ2ַ3', pastc='1ָ2ַ3ְ', past2p='1ְ2ַ3ְ', past3f='1ָ2ְ3ָה', past3p='1ָ2ְ3וּ',
                pres=['1וֹ2ֵ3', '1וֹ2ֶ3ֶת', '1וֹ2ְ3ִים', '1וֹ2ְ3וֹת'],
                pv=(HI, SE), futc='2ַּ3' if A else '2ֹּ3', futv='2ְּ3', futn='2ַּ3ְ' if A else '2ֹּ3ְ',
                impc='2ַ3' if A else '1ְ2ֹ3', impv='2ְ3' if A else '1ִ2ְ3', impn='2ַ3ְ' if A else '1ְ2ֹ3ְ',
                pail=['1ָ2וּ3', '1ְ2וּ3ָה', '1ְ2וּ3ִים', '1ְ2וּ3וֹת'])
        if b == 'hifil':
            return dict(past3='הִ2ִּי3', pastc='הִ2ַּ3ְ', past3f='הִ2ִּי3ָה', past3p='הִ2ִּי3וּ',
                pres=['מַ2ִּי3', 'מַ2ִּי3ָה', 'מַ2ִּי3ִים', 'מַ2ִּי3וֹת'],
                pv=(PA, PA), futc='2ִּי3', futv='2ִּי3', futn='2ֵּ3ְ',
                impc='הַ2ֵּ3', impv='הַ2ִּי3', impn='הַ2ֵּ3ְ')
        if b == 'hufal':
            return dict(past3='הֻ2ַּ3', pastc='הֻ2ַּ3ְ', past3f='הֻ2ְּ3ָה', past3p='הֻ2ְּ3וּ',
                pres=['מֻ2ָּ3', 'מֻ2ֶּ3ֶת', 'מֻ2ָּ3ִים', 'מֻ2ָּ3וֹת'],
                pv=(QU, QU), futc='2ַּ3', futv='2ְּ3', futn='2ַּ3ְ')
    if g == 'pn' and b == 'nifal':
        pass
    if g == 'py':
        if b == 'kal':
            return dict(past3='1ָ2ַ3', pastc='1ָ2ַ3ְ', past2p='1ְ2ַ3ְ', past3f='1ָ2ְ3ָה', past3p='1ָ2ְ3וּ',
                pres=['1וֹ2ֵ3', '1וֹ2ֶ3ֶת', '1וֹ2ְ3ִים', '1וֹ2ְ3וֹת'],
                pv=(TS, TS), futc='2ֵ3', futv='2ְ3', futn='2ַ3ְ',
                impc='2ֵ3', impv='2ְ3', impn='2ַ3ְ')
        if b == 'nifal':
            return dict(past3='נוֹ2ַ3', pastc='נוֹ2ַ3ְ', past3f='נוֹ2ְ3ָה', past3p='נוֹ2ְ3וּ',
                pres=['נוֹ2ָ3', 'נוֹ2ֶ3ֶת', 'נוֹ2ָ3ִים', 'נוֹ2ָ3וֹת'],
                pv=(HI, SE), futc='וָּ2ֵ3', futv='וָּ2ְ3', futn='וָּ2ַ3ְ',
                impc='הִוָּ2ֵ3', impv='הִוָּ2ְ3', impn='הִוָּ2ַ3ְ')
        if b == 'hifil':
            return dict(past3='הוֹ2ִי3', pastc='הוֹ2ַ3ְ', past3f='הוֹ2ִי3ָה', past3p='הוֹ2ִי3וּ',
                pres=['מוֹ2ִי3', 'מוֹ2ִי3ָה', 'מוֹ2ִי3ִים', 'מוֹ2ִי3וֹת'],
                pv=('', ''), futc='וֹ2ִי3', futv='וֹ2ִי3', futn='וֹ2ֵ3ְ',
                impc='הוֹ2ֵ3', impv='הוֹ2ִי3', impn='הוֹ2ֵ3ְ')
        if b == 'hufal':
            return dict(past3='הוּ2ַ3', pastc='הוּ2ַ3ְ', past3f='הוּ2ְ3ָה', past3p='הוּ2ְ3וּ',
                pres=['מוּ2ָ3', 'מוּ2ֶ3ֶת', 'מוּ2ָ3ִים', 'מוּ2ָ3וֹת'],
                pv=('', ''), futc='וּ2ַ3', futv='וּ2ְ3', futn='וּ2ַ3ְ')
        if b == 'hitpael':
            return vtemplates('hitpael', 'sh', flags)
    if g == 'aw':
        M = 'וּ' if True else ''
        if b == 'kal':
            return dict(past3='1ָ3', pastc='1ַ3ְ', past3f='1ָ3ָה', past3p='1ָ3וּ',
                pres=['1ָ3', '1ָ3ָה', '1ָ3ִים', '1ָ3וֹת'],
                pv=(QA, QA), futc='1W3', futv='1W3', futn='1N3ְ',
                impc='1W3', impv='1W3', impn='1N3ְ')
        if b == 'hifil':
            return dict(past3='הֵ1ִי3', pastc='הֵ1ַ3ְ', past3f='הֵ1ִי3ָה', past3p='הֵ1ִי3וּ',
                pres=['מֵ1ִי3', 'מְ1ִי3ָה', 'מְ1ִי3ִים', 'מְ1ִי3וֹת'],
                pv=(QA, QA), futc='1ִי3', futv='1ִי3', futn='1ֵ3ְ',
                impc='הָ1ֵ3', impv='הָ1ִי3', impn='הָ1ֵ3ְ')
        if b == 'hufal':
            return dict(past3='הוּ1ַ3', pastc='הוּ1ַ3ְ', past3f='הוּ1ְ3ָה', past3p='הוּ1ְ3וּ',
                pres=['מוּ1ָ3', 'מוּ1ֶ3ֶת', 'מוּ1ָ3ִים', 'מוּ1ָ3וֹת'],
                pv=('', ''), futc='וּ1ַ3', futv='וּ1ְ3', futn='וּ1ַ3ְ')
        if b == 'nifal':
            return dict(past3='נָ1וֹ3', pres=['נָ1וֹ3', 'נְ1וֹ3ָה', 'נְ1וֹ3ִים', 'נְ1וֹ3וֹת'],
                pv=(HI, SE), futc='1ּוֹ3', futv='1ּוֹ3', impc='הִ1ּוֹ3', impv='הִ1ּוֹ3')
        if b == 'piel':
            return dict(past3='1וֹ3ֵ3', pastc='1וֹ3ַ3ְ', past3f='1וֹ3ְ3ָה', past3p='1וֹ3ְ3וּ',
                pres=['מְ1וֹ3ֵ3', 'מְ1וֹ3ֶ3ֶת', 'מְ1וֹ3ְ3ִים', 'מְ1וֹ3ְ3וֹת'],
                pv=(SH, HP), futc='1וֹ3ֵ3', futv='1וֹ3ְ3', futn='1וֹ3ֵ3ְ',
                impc='1וֹ3ֵ3', impv='1וֹ3ְ3', impn='1וֹ3ֵ3ְ')
        if b == 'hitpael':
            return dict(past3='הִתְ1וֹ3ֵ3', pastc='הִתְ1וֹ3ַ3ְ', past3f='הִתְ1וֹ3ְ3ָה', past3p='הִתְ1וֹ3ְ3וּ',
                pres=['מִתְ1וֹ3ֵ3', 'מִתְ1וֹ3ֶ3ֶת', 'מִתְ1וֹ3ְ3ִים', 'מִתְ1וֹ3ְ3וֹת'],
                pv=(HI, SE), futc='תְ1וֹ3ֵ3', futv='תְ1וֹ3ְ3', futn='תְ1וֹ3ֵ3ְ',
                impc='הִתְ1וֹ3ֵ3', impv='הִתְ1וֹ3ְ3', impn='הִתְ1וֹ3ֵ3ְ')
    if g == 'lh':
        if b == 'kal':
            return dict(past3='1ָ2ָה', pastc='1ָ2ִי', past2p='1ְ2ִי', past3f='1ָ2ְתָה', past3p='1ָ2וּ',
                pres=['1וֹ2ֶה', '1וֹ2ָה', '1וֹ2ִים', '1וֹ2וֹת'],
                pv=(HI, SE), futc='1ְ2ֶה', futv='1ְ2', futn='1ְ2ֶי',
                impc='1ְ2ֵה', impv='1ְ2', impn='1ְ2ֶי',
                pail=['1ָ2וּי', '1ְ2וּיָה', '1ְ2וּיִים', '1ְ2וּיוֹת'])
        if b == 'nifal':
            return dict(past3='נִ1ְ2ָה', pastc='נִ1ְ2ֵי', past3f='נִ1ְ2ְתָה', past3p='נִ1ְ2וּ',
                pres=['נִ1ְ2ֶה', 'נִ1ְ2ֵית', 'נִ1ְ2ִים', 'נִ1ְ2וֹת'],
                pv=(HI, SE), futc='1ָּ2ֶה', futv='1ָּ2', futn='1ָּ2ֶי',
                impc='הִ1ָּ2ֵה', impv='הִ1ָּ2', impn='הִ1ָּ2ֶי')
        if b == 'piel':
            return dict(past3='1ִ2ָּה', pastc='1ִ2ִּי', past3f='1ִ2ְּתָה', past3p='1ִ2ּוּ',
                pres=['מְ1ַ2ֶּה', 'מְ1ַ2ָּה', 'מְ1ַ2ִּים', 'מְ1ַ2ּוֹת'],
                pv=(SH, HP), futc='1ַ2ֶּה', futv='1ַ2ּ', futn='1ַ2ֶּי',
                impc='1ַ2ֵּה', impv='1ַ2ּ', impn='1ַ2ֶּי')
        if b == 'pual':
            return dict(past3='1ֻ2ָּה', pastc='1ֻ2ֵּי', past3f='1ֻ2ְּתָה', past3p='1ֻ2ּוּ',
                pres=['מְ1ֻ2ֶּה', 'מְ1ֻ2ָּה', 'מְ1ֻ2ִּים', 'מְ1ֻ2ּוֹת'],
                pv=(SH, HP), futc='1ֻ2ֶּה', futv='1ֻ2ּ', futn='1ֻ2ֶּי')
        if b == 'hifil':
            return dict(past3='הִ1ְ2ָה', pastc='הִ1ְ2ֵי', past3f='הִ1ְ2ְתָה', past3p='הִ1ְ2וּ',
                pres=['מַ1ְ2ֶה', 'מַ1ְ2ָה', 'מַ1ְ2ִים', 'מַ1ְ2וֹת'],
                pv=(PA, PA), futc='1ְ2ֶה', futv='1ְ2', futn='1ְ2ֶי',
                impc='הַ1ְ2ֵה', impv='הַ1ְ2', impn='הַ1ְ2ֶי')
        if b == 'hufal':
            return dict(past3='הֻ1ְ2ָה', pastc='הֻ1ְ2ֵי', past3f='הֻ1ְ2ְתָה', past3p='הֻ1ְ2וּ',
                pres=['מֻ1ְ2ֶה', 'מֻ1ְ2ָה', 'מֻ1ְ2ִים', 'מֻ1ְ2וֹת'],
                pv=(QU, QU), futc='1ְ2ֶה', futv='1ְ2', futn='1ְ2ֶי')
        if b == 'hitpael':
            return dict(past3='הִX2ָּה', pastc='הִX2ֵּי', past3f='הִX2ְּתָה', past3p='הִX2ּוּ',
                pres=['מִX2ֶּה', 'מִX2ָּה', 'מִX2ִּים', 'מִX2ּוֹת'],
                pv=(HI, SE), futc='X2ֶּה', futv='X2ּ', futn='X2ֶּי',
                impc='הִX2ֵּה', impv='הִX2ּ', impn='הִX2ֶּי')
    return None

def vhit(c1):
    if c1 == 'ש': return '1ְתַּ'.replace('1', '1')
    if c1 == 'ס': return '1ְתַּ'
    if c1 == 'צ': return '1ְטַ'
    if c1 == 'ז': return '1ְדַּ'
    return 'תְ1ַ'

PAST_V = [('1s', 'תִי'), ('2ms', 'תָ'), ('2fs', 'תְ'), ('1p', 'נוּ'), ('2mp', 'תֶם'), ('2fp', 'תֶן')]

def vforms(root, b, g, flags='', sin=()):
    """מחזיר מילון (זמן, גוף) -> צורה מנוקדת"""
    T = vtemplates(b, g, flags)
    if not T: return {}
    r = [FIN.get(c, c) for c in root]
    X = vhit(r[0])
    W = 'וּ' if (len(r) > 1 and r[1] == 'ו') else 'ִי'
    if g == 'aw' and r[0] + r[1] + r[2] == 'בוא': W = 'וֹ'
    N = 'ֹ' if (len(r) > 1 and r[1] == 'ו') else 'ִי'
    def tp(s): return s.replace('X', X).replace('W', W).replace('N', N)
    rr = [r[0], r[1], r[2]] + r[3:] if g != 'aw' else [r[0], r[1], r[2]]
    ctxb = dict(b=b, g=g, flags=flags, sin=sin)
    out = {}
    def V(tpl, t, p):
        out[(t, p)] = vocalize(tp(tpl), rr, dict(ctxb, t=t))
    if 'past3' in T:
        V(T['past3'], 'past', '3ms')
        if 'pastc' in T:
            for p, s in PAST_V:
                st = tp(T.get('past2p', T['pastc']) if p in ('2mp', '2fp') else T['pastc'])
                if p == '2fs':
                    s = 'תְּ' if (st.endswith(SH) and not (st.endswith('3' + SH) and rr[2] == 'א')) else 'ת'
                last = '2' if g == 'kf' and b in ('kal', 'nifal', 'hifil', 'hufal') else str(len(rr))
                if st.endswith(last + SH) and ((s.startswith('נ') and rr[-1] == 'נ') or (s.startswith('ת') and rr[-1] == 'ת')):
                    V(st[:-1] + DG + (s[1:].replace(DG, '') if s[0] == 'ת' else s[1:]), 'past', p)   # זִמַּנּוּ, הֵמַתִּי: האות נבלעת בדגש
                else:
                    V(st + s, 'past', p)
        if 'past3f' in T: V(T['past3f'], 'past', '3fs')
        if 'past3p' in T: V(T['past3p'], 'past', '3p')
    if 'pres' in T:
        for p, t in zip(['ms', 'fs', 'mp', 'fp'], T['pres']): V(t, 'pres', p)
    if 'futc' in T:
        pv, pva = T['pv']
        for p, pre, suf in [('1s', 'א', ''), ('2ms', 'ת', ''), ('2fs', 'ת', 'ִי'), ('3ms', 'י', ''), ('3fs', 'ת', ''), ('1p', 'נ', ''), ('2mp', 'ת', 'וּ'), ('3mp', 'י', 'וּ'), ('2fp', 'ת', 'נָה')]:
            st = T.get('futn') if suf == 'נָה' else (T.get('futv') if suf else T['futc'])
            if st is None: continue
            vv = pva if pre == 'א' else pv
            V(pre + vv + st + suf, 'fut', p)
    if 'impc' in T:
        for p, suf in [('ms', ''), ('fs', 'ִי'), ('mp', 'וּ'), ('fp', 'נָה')]:
            st = T.get('impn') if suf == 'נָה' else (T.get('impv') if suf else T['impc'])
            if st is None: continue
            V(st + suf, 'imp', p)
    if 'pail' in T:
        for p, t in zip(['ms', 'fs', 'mp', 'fp'], T['pail']): V(t, 'pail', p)
    return out
