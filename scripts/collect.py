"""国会の法案データを1回次ずつ集める。 使い方: python scripts/collect.py 217 [218 ...]
取得元: 衆議院「法律案等審査経過概要」/ 参議院「議案情報」「投票結果」/ 国会会議録検索システムAPI / 内閣法制局"""
import sys,re,json,os,time,hashlib,html,unicodedata,urllib.request,urllib.parse
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));import gist
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE=os.environ.get('CACHE_DIR','')
SHU='https://www.shugiin.go.jp/internet/itdb_iinkai.nsf/html/gianrireki/'
SAN='https://www.sangiin.go.jp/japanese/joho1/kousei/gian/'
API='https://kokkai.ndl.go.jp/api/'
KIND={'kakuho':'閣法','shuho':'衆法','sanpo':'参法'}

def get(u,enc='utf8',ok404=False):
    p=CACHE and os.path.join(CACHE,hashlib.md5(u.encode()).hexdigest())
    if p and os.path.exists(p): b=open(p,'rb').read()
    else:
        for i in range(4):
            try:
                b=urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0 (houan-list; nzanke.github.io)'}),timeout=60).read(); break
            except urllib.error.HTTPError as e:
                if e.code==404 and ok404: return ''
                err=e
            except Exception as e: err=e
            time.sleep(2*(i+1))
        else: raise RuntimeError(f'{u}: {err}')
        time.sleep(.15)
        if p: open(p,'wb').write(b)
    return b.decode(enc,'ignore')
def nk(s): return unicodedata.normalize('NFKC',s)
def txt(s):
    s=re.sub(r'(?i)<br\s*/?>','\n',s); s=html.unescape(re.sub(r'<[^>]+>','',s)).replace('\xa0',' ')
    return '\n'.join(l.strip(' \u3000\t\r') for l in s.split('\n')).strip()
ERA={'明治':1867,'大正':1911,'昭和':1925,'平成':1988,'令和':2018}
def date(s):
    m=re.search(r'(昭和|平成|令和)\s*(\d+|元)\s*年\s*(\d+)\s*月\s*(\d+)\s*日',nk(s or ''))
    return m and '%d-%02d-%02d'%(ERA[m[1]]+(1 if m[2]=='元' else int(m[2])),int(m[3]),int(m[4])) or ''
def key(kind,ses,no): return f'{kind}-{int(ses)}-{int(no)}'
def norm(s): return re.sub(r'\s','',nk(s))
def api(ep,**p):
    out=[];start=1
    while True:
        q=dict(p,recordPacking='json',startRecord=start)
        d=json.loads(get(API+ep+'?'+urllib.parse.urlencode(q)))
        out+=d.get('speechRecord') or d.get('meetingRecord') or []
        start=d.get('nextRecordPosition')
        if not start: return out

