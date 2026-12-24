"""参議院の「議案要旨」から、目的・項目・衆院での修正・施行期日を機械的に抜き出す（AIは使わない）"""
import re,unicodedata
KD={c:i for i,c in enumerate('〇一二三四五六七八九')}
def kn(s):
    if not re.search('[十百千]',s): return ''.join(str(KD[c]) for c in s)
    n=c=0
    for x in s:
        if x in '十百千': n+=(c or 1)*{'十':10,'百':100,'千':1000}[x];c=0
        else: c=KD[x]
    return str(n+c)
K='[〇一二三四五六七八九十百千]+'
def num(s):
    s=re.sub('百分の('+K+')(?!分)',lambda m:kn(m[1])+'％',s)
    s=re.sub(f'({K})分の({K})',lambda m:kn(m[1])+'分の'+kn(m[2]),s)
    s=re.sub(f'({K})(?=(?:年|箇年|月|日|箇月|か月|歳|％|時間|億|万|円|回国会|議席))',lambda m:kn(m[1]),s)
    s=re.sub('([〇一二三四五六七八九十百千]{2,})(?=人|議席|件|名)',lambda m:kn(m[1]),s)
    s=re.sub(r'(?<=[億万])('+K+')',lambda m:kn(m[1]),s)
    return s.replace('箇月','カ月').replace('箇年','カ年')
def paren(s):
    # 用語の定義などの長いかっこ書きを内側から外す
    for _ in range(4):
        t=re.sub(r'（[^（）]*）',lambda m:m[0] if len(m[0])<=12 and not re.search('以下|をいう|という|除く|限る|含む|同じ',m[0]) else '',s)
        if t==s: break
        s=t
    return s
def tail(s):
    s=re.sub(r'(?:もの|こと)と(?:する|し、[^。]{0,3})(?:こと)?。$','。',s)
    s=re.sub(r'(?<=[るいうくすつぬむぶ])(?:もの|こと)。$','。',s)
    s=re.sub(r'(整備|改正|規定)を行う。$',r'\1を行う。',s)
    return s
def short(s,n=110):
    s=re.sub('(?<=[^ -~])[\u3000 ]+(?=[^ -~])','',s)
    s=num(paren(s)); s=re.sub(r'(?<=。).*$','',s,flags=re.S) if '。' in s else s
    s=tail(s)
    if len(s)>n:
        c=s[:n]; j=c.rfind('、'); s=(c[:j] if j>n*.55 else c)+'…'
    return s
