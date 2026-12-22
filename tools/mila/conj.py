# -*- coding: utf-8 -*-
"""מנוע הטיה: מייצר את כל הצורות בכתיב מלא (בלי ניקוד) לשורש+בניין+גזרה.
תבנית: 1,2,3,4 = אותיות השורש. (י) = אות שאפשר לכתוב או לא (שתי הצורות נכנסות)."""
import re, itertools
FIN = {'ך':'כ','ם':'מ','ן':'נ','ף':'פ','ץ':'צ'}
TOFIN = {'כ':'ך','מ':'ם','נ':'ן','פ':'ף','צ':'ץ'}
def nofin(s): return ''.join(FIN.get(c,c) for c in s)
def fin(s):
    s = nofin(s)
    return s[:-1] + TOFIN.get(s[-1], s[-1]) if s else s

PAST = [('1s','תי'),('2ms','ת'),('2fs','ת'),('1p','נו'),('2mp','תם'),('2fp','תן')]
FUT = [('1s','א',''),('2ms','ת',''),('2fs','ת','י'),('3ms','י',''),('3fs','ת',''),('1p','נ',''),('2mp','ת','ו'),('3mp','י','ו'),('2fp','ת','נה')]
IMP = [('ms',''),('fs','י'),('mp','ו'),('fp','נה')]

def expand(t):
    """'ת(י)כתב' -> ['תיכתב','תכתב']"""
    parts = re.split(r'(\([^)]*\))', t)
    opts = [[p[1:-1], ''] if p.startswith('(') else [p] for p in parts]
    return list(dict.fromkeys(''.join(x) for x in itertools.product(*opts)))

def fill(t, r):
    return ''.join(r[int(c)-1] if c in '1234' else c for c in t)

def join_suf(stem, suf):
    # נ+נו -> נו, ת+תי -> תי (שבתי, זימנו)
    if stem.endswith('נ') and suf.startswith('נ'): return stem + suf[1:]
    if stem.endswith('ת') and suf.startswith('ת'): return stem + suf[1:]
    return stem + suf

def build(T, r):
    """T: מילון תבניות. מחזיר רשימת (צורה, זמן, גוף)."""
    out = []
    def add(t, tense, pers):
        for x in expand(fill(t, r)): out.append((x, tense, pers))
    if 'past3' in T:
        add(T['past3'], 'past', '3ms')
        for p, s in PAST:
            for st in expand(T['pastc']): out += [(join_suf(fill(x, r), s), 'past', p) for x in [st]]
        add(T.get('past3f', T['pastv'] + 'ה'), 'past', '3fs')
        add(T.get('past3p', T['pastv'] + 'ו'), 'past', '3p')
    if 'pres' in T:
        for pers, t in zip(['ms','fs','mp','fp'], T['pres']): add(t, 'pres', pers)
    if 'futc' in T:
        for pers, pre, suf in FUT:
            st = T['futn'] if suf == 'נה' else (T['futv'] if suf in ('י','ו') else T['futc'])
            P = T.get('pre', {}).get(pre, pre)
            add(P + st + ('' if suf == 'נה' else suf), 'fut', pers)
    if 'impc' in T:
        for pers, suf in IMP:
            st = T['impn'] if suf == 'נה' else (T['impv'] if suf else T['impc'])
            add(st + ('' if suf == 'נה' else suf), 'imp', pers)
    if 'inf' in T: add(T['inf'], 'inf', '')
    if 'pail' in T:
        for pers, t in zip(['ms','fs','mp','fp'], T['pail']): add(t, 'pail', pers)
    return out

NIF_PRE = {'א':'א(י)','ת':'ת(י)','י':'י(י)','נ':'נ(י)'}