# ---------- 衆議院 ----------
LABELS=['国会回次','件名','提出日','提出会派','本会議趣旨説明・質疑','付託日','付託委員会','委員会審査経過','開会数','修正案','討論','議決日','議決結果','会派態度','賛成会派','反対会派','附帯決議','本会議議決日','委員会議決日','予算との関係','回付','継続','公布']
def split_parties(s): return [x for x in re.split(r'[、,\s]+',re.sub(r'[（(].*?[)）]','',s)) if x]
def shu_bill(url):
    t=get(url,'cp932')
    i=t.find('国会回次'); cells=[txt(c) for c in re.findall(r'(?is)<td[^>]*>(.*?)</td>',t[t.rfind('<',0,i-20):])]
    r={'url':url};stage='head';lab=None
    for c in cells:
        n=re.sub(r'\s','',c)
        if n=='衆議院': stage='sc';lab=None;continue
        if n=='参議院': stage='uc';lab=None;continue
        if n in LABELS:
            lab=n
            if n=='本会議議決日': stage={'sc':'sp','uc':'up'}.get(stage,stage)
            if n in('予算との関係','回付','公布'): stage='end'
            continue
        if lab:
            r.setdefault(stage+':'+lab,c); lab=None
    g=lambda k:r.get(k,'')
    f=lambda s:'、'.join(x for x in g(s).split('\n') if x)
    title=re.sub(r'\s','',g('head:件名'))
    m=re.match(r'(.*)（([^（）]*(?:提出|第\d)[^（）]*)）$',title)
    meets=[]
    for l in g('sc:委員会審査経過').split('\n'):
        d=date(l)
        if d:
            name=re.sub(r'^.*?日\s*（.）\s*','',l); name=re.split(r'[\s\u3000]{2,}',name.strip())[0]
            meets.append([d,name,[]]); l=re.split(r'[\s\u3000]{2,}',l)[-1] if len(re.split(r'[\s\u3000]{2,}',l))>1 else ''
        if meets and l.strip(): meets[-1][2].append(l.strip())
    return dict(url=url,title=m[1] if m else title,by=m[2] if m else '',submitted=date(g('head:提出日')),party=g('head:提出会派'),
      plenary_intro=date(g('sc:本会議趣旨説明・質疑')),committee=f('sc:付託委員会'),referred=date(g('sc:付託日')),meets=meets,count=f('sc:開会数'),
      c=dict(date=date(g('sc:議決日')),result=f('sc:議決結果'),how=f('sc:会派態度'),yes=split_parties(g('sc:賛成会派')),no=split_parties(g('sc:反対会派'))),
      p=dict(date=date(g('sp:本会議議決日')),result=f('sp:議決結果'),how=f('sp:会派態度'),yes=split_parties(g('sp:賛成会派')),no=split_parties(g('sp:反対会派'))),
      amend=f('sc:修正案'),futai='可決' in g('sc:附帯決議'),
      uc=dict(date=date(g('uc:委員会議決日')),result=f('uc:議決結果')),up=dict(date=date(g('up:本会議議決日')),result=f('up:議決結果')),
      keizoku=f('end:継続') or f('uc:継続') or f('sp:継続'),law=re.sub(r'\s+',' ',g('end:公布')))
def shu_session(s):
    t=get(f'{SHU}S{s}_l.htm','cp932',ok404=True); L=[]
    for h,sub,k,no in re.findall(r'(?i)href="(\d+_(\d+)_(kakuho|shuho|sanpo)_(\d+)\.htm)"',t): L.append((key(KIND[k],sub,no),SHU+h))
    L=list(dict(L).items())
    with ThreadPoolExecutor(5) as ex: return dict(zip([k for k,_ in L],ex.map(lambda x:shu_bill(x[1]),L)))