TOP=re.compile(r'^(?:第)?([一二三四五六七八九十]{1,3})(?:[、　\s．]|(?=[^\s、一二三四五六七八九十年月日条項号の部定般時人つ]))')
SUB=re.compile(r'^(?:[（(]?[0-9０-９一二三四五六七八九十]{1,2}[)）]|[0-9０-９]{1,2}|[①-⑳])[、．\s　]*')
SKIP=re.compile('^(定義|目的|趣旨|総則|題名|その他|関係法律|罰則|検討|経過措置|雑則)')
DAI=re.compile(r'^第([一二三四五六七八九十]{1,3})[、　\s．]')
def extract(raw):
    raw=raw.replace('(','（').replace(')','）')
    L=[re.sub(r'[\u3000\t ]+$','',l) for l in raw.split('\n')]
    L=[l.strip('\u3000 \t\r') for l in L]; L=[l for l in L if l]
    i=next((k for k,l in enumerate(L) if re.search(r'要旨$',l)),-1); L=L[i+1:]
    if not L: return None
    o={'i':[]};cur=None;want=1;pre=[]
    dai=any(DAI.match(l) for l in L) # 「第一」「第二」が大項目で、「一、」が中項目の書式
    T=DAI if dai else TOP; U=re.compile(SUB.pattern+'|'+TOP.pattern) if dai else SUB
    for l in L:
        l=re.sub(r'(?<=[ぁ-んァ-ヶ一-龥、。])[\u3000 ]+(?=[ぁ-んァ-ヶ一-龥（])','',l) if not U.match(l) and not T.match(l) else l
        if re.match('^なお、',l): o['m']=l; cur=None; continue
        m=T.match(l)
        if m and int(kn(m[1]))==want:
            want+=1; cur=[l[m.end():].strip('、\u3000 '),[]]; o['i'].append(cur); continue
        if cur is None: 
            if 'm' in o: o['m']+=l
            else: pre.append(l)
            continue
        if U.match(l): cur[1].append(U.sub('',l,count=1).strip('\u3000 '))
        elif cur[1] and not cur[1][-1].endswith('。'): cur[1][-1]+=l   # 折り返し
        elif cur[1] or cur[0].endswith('。'): pass                     # ただし書きなど
        elif len(cur[0])<60 and not cur[0].endswith(('、','の','を','に','は')): cur[1].append(l)
        else: cur[0]+=l
    r={}
    p=paren(''.join(pre)); p=re.split(r'。',p)[0]
    p=re.sub(r'(?:、|であり、|であって、)?(?:その)?主な内容は、?次のとおりである$','',p); p=re.sub(r'^本法律案は?、?(?:の)?','',p)
    p=re.sub(r'しようとするもの(?:であり|である)?$','する',p); p=re.sub(r'(?:する|行う|定める|講ずる)もの(?:であり|である)?$',lambda m:m[0].split('もの')[0],p)
    p=re.sub(r'(?:もうとするもの|おうとするもの|うとするもの)(?:であり|である)?$','',p) if len(p)<4 else p
    p=re.sub('^の?主な内容は.*','',p).strip('、')
    for a,b in (('講じようとする','講ずる'),('行おうとする','行う'),('図ろうとする','図る'),('定めようとする','定める'),('設けようとする','設ける'),('改めようとする','改める')): p=re.sub(a+'$',b,p)
    if len(p)>170 and o['i']: p=p[:160].rsplit('、',1)[0]+'…'
    if len(p)>8: r['p']=num(p)+('' if p.endswith('…') else '。')
    out=[]
    for h,s in o['i']:
        full=h+''.join(s)
        if re.search('施行期日|^施行|この法律は、.{0,60}施行する',h) or (not h.endswith('。') and '施行' in h):
            t=next((x for x in [h,*s] if '施行' in x and '。' in x),'')
            t=re.sub(r'^(?:この|本)法律(?:案)?は、?','',num(paren(t.split('。')[0])))
            t=re.sub(r'から施行(?:する|し、|するものと).*$','',t); t=re.sub(r'から起算して(.{1,10}?)を超えない範囲内において政令で定め(る|た).*',r'から\1以内',t); t=re.sub('、?(?:一部|別段の定めがあるもの|一部の規定)(?:の規定)?を除き、?','一部を除き',t); t=re.sub(r'(\d+)月以内',r'\1カ月以内',t).replace('公布の日から','公布から')
            if t and len(t)<70: r.setdefault('e',t+('' if re.search('以内$|日$',t) else 'の日' if t=='公布' else ''))
            continue
        if h.endswith('。'): out.append([short(h),[]])
        elif not SKIP.match(h) and s: out.append([num(paren(h)),[short(x,90) for x in s[:2]]])
    if 'e' not in r: # 「その他」の中などにある施行日
        z=re.search(r'(?:この|本)法律(?:案)?は、([^。]{2,80}?)から施行(?:する|し)',re.sub(r'\s','',''.join(L)))
        if z:
            t=re.sub(r'から起算して(.{1,10}?)を超えない範囲内において政令で定める日$',r'から\1以内',num(paren(z[1]))); t=re.sub('、?一部(?:の規定)?を除き、?','一部を除き',t); t=re.sub(r'(\d+)月以内',r'\1カ月以内',t).replace('公布の日から','公布から')
            if len(t)<50: r['e']=t
    r['i']=out[:6]
    if len(out)>6: r['n']=len(out)-6
    if 'm' in o and '修正' in o['m']: r['m']=short(re.sub('^なお、(?:本法律案(?:については)?は?、?)?','',o['m']).replace('衆議院において、',''),130)
    return r if r.get('p') or r['i'] else None