def templates(b, g, flags=()):
    A = 'A' in flags   # עתיד בתבנית יִפְעַל (ילמד, ישמע)
    if g == 'kf' and b in ('piel', 'pual', 'hitpael'): return templates(b, 'sh', flags)   # בירר, הסתבב
    if g == 'kfp': return templates(b, 'aw', flags)   # פולל/התפולל של כפולים: דובב, התגונן
    if g == 'kf' and 'S' in flags and b in ('kal', 'nifal'): return templates(b, 'sh', flags)   # כפולים שנוטים כשלמים: מָדַד
    if g == 'pyy':   # הֵיטִיב, מֵיטִיב: הי׳ נשארת בהפעיל
        T = templates(b, 'py', flags)
        return {k: v.replace('ו2', 'י2') if isinstance(v, str) else [x.replace('ו2', 'י2') for x in v] if isinstance(v, list) else v for k, v in T.items()}
    if g == 'pyc': return templates(b, 'pn' if b in ('hifil', 'hufal') else 'py', flags)   # פי"צ: הִצִּיג, הֻצַּג
    if g == 'pylh':   # פ"י + ל"י: הוֹדָה, יוֹדֶה, לְהוֹדוֹת
        T = templates(b, 'lh', flags)
        rep = 'ו' if b == 'hifil' else ''
        return {k: (v.replace('1', rep) if isinstance(v, str) else [x.replace('1', rep) for x in v]) if k != 'pre' else v for k, v in T.items()}
    if g == 'pnlh':   # פ"נ + ל"י: הִטָּה, מֻטֶּה, לְהַטּוֹת
        T = templates(b, 'lh', flags)
        if b not in ('hifil', 'hufal'): return T
        return {k: (v.replace('1', '') if isinstance(v, str) else [x.replace('1', '') for x in v]) if k != 'pre' else v for k, v in T.items()}
    if g == 'kf':  # כפולים (ע"ע): 1 = פ׳ השורש, 2 = האות הכפולה
        if b == 'kal':
            return dict(past3='12', pastc='12(ו)', pastv='12',
                        pres=['12','12ה','12ים','12ות'],
                        futc='1ו2', futv='1ו2', futn='1ו2ינה',
                        impc='1ו2', impv='1ו2', impn='1ו2ינה', inf='ל1ו2')
        if b == 'nifal':
            return dict(past3='נ12', pastc='נ12(ו)', pastv='נ12',
                        pres=['נ12','נ12ה','נ12ים','נ12ות'],
                        pre=NIF_PRE, futc='12', futv='12', futn='12ינה',
                        impc='הי12', impv='הי12', impn='הי12ינה', inf='להי12')
        if b == 'hifil':
            return dict(past3='ה12', pastc='ה(י)12(ו)', pastv='ה12',
                        pres=['מ12','מ(י)12ה','מ(י)12ים','מ(י)12ות'],
                        futc='12', futv='12', futn='12נה',
                        impc='ה12', impv='ה12', impn='ה12נה', inf='לה12')
        if b == 'hufal':
            return dict(past3='הו12', pastc='הו12', pastv='הו12',
                        pres=['מו12','מו12ה','מו12ים','מו12ות'],
                        futc='ו12', futv='ו12', futn='ו12נה')
    if g in ('sh','la'):   # שלמים; ל"א נוטה כמו שלמים בכתיב (העתיד בתבנית יִקְרָא)
        A = A or g == 'la'
        if b == 'kal':
            return dict(past3='123', pastc='123', pastv='123',
                        pres=['1ו23','1ו23ת','1ו23ים','1ו23ות'],
                        futc='123' if A else '12ו3', futv='123', futn='123נה' if A else '12ו3נה',
                        impc='123' if A else '12ו3', impv='123', impn='123נה' if A else '12ו3נה',
                        inf='ל12ו3', pail=['12ו3','12ו3ה','12ו3ים','12ו3ות'])
        if b == 'nifal':
            return dict(past3='נ123', pastc='נ123', pastv='נ123',
                        pres=['נ123','נ123ת','נ123ים','נ123ות'],
                        pre=NIF_PRE, futc='123', futv='123', futn='123נה',
                        impc='הי123', impv='הי123', impn='הי123נה', inf='להי123')
        if b == 'piel':
            return dict(past3='1(י)23', pastc='1(י)23', pastv='1(י)23',
                        pres=['מ123','מ123ת','מ123ים','מ123ות'],
                        futc='123', futv='123', futn='123נה',
                        impc='123', impv='123', impn='123נה', inf='ל123')
        if b == 'pual':
            return dict(past3='1ו23', pastc='1ו23', pastv='1ו23',
                        pres=['מ1ו23','מ1ו23ת','מ1ו23ים','מ1ו23ות'],
                        futc='1ו23', futv='1ו23', futn='1ו23נה')
        if b == 'hifil':
            return dict(past3='ה12י3', pastc='ה123', pastv='ה12י3',
                        pres=['מ12י3','מ12י3ה','מ12י3ים','מ12י3ות'],
                        futc='12י3', futv='12י3', futn='123נה',
                        impc='ה123', impv='ה12י3', impn='ה123נה', inf='לה12י3')
        if b == 'hufal':
            return dict(past3='הו123', pastc='הו123', pastv='הו123',
                        pres=['מו123','מו123ת','מו123ים','מו123ות'],
                        futc='ו123', futv='ו123', futn='ו123נה')
        if b == 'hitpael':
            return dict(past3='הX23', pastc='הX23', pastv='הX23',
                        pres=['מX23','מX23ת','מX23ים','מX23ות'],
                        futc='X23', futv='X23', futn='X23נה',
                        impc='הX23', impv='הX23', impn='הX23נה', inf='להX23')
    if g == 'm':   # מרובעים
        if b == 'piel':
            return dict(past3='1234', pastc='1234', pastv='1234',
                        pres=['מ1234','מ1234ת','מ1234ים','מ1234ות'],
                        futc='1234', futv='1234', futn='1234נה',
                        impc='1234', impv='1234', impn='1234נה', inf='ל1234')
        if b == 'pual':
            return dict(past3='1ו234', pastc='1ו234', pastv='1ו234',
                        pres=['מ1ו234','מ1ו234ת','מ1ו234ים','מ1ו234ות'],
                        futc='1ו234', futv='1ו234', futn='1ו234נה')
        if b == 'hitpael':
            return dict(past3='הX234', pastc='הX234', pastv='הX234',
                        pres=['מX234','מX234ת','מX234ים','מX234ות'],
                        futc='X234', futv='X234', futn='X234נה',
                        impc='הX234', impv='הX234', impn='הX234נה', inf='להX234')
    if g == 'pn':  # חסרי פ"נ: הנ׳ נבלעת בעתיד הקל, בהפעיל ובהופעל
        if b == 'kal':
            return dict(past3='נ23', pastc='נ23', pastv='נ23',
                        pres=['נו23','נו23ת','נו23ים','נו23ות'],
                        futc='(י)23' if A else '(י)2ו3', futv='(י)23', futn='(י)23נה' if A else '(י)2ו3נה',
                        impc='23' if A else 'נ2ו3', impv='23' if A else 'נ23', impn='23נה' if A else 'נ2ו3נה',
                        inf='ל(י)2ו3', pail=['נ2ו3','נ2ו3ה','נ2ו3ים','נ2ו3ות'])
        if b == 'nifal':
            return dict(past3='נ(י)23', pastc='נ(י)23', pastv='נ(י)23',
                        pres=['נ(י)23','נ(י)23ת','נ(י)23ים','נ(י)23ות'],
                        pre=NIF_PRE, futc='נ23', futv='נ23', futn='נ23נה',
                        impc='הינ23', impv='הינ23', impn='הינ23נה', inf='להינ23')
        if b == 'hifil':
            return dict(past3='ה2י3', pastc='ה23', pastv='ה2י3',
                        pres=['מ2י3','מ2י3ה','מ2י3ים','מ2י3ות'],
                        futc='2י3', futv='2י3', futn='23נה',
                        impc='ה23', impv='ה2י3', impn='ה23נה', inf='לה2י3')
        if b == 'hufal':
            return dict(past3='הו23', pastc='הו23', pastv='הו23',
                        pres=['מו23','מו23ת','מו23ים','מו23ות'],
                        futc='ו23', futv='ו23', futn='ו23נה')
        return templates(b, 'sh', flags)
    if g == 'py':  # נחי פ"י/ו
        if b == 'kal':
            return dict(past3='123', pastc='123', pastv='123',
                        pres=['1ו23','1ו23ת','1ו23ים','1ו23ות'],
                        futc='23', futv='23', futn='23נה',
                        impc='23', impv='23', impn='23נה', inf='ל23ת')
        if b == 'nifal':
            return dict(past3='נו23', pastc='נו23', pastv='נו23',
                        pres=['נו23','נו23ת','נו23ים','נו23ות'],
                        pre={'א':'א(י)','ת':'תי','י':'יי','נ':'ני'}, futc='וו23', futv='וו23', futn='וו23נה',
                        impc='היוו23', impv='היוו23', impn='היוו23נה', inf='להיוו23')
        if b == 'hifil':
            return dict(past3='הו2י3', pastc='הו23', pastv='הו2י3',
                        pres=['מו2י3','מו2י3ה','מו2י3ים','מו2י3ות'],
                        futc='ו2י3', futv='ו2י3', futn='ו23נה',
                        impc='הו23', impv='הו2י3', impn='הו23נה', inf='להו2י3')
        if b == 'hufal':
            return dict(past3='הו23', pastc='הו23', pastv='הו23',
                        pres=['מו23','מו23ת','מו23ים','מו23ות'],
                        futc='ו23', futv='ו23', futn='ו23נה')
        if b == 'hitpael':
            return dict(past3='התיי23', pastc='התיי23', pastv='התיי23',
                        pres=['מתיי23','מתיי23ת','מתיי23ים','מתיי23ות'],
                        futc='תיי23', futv='תיי23', futn='תיי23נה',
                        impc='התיי23', impv='התיי23', impn='התיי23נה', inf='להתיי23')
    if g == 'aw':  # נחי ע"ו/י: 2 = האות האמצעית (ו או י)
        if b == 'kal':
            return dict(past3='13', pastc='13', pastv='13',
                        pres=['13','13ה','13ים','13ות'],
                        futc='123', futv='123', futn='123נה',
                        impc='123', impv='123', impn='123נה', inf='ל123')
        if b == 'nifal':
            return dict(past3='נ1ו3', pastc='נ1ו3', pastv='נ1ו3',
                        pres=['נ1ו3','נ1ו3ה','נ1ו3ים','נ1ו3ות'],
                        pre=NIF_PRE, futc='1ו3', futv='1ו3', futn='1ו3נה',
                        impc='הי1ו3', impv='הי1ו3', impn='הי1ו3נה', inf='להי1ו3')
        if b == 'hifil':
            return dict(past3='ה1י3', pastc='ה13', pastv='ה1י3',
                        pres=['מ1י3','מ1י3ה','מ1י3ים','מ1י3ות'],
                        futc='1י3', futv='1י3', futn='13נה',
                        impc='ה13', impv='ה1י3', impn='ה13נה', inf='לה1י3')
        if b == 'hufal':
            return dict(past3='הו13', pastc='הו13', pastv='הו13',
                        pres=['מו13','מו13ת','מו13ים','מו13ות'],
                        futc='ו13', futv='ו13', futn='ו13נה')
        if b == 'piel':   # פולל: כונן
            return dict(past3='1ו33', pastc='1ו33', pastv='1ו33',
                        pres=['מ1ו33','מ1ו33ת','מ1ו33ים','מ1ו33ות'],
                        futc='1ו33', futv='1ו33', futn='1ו33נה',
                        impc='1ו33', impv='1ו33', impn='1ו33נה', inf='ל1ו33')
        if b == 'hitpael':  # התפולל: התכונן, התבונן
            return dict(past3='הת1ו33', pastc='הת1ו33', pastv='הת1ו33',
                        pres=['מת1ו33','מת1ו33ת','מת1ו33ים','מת1ו33ות'],
                        futc='ת1ו33', futv='ת1ו33', futn='ת1ו33נה',
                        impc='הת1ו33', impv='הת1ו33', impn='הת1ו33נה', inf='להת1ו33')
    if g == 'lh':  # נחי ל"י/ה
        if b == 'kal':
            return dict(past3='12ה', pastc='12י', pastv='12', past3f='12תה',
                        pres=['1ו2ה','1ו2ה','1ו2ים','1ו2ות'],
                        futc='12ה', futv='12', futn='12ינה',
                        impc='12ה', impv='12', impn='12ינה', inf='ל12ות',
                        pail=['12וי','12ויה','12ויים','12ויות'])
        if b == 'nifal':
            return dict(past3='נ12ה', pastc='נ12י', pastv='נ12', past3f='נ12תה',
                        pres=['נ12ה','נ12ית','נ12ים','נ12ות'],
                        pre=NIF_PRE, futc='12ה', futv='12', futn='12ינה',
                        impc='הי12ה', impv='הי12', impn='הי12ינה', inf='להי12ות')
        if b == 'piel':
            return dict(past3='1(י)2ה', pastc='1(י)2י', pastv='1(י)2', past3f='1(י)2תה',
                        pres=['מ12ה','מ12ה','מ12ים','מ12ות'],
                        futc='12ה', futv='12', futn='12ינה',
                        impc='12ה', impv='12', impn='12ינה', inf='ל12ות')
        if b == 'pual':
            return dict(past3='1ו2ה', pastc='1ו2י', pastv='1ו2', past3f='1ו2תה',
                        pres=['מ1ו2ה','מ1ו2ה','מ1ו2ים','מ1ו2ות'],
                        futc='1ו2ה', futv='1ו2', futn='1ו2ינה')
        if b == 'hifil':
            return dict(past3='ה12ה', pastc='ה12י', pastv='ה12', past3f='ה12תה',
                        pres=['מ12ה','מ12ה','מ12ים','מ12ות'],
                        futc='12ה', futv='12', futn='12ינה',
                        impc='ה12ה', impv='ה12', impn='ה12ינה', inf='לה12ות')
        if b == 'hufal':
            return dict(past3='הו12ה', pastc='הו12י', pastv='הו12', past3f='הו12תה',
                        pres=['מו12ה','מו12ה','מו12ים','מו12ות'],
                        futc='ו12ה', futv='ו12', futn='ו12ינה')
        if b == 'hitpael':
            return dict(past3='הX2ה', pastc='הX2י', pastv='הX2', past3f='הX2תה',
                        pres=['מX2ה','מX2ה','מX2ים','מX2ות'],
                        futc='X2ה', futv='X2', futn='X2ינה',
                        impc='הX2ה', impv='הX2', impn='הX2ינה', inf='להX2ות')
    raise ValueError((b, g))