GI='https://www.shugiin.go.jp/internet/itdb_gian.nsf/html/gian/'
def keika(s,need):
    """審査経過概要がまだ載っていない最近の法案：議案審議経過情報から衆議院の賛否を補う"""
    t=get(f'{GI}kaiji{s}.htm','cp932',ok404=True); R={}
    for cap,body in re.findall(r'(?is)<caption[^>]*>(.*?)</caption>(.*?)</table>',t):
        k=next((x for x in KIND.values() if x in txt(cap)),'')
        for tr in re.findall(r'(?is)<tr.*?</tr>',body):
            c=[txt(x) for x in re.findall(r'(?is)<td[^>]*>(.*?)</td>',tr)]; u=re.search(r'href="([^"]*keika[^"]*)"',tr)
            if not k or not u or len(c)<3 or not nk(c[0]).isdigit() or not nk(c[1]).isdigit(): continue
            q=key(k,nk(c[0]),nk(c[1]))
            if q not in need: continue
            x=get(urllib.parse.urljoin(GI,u[1]),'cp932'); v={}
            for tr2 in re.findall(r'(?is)<tr.*?</tr>',x):
                e=[txt(y) for y in re.findall(r'(?is)<td[^>]*>(.*?)</td>',tr2)]
                if len(e)==2: v[re.sub(r'\s','',e[0])]=e[1]
            pr=lambda z:[y.strip() for y in re.split('[;；]',v.get(z,'')) if y.strip()]
            two=lambda z:[y.strip() for y in (v.get(z,'')+'／').split('／')[:2]]
            a=two('衆議院付託年月日／衆議院付託委員会');b=two('衆議院審査終了年月日／衆議院審査結果');d=two('衆議院審議終了年月日／衆議院審議結果')
            R[q]=dict(url=urllib.parse.urljoin(GI,u[1]),submitted=date(v.get('衆議院議案受理年月日','')) ,party=v.get('議案提出会派','').replace(';','、'),plenary_intro=date(a[0]),committee=a[1] and a[1]+'委員会',referred=date(a[0]),meets=[],count='',
              c=dict(date=date(b[0]),result=b[1],how='',yes=[],no=[]),p=dict(date=date(d[0]),result=d[1],how=v.get('衆議院審議時会派態度',''),yes=pr('衆議院審議時賛成会派'),no=pr('衆議院審議時反対会派')),
              keizoku='閉会中審査' if '閉会中審査' in b[1]+(c[3] if len(c)>3 else '') else '',law='',part=1,uc=dict(zip(('date','result'),(lambda q:(date(q[0]),q[1]))(two('参議院審査終了年月日／参議院審査結果')))))
    return R
# ---------- 参議院 ----------
def san_bill(url):
    t=get(url); r={'url':url};sec=''
    for tb in re.findall(r'(?is)<table[^>]*summary="([^"]*)"[^>]*>(.*?)</table>',t):
        sec=tb[0]
        for th,td in re.findall(r'(?is)<th[^>]*>((?:(?!</th>).)*)</th>\s*<td[^>]*>(.*?)</td>',tb[1]):
            r[sec+':'+txt(th)]=txt(td)
            v=re.search(r'href="([^"]*vote/[^"]+)"',td) 
            if v: r['vote']=urllib.parse.urljoin(url,v[1])
    y=re.search(r'(?is)summary="議案要旨情報".*?<td[^>]*>(.*?)</td>',t)
    g=lambda *k:next((r[x] for x in k if r.get(x)),'')
    A='参議院委員会等経過情報:';B='参議院本会議経過情報:'
    o=dict(url=url,submitted=date(g('議案審議情報一覧:提出日')),carry=g('議案審議情報一覧:継続区分'),first=g('議案審議情報一覧:先議区分'),
      by=g('議案審議情報一覧:発議者','議案審議情報一覧:提出者'),
      committee=g(A+'付託委員会等'),referred=date(g(A+'本付託日')),c=dict(date=date(g(A+'議決日')),result=g(A+'議決・継続結果')),
      p=dict(date=date(g(B+'議決日')),result=g(B+'議決'),how=g(B+'採決態様'),way=re.sub(r'（.*','',g(B+'採決方法'),flags=re.S)),
      promulgated=date(g('その他の情報:公布年月日')),lawno=g('その他の情報:法律番号'),vote=r.get('vote',''))
    if y:
        g_=gist.extract(txt(y[1].replace('\r\n',''))); o.update({'gist':g_} if g_ else {})
    if o['vote']:
        v=get(o['vote'],ok404=True); yes=[];no=[];mix=[]
        for name,a,b in re.findall(r'(?s)<(?:h4|caption) class="party">(.*?)(?:</h4>|<br).*?賛成票\s*(\d+)\s*反対票\s*(\d+)',v):
            n=re.sub(r'\s*[（(].*','',txt(name),flags=re.S); a,b=int(a),int(b)
            if a and b: mix.append(f'{n}（賛{a}・反{b}）')
            elif a: yes.append(n)
            elif b: no.append(n)
        m=re.search(r'賛成票\s*(\d+)\s*反対票\s*(\d+)',txt(v)); o['p'].update(yes=yes,no=no,mix=mix)
        if m: o['p']['n']=[int(m[1]),int(m[2])]
    return o
