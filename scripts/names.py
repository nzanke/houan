"""一覧用の短い法案名を作る。略称は nicknames.tsv（正式名<TAB>略称）"""
import re,os
_d=os.path.dirname(os.path.abspath(__file__)); D={}
for _f in ('egov_nick.tsv','nicknames.tsv'): # 後の nicknames.tsv（手作り・報道での呼び名）を優先
    if os.path.exists(_d+'/'+_f): D.update(l.rstrip('\n').split('\t') for l in open(_d+'/'+_f) if '\t' in l)
N=list(D.items())
N.sort(key=lambda x:-len(x[0]))
AM=re.compile(r'(等)?の一部を改正する(等の)?法律((等)?の一部を改正する(等の)?法律)*案$')
def split(s): return [x for x in re.split(r'(?<=法)(?:、|及び|並びに)|(?<=法律)(?:、|及び|並びに)',s) if x]
def laws(s):
    for f,n in N: s=s.replace(f,n)
    s=re.sub(r'^地方税法及び地方税法$','地方税法',s)
    m=re.match(r'^(.*(?:ための|に伴う|踏まえた))(.+)$',s)
    if m and not re.search(r'法(律)?(及び|、|並びに)',m[1]) and not re.match(r'法律|特別|特例|措置|臨時|財政|施策|関係法律|国の|工事|緊急|費用|支援|交付金|基金|資金(?!決済)|事業',m[2]): s=m[2]
    return list(dict.fromkeys(split(s)))
def join(a): return '・'.join(a[:2])+('など' if len(a)>2 else '')
def _name(t):
    s=re.sub(r'案$','',t)
    if s in D: return D[s]
    m=re.match(r'^(.*)の施行に伴う関係法律の(整備|整理)',s)
    if m: return _name(re.sub(r'の一部を改正する法律$','の一部を改正する法律案',m[1]))+'の'+m[2]+'法'
    m=AM.search(t)
    if m: return '改正'+join(laws(t[:m.start()]))
    m=re.match(r'^(.*)(?:を|の)廃止(?:する|等に関する|する等の)法律$',s)
    if m: return join(laws(m[1]))+'の廃止法'
    m=re.match(r'^(?:(?:令和|平成).{1,3}年(?:度|.月)?)?(?:予備費使用(?:及び.*?予算)?に係る)?(.*?(?:給付金|義援金))(?:等)?に係る差押禁止等に関する法律$',s)
    if m: return m[1]+'差押禁止法'
    return s
def name(t):
    return _name(t).replace('特別措置法','特措法')  # 略称のない法律も「特措法」と書く