def hit_x(c1):
    """הִתְפַּעֵל: ת׳ ההתפעל מתחלפת או נטמעת לפני שורקות: הסתפר, השתמש, הצטלם, הזדקן"""
    if c1 in 'סש': return c1 + 'ת'
    if c1 == 'צ': return 'צט'
    if c1 == 'ז': return 'זד'
    return 'ת' + c1

def conjugate(root, b, g, flags=(), over=None):
    r = list(nofin(root))
    T = dict(templates(b, g, flags))
    if over: T.update(over)
    for k, v in list(T.items()):
        if isinstance(v, str): T[k] = v.replace('X', hit_x(r[0]))
        elif isinstance(v, list): T[k] = [x.replace('X', hit_x(r[0])) for x in v]
    if g == 'aw':   # בע"ו/י האות האמצעית היא ו או י (קום / שיר)
        mid = r[1]
        for k in ('futc','futv','futn','impc','impv','impn','inf'):
            if k in T and b == 'kal': T[k] = T[k].replace('123', '1'+('ו' if mid=='ו' else 'י')+'3')
        r = [r[0], mid, r[2]]
    if g in ('lh', 'pnlh') and r[1] == 'ו':   # ו׳ עיצורית: הִשְׁוָה = השווה
        T = {k: (v.replace('2', '2(ו)') if isinstance(v, str) else [x.replace('2', '2(ו)') for x in v]) if k != 'pre' else v for k, v in T.items()}
    if g == 'sh' and b in ('piel', 'pual', 'hitpael') and r[1] == 'ו':   # כיוון, מתכוון
        T = {k: (v.replace('2', '2(ו)') if isinstance(v, str) else [x.replace('2', '2(ו)') for x in v]) if k != 'pre' else v for k, v in T.items()}
    if g == 'm' and len(r) > 3 and r[2] == 'י':   # י׳ עיצורית: מעוניין, מאופיין
        T = {k: (v.replace('3', '3(י)') if isinstance(v, str) else [x.replace('3', '3(י)') for x in v]) if k != 'pre' else v for k, v in T.items()}
    if 'pre' not in T: T['pre'] = {}
    return [(nofin(f), t, p) for f, t, p in build(T, r)]