def san_session(s):
    t=get(f'{SAN}{s}/gian.htm',ok404=True); L={}
    for h,body in re.findall(r'(?is)<h2[^>]*>([^<]*?一覧)</h2>(.*?)(?=<h2|$)',t):
        k='閣法' if '内閣提出' in h else '衆法' if '衆法' in h or '衆議院' in h else '参法' if '参法' in h or '参議院' in h else ''
        if '法律案' not in h or not k: continue
        for sub,no,u,ti in re.findall(r'(?is)<td>\s*(\d+)\s*</td>\s*<td>\s*(\d+)\s*</td>\s*<td[^>]*>\s*<a href="([^"]*meisai[^"]*)"[^>]*>(.*?)</a>',body):
            L[key(k,sub,no)]=(urllib.parse.urljoin(f'{SAN}{s}/gian.htm',u),txt(ti))
    with ThreadPoolExecutor(5) as ex: R=dict(zip(L,ex.map(lambda x:san_bill(x[0]),L.values())))
    for k in R: R[k]['title']=re.sub(r'\s','',L[k][1])
    return R

# ---------- 内閣法制局（主管省庁） ----------
def clb_map():
    t=get('https://www.clb.go.jp/recent-laws/')
    M={}
    for u,l in re.findall(r'(?s)href="(https://www\.clb\.go\.jp/recent-laws/diet_bill/id=\d+)"[^>]*>(.*?)</a>',t):
        m=re.search(r'第(\d+)回',nk(txt(l)))
        if m: M[int(m[1])]=u
    return M
def clb(s):
    u=clb_map().get(int(s)); R={}
    if not u: return R
    sub=int(s)
    for tr in re.findall(r'(?is)<tr>(.*?)</tr>',get(u)):
        c=[txt(x) for x in re.findall(r'(?is)<td[^>]*>(.*?)</td>',tr)]
        l=re.findall(r'href="([^"]+)"',tr)
        if len(c)>=4 and nk(c[0]).isdigit(): R[key('閣法',sub,nk(c[0]))]=dict(min=re.sub(r'\s+','・',c[3]),url=l[0] if l else '')
    return R

# ---------- 会議録 ----------
KD=str.maketrans('〇一二三四五六七八九','0123456789')
def agenda_no(s):
    m=re.search(r'第([〇一二三四五六七八九十百]+)号',s)
    if not m: return None
    x=m[1]
    if re.search('[十百]',x):
        n=0;c=0
        for ch in x:
            if ch=='百': n+=(c or 1)*100;c=0
            elif ch=='十': n+=(c or 1)*10;c=0
            else: c=int(ch.translate(KD))
        return n+c
    return int(x.translate(KD))
def meetings(s):
    out=[]
    for r in api('speech',sessionFrom=s,sessionTo=s,speaker='会議録情報',maximumRecords=100):
        x=re.sub(r'(?m)^〇(?!\s*$)','○',r['speech']); i=max(x.find('会議に付した案件'),x.find('会議に付した事件'))
        items=[]
        for l in (re.split('[─―◇]{3,}|会員の異動',x[i:])[0].split('\n')[1:] if i>=0 else []):
            l=l.strip('\r')
            if r['nameOfHouse']=='参議院' and '○' in x[i:i+200] and not l.startswith('○') and items: items[-1]+=l.strip('\u3000 ')
            else: items.append(re.sub(r'^[\s○\u3000]+','',l))
        out.append(dict(house=r['nameOfHouse'],name=r['nameOfMeeting'],issue=r['issue'],date=r['date'],id=r['issueID'],url=r['meetingURL'],items=[norm(l) for l in items if '法律案' in l or '法案' in l]))
    return sorted(out,key=lambda m:(m['date'],m['id']))
