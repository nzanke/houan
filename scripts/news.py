"""成立した法案について、成立日前後の報道記事を Google ニュースで探す。 python scripts/news.py 217 [...]"""
import sys,re,json,os,html,urllib.parse
from datetime import date as D,timedelta
from email.utils import parsedate_to_datetime
from concurrent.futures import ThreadPoolExecutor
from collect import get,norm,ROOT
STOP='の一部を改正する等の法律案|等の一部を改正する法律案|の一部を改正する法律案|に関する法律案|関する法律案|法律案|法案|平成.*?年度|令和.*?年度|特別措置|関係法律の整備等'
ALIAS=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'aliases.json')))
def core(t):
    """正式名称から検索語（法律の略し名）を作る"""
    t=re.sub(r'の施行に伴う関係法律の整備.*$','案',t)
    t2=re.sub(r'(等)?の一部を改正する(等の)?法律(の一部を改正する法律)?案$','',t)
    t2=re.sub(r'(に関する)?(法律|法)案$','',t2); t2=re.sub(r'^.*(ための|伴う|踏まえた|図るための)','',t2)
    return re.split(r'及び|並びに|、',t2)[0][:24]
def alias(t): return next((v for k,v in ALIAS.items() if re.search(k,t)),'')
def grams(s): s=re.sub('[のにをはがとでもへ、・の及び等する関法律案改正一部成立可決参院本会議]','',s); return {s[i:i+2] for i in range(len(s)-1)}
def search(q):
    x=get('https://news.google.com/rss/search?hl=ja&gl=JP&ceid=JP:ja&q='+urllib.parse.quote(q))
    out=[]
    for it in re.findall(r'(?s)<item>(.*?)</item>',x):
        f=lambda t:html.unescape((re.search(rf'(?s)<{t}[^>]*>(.*?)</{t}>',it) or [0,''])[1])
        ti=f('title');src=f('source'); 
        if src and ti.endswith(' - '+src): ti=ti[:-len(src)-3]
        out.append(dict(t=ti,s=src,u=f('link'),d=parsedate_to_datetime(f('pubDate')).strftime('%Y-%m-%d')))
    return out
def passed(b):
    """成立したか。公布前（法律番号なし）でも、同じ国会で両院が可決し、後の院が無修正なら成立とみなす"""
    s=b.get('san',{});h=b.get('shu',{})
    if s.get('lawno') or h.get('law'): return True
    a,c=h.get('p',{}),s.get('p',{})
    if not (a.get('date') and c.get('date')): return False
    x,y=(a,c) if a['date']<=c['date'] else (c,a)
    return bool(re.match('可決|修正',x.get('result','')) and y.get('result')=='可決')
def enacted(b):
    s=b.get('san',{});h=b.get('shu',{})
    if not passed(b): return ''
    return max(s.get('p',{}).get('date',''),h.get('p',{}).get('date',''),h.get('up',{}).get('date',''))
NOTPRESS=re.compile('党$|維新の会|新選組|省$|庁$|総連合会|全労連|連盟$|協会$|弁護士会|組合|首相官邸|国民民主党')
MAJOR=('朝日新聞','毎日新聞','読売新聞','日本経済新聞','産経ニュース','東京新聞','時事','共同','NHK','日テレ','TBS','千葉日報')
def query(b):
    """成立前後を探すGoogleニュースの検索語（通信はしない）"""
    d=enacted(b)
    if not d: return ''
    y=D.fromisoformat(d); return f"{alias(b['title']) or core(b['title'])} 成立 after:{y-timedelta(1)} before:{y+timedelta(5)}"
def one(b):
    d=enacted(b)
    if not d: return None
    y=D.fromisoformat(d); c=core(b['title']); al=alias(b['title']); w=al or c
    rng=f'after:{y-timedelta(1)} before:{y+timedelta(5)}'; q=f'{w} 成立 {rng}'
    G=grams(b['title']); L=[]
    W=[x for x in w.split() if x!='法']
    r1=f'after:{y-timedelta(1)} before:{y+timedelta(3)}'
    pool=search(q)+search(f'改正法 成立 参院本会議 {r1}')+search(f'改正 法が成立 {r1}')
    if not al: pool+=search(f'{c[:8]} 改正 {rng}')
    done=set()
    for a in pool:
        if a['t'] in done: continue
        done.add(a['t'])
        if not re.search('成立|可決',a['t']) or NOTPRESS.search(a['s']) or '今日はなんの日' in a['t']: continue
        T=norm(a['t']); sc=len(grams(T)&G); hit=sum(norm(x) in T for x in W)
        # 呼び名（または正式名）が見出しにあるか、正式名との重なりが大きいものだけを採る
        if (hit and (al or len(w)>=3)) or sc>=4 or (sc>=3 and re.search('法.{0,6}成立',a['t'])): L.append((sc+hit*4+(3 if '成立' in a['t'] else 0)+(3 if any(m in a['s'] for m in MAJOR) else 0),a))
    L.sort(key=lambda x:-x[0]); seen=set();out=[]
    for sc,a in L:
        if a['s'] in seen: continue
        seen.add(a['s']); out.append(a)
        if len(out)==4: break
    return dict(q=q,a=out)
def run(s):
    d=json.load(open(f'{ROOT}/data/sessions/{s}.json'))['bills']
    os.makedirs(ROOT+'/data/news',exist_ok=True); p=f'{ROOT}/data/news/{s}.json'
    old=json.load(open(p)) if os.path.exists(p) else {}
    ks=[k for k,b in d.items() if enacted(b) and not old.get(k,{}).get('a')]
    with ThreadPoolExecutor(3) as ex: old.update({k:v for k,v in zip(ks,ex.map(lambda k:one(d[k]),ks)) if v})
    json.dump(old,open(p,'w'),ensure_ascii=False,indent=0); print(s,'成立',len(ks),'記事あり',sum(bool(v['a']) for v in old.values()),flush=True)
if __name__=='__main__':
    for s in sys.argv[1:]: run(s)
