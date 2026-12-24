"""衆議院「委員会ニュース」から、法案ごとの附帯決議と修正案要旨のページを探す。なければ修正案の本文を探す。
使い方: python scripts/futai_shu.py 217 …   → data/shulinks.json {法案:{f:附帯決議, s:修正案}}"""
import re,os,sys,json,html,time,urllib.request,urllib.error,unicodedata,glob
from urllib.parse import urljoin
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
B='https://www.shugiin.go.jp/internet/itdb_rchome.nsf/html/rchome/';G='https://www.shugiin.go.jp/internet/itdb_gian.nsf/html/gian/honbun/'
MEM={}
def get(u):
    if u in MEM: return MEM[u]
    c=os.environ.get('SHU_CACHE');p=c and f"{c}/{re.sub(r'[^A-Za-z0-9]','_',u[-110:])}"
    if p and os.path.exists(p): b=open(p,'rb').read()
    else:
        for i in range(3):
            try: b=urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0 (houan-list; nzanke.github.io)'}),timeout=40).read();break
            except urllib.error.HTTPError as e:
                if e.code in(404,400): b=b'';break
                err=e
            except Exception as e: err=e
            time.sleep(2*(i+1))
        else: raise err
        time.sleep(.12)
        if p: open(p,'wb').write(b)
    try: t=b.decode('utf8')
    except UnicodeDecodeError: t=b.decode('cp932','ignore')
    MEM[u]=t; return t
nm=lambda s:re.sub(r'\s','',unicodedata.normalize('NFKC',html.unescape(re.sub('<[^>]+>','',s))))
def links(u): return [(nm(b),urljoin(u,a)) for a,b in re.findall(r'(?is)<a[^>]*?href="?([^" >]+)"?[^>]*>(.*?)</a>',get(u))]
CODE={'内閣':'naikaku','総務':'soumu','法務':'houmu','外務':'gaimu','財務金融':'zaimu','文部科学':'monka','厚生労働':'kourou','農林水産':'nousui','経済産業':'keizai','国土交通':'kokudo','環境':'kankyou','安全保障':'ampo','国家基本政策':'kokka','予算':'yosan','決算行政監視':'kessan','議院運営':'giun','懲罰':'choubatsu'}
def codes(s):
    d=dict(CODE)
    if int(s)<169: return {} # 委員会ニュースは第169回から
    for x,u in links(f'{B}IinkaiNews{s}_m.htm') or links(B+'IinkaiNews_m.htm'):
        m=re.search(r'/News/([A-Za-z]+)\d{3}\.htm',u)
        if m: d[re.sub('に関する特別委員会|特別委員会|委員会','',x)]=m[1]
    return d
def one(s,k,b,C):
    h=b['shu'];r={};d=(h.get('c')or{}).get('date','');cm=re.sub('に関する特別委員会|特別委員会|委員会','',(h.get('committee','').split('、')[0]))
    code=C.get(cm) or next((v for n,v in C.items() if n and (n in cm or cm and cm in n)),None)
    t=nm(b['title'])
    if d and code:
        day=[u for x,u in links(f'{B}News/{code}{s}.htm') if f"{code}{s}{d.replace('-','')}" in u]
        for v in day:
            for x,u in links(v):
                if '/Kanren/' in u and x.startswith(t):
                    m=re.search(r'第?(\d+)号',x[len(t):])
                    if m and int(m[1])!=b['no']: continue
                    for y,w in links(u):
                        if '/Futai/' in w: r['f']=w
                        elif '修正案要旨' in y: r.setdefault('s',w)
    if not r.get('s') and 'md' in b:
        u=f"{G}g{b['sub']:03d}{ {'閣法':'09','衆法':'05','参法':'06'}[b['kind']]}{b['no']:03d}.htm"
        z=[w for y,w in links(u) if '修正案' in y and '可決' in y]
        if z: r['s']=z[-1];r['h']=1 # h=条文の形の修正案
    return r
def run(S):
    p=os.environ.get('SHU_OUT') or ROOT+'/data/shulinks.json';O=json.load(open(p)) if os.path.exists(p) else {}
    for s in S:
        C=codes(s);n=nf=ns=gf=gs=0
        for k,b in json.load(open(f'{ROOT}/data/sessions/{s}.json'))['bills'].items():
            h=b.get('shu') or {};md='修正' in json.dumps([(h.get('c')or{}).get('result',''),(h.get('p')or{}).get('result','')],ensure_ascii=False)
            if not(h.get('futai') or md): continue
            if md: b['md']=1
            nf+=bool(h.get('futai'));ns+=md
            old=O.get(k,{})
            if (not h.get('futai') or old.get('f')) and (not md or old.get('s')): r=old
            else:
                try: r={**old,**one(s,k,b,C)}
                except Exception as e: print(s,k,repr(e)[:90]);continue
            gf+=bool(h.get('futai') and r.get('f'));gs+=bool(md and r.get('s'))
            if r: O[k]=r
        print(s,'附帯',f'{gf}/{nf}','修正',f'{gs}/{ns}',flush=True)
        json.dump(O,open(p,'w'),ensure_ascii=False,indent=0)
if __name__=='__main__': run(sys.argv[1:])