def futai_san(s):
    """参議院の附帯決議（第164回以降）: [(空白を除いた題名, URL)]"""
    u=f'https://www.sangiin.go.jp/japanese/gianjoho/ketsugi/{s}/futai_ind.html'
    return [(norm(re.sub(r'<[^>]+>','',x)),urllib.parse.urljoin(u,h)) for h,x in re.findall(r'(?is)<a href="([^"]+\.(?:pdf|html?))"[^>]*>(.*?)</a>',get(u,ok404=True)) if '附帯決議' in x and '法' in x]
DOING=re.compile('質疑|趣旨|説明|可決|否決|採決|起草|成案|討論|意見|審査')
def gazette_add(s,M,bills):
    """会議録が未公開の委員会を公報の委員会経過で補い、附帯決議の有無も読む"""
    import gazette
    have={(m['house'][0],norm(m['name']),m['date']) for m in M}
    for g in gazette.shugiin(s,'')+gazette.sangiin(s,''):
        hit=[]
        for k,b in bills.items():
            i=g['text'].find(norm(b['title']))
            if i<0: continue
            p=g['text'][i+len(norm(b['title'])):][:40]; n=agenda_no(p) if p.startswith('(') else None
            if n is not None and n!=b['no']: continue
            hit.append(k)
            if (g['house'],g['name'],g['date']) not in have and DOING.search(g['text'][i:i+900]): b['meets'].append([g['house'],g['name'],g['date'],g['no'],g['url']])
        x=g['text']; fu=''
        if g['house']=='参':  # 「附帯決議を行った」の文と、その直前の文に出てくる法案を対象とする
            ss=x.split('。')
            for i,z in enumerate(ss):
                if '附帯決議' in z and '行った' in z: fu+=z if any(norm(bills[k]['title']) in z for k in hit) else (ss[i-1] if i else '')
        for k in hit:
            t=norm(bills[k]['title'])
            if g['house']=='衆':
                e=re.search(r'右.{0,8}案.*?。',x[x.find(t):])
                if e and '附帯決議を付' in e[0]: bills[k].setdefault('shu',{})['futai']=True
            elif t in fu: bills[k]['futai_u']=1
    for b in bills.values(): b['meets'].sort(key=lambda m:m[2])
# 衆議院の修正で題名が変わった法案（参議院の会議録では新しい題名で載る）
ALT={'衆法-164-31':'日本国憲法の改正手続に関する法律案'}
def agenda_hit(m,title,kind,no):
    t=norm(title)
    for l in m['items']:
        if l.startswith(t+'(') or l==t or l.startswith(t+'起草'):
            n=agenda_no(l[len(t):]); p=l[len(t):]
            if n is not None and n!=no: continue
            k='閣法' if re.search('内閣提出|閣法',p) else '衆法' if '衆第' in p or '衆法' in p else '参法' if '参第' in p or '参法' in p or '発議' in p else '衆法' if '衆議院提出' in p else ''
            if k and k!=kind: continue
            return True
    return False
def pm_plenary(meets,bills):
    """衆院本会議の趣旨説明に対し総理が答弁した法案 -> 会議録URL"""
    hit={}
    days={}
    for k,b in bills.items():
        d=b.get('shu',{}).get('plenary_intro')
        if d: days.setdefault(d,[]).append(k)
    for m in meets:
        if m['house']!='衆議院' or m['name']!='本会議' or m['date'] not in days: continue
        rec=api('meeting',issueID=m['id'],maximumRecords=1)
        cur=[]
        for sp in rec[0]['speechRecord']:
            x=norm(sp['speech'])
            if re.search('議長',(sp.get('speakerPosition') or '')+sp['speaker']) or re.match('○(副)?議長',x):
                f=[k for k in days[m['date']] if norm(bills[k]['title']) in x]
                if f and re.search('趣旨の説明|議題',x): cur=f
                elif '議題といたします' in x or '日程第' in x: cur=[]
            elif cur and '内閣総理大臣' in x[:14] or (cur and '内閣総理大臣'==(sp.get('speakerPosition') or '')):
                for k in cur: hit[k]=m['url']
    return hit
def minister_map(s,bills):
    """主管省庁の一覧がない古い回次：趣旨説明をした大臣の肩書きから補う"""
    out={}; need={norm(b['title']):k for k,b in bills.items() if b['kind']=='閣法' and 'clb' not in b}
    if not need: return out
    seen=set()
    for w in ('議題となりました','提案の理由','提案理由'):
        for r in api('speech',sessionFrom=s,sessionTo=s,any=w,speakerPosition='大臣',maximumRecords=100):
            if r['speechID'] in seen: continue
            seen.add(r['speechID']); x=norm(r['speech'])[:1500]
            if '説明' not in x: continue
            for ti,k in need.items():
                if ti in x and k not in out: out[k]=r['speakerPosition']
    return out
def collect(s):
    A=shu_session(s);B=san_session(s)
    if int(s)>=222: A.update(keika(s,set(B)-set(A)))
    C=clb(s);M=meetings(s)
    bills={}
    for k in dict.fromkeys([*B,*A]):
        kind,sub,no=k.split('-'); a=A.get(k);b=B.get(k)
        bills[k]=dict(kind=kind,sub=int(sub),no=int(no),title=(b or a)['title'],**({'shu':a} if a else {}),**({'san':b} if b else {}),**({'clb':C[k]} if k in C else {}))
    for k,b in bills.items():
        b['meets']=[[m['house'][0],m['name'],m['date'],m['issue'],m['url']] for m in M if agenda_hit(m,b['title'],b['kind'],b['no']) or k in ALT and agenda_hit(m,ALT[k],b['kind'],b['no'])]
    if int(s)>=222:
        try: gazette_add(s,M,bills)
        except Exception as e: print(s,'公報での補完に失敗',repr(e)[:200],flush=True)
    F=futai_san(s)
    for b in bills.values():
        u=[h for x,h in F if norm(b['title']) in x]
        if u: b['futai_u']=u[0]
    for k,p in minister_map(s,bills).items(): bills[k]['minister']=p
    pl=pm_plenary(M,bills); pmc={}
    for k in pl:
        b=bills[k]; b['pm_plenary']=pl[k]
        for h,n in {(x[0],x[1]) for x in b['meets'] if x[1]!='本会議'}:
            if (h,n) not in pmc: pmc[h,n]={r['date'] for r in api('speech',sessionFrom=s,sessionTo=s,nameOfHouse={'衆':'衆議院','参':'参議院'}[h],nameOfMeeting=n,speakerPosition='内閣総理大臣',maximumRecords=100) if r['nameOfMeeting']==n}
        b['pm_comm']=[x for x in b['meets'] if x[2] in pmc.get((x[0],x[1]),())]
    d=dict(session=int(s),complete_minutes=max([m['date'] for m in M],default=''),plenary={m['house'][0]+m['date']:m['url'] for m in M if m['name']=='本会議'},bills=bills)
    os.makedirs(ROOT+'/data/sessions',exist_ok=True)
    p=f'{ROOT}/data/sessions/{s}.json'
    if os.path.exists(p) and len(bills)<.8*len(json.load(open(p))['bills']): raise RuntimeError('前回より法案が大きく減ったので保存しない')
    json.dump(d,open(f'{ROOT}/data/sessions/{s}.json','w'),ensure_ascii=False,indent=0)
    print(s,'法案',len(bills),'衆',len(A),'参',len(B),'省庁',len(C),'会議',len(M),'総理本会議',len(pl),'総理両方',sum(bool(b.get('pm_comm')) for b in bills.values()),flush=True)
if __name__=='__main__':
    ng=0
    for s in sys.argv[1:]:
        try: collect(s)
        except Exception as e: print(s,'失敗',repr(e)[:300],flush=True);ng=1
    sys.exit(ng)
