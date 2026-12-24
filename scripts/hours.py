"""会議録の開会・休憩・散会の時刻から、法案ごとの審議時間（分）を見積もる。
同じ日に別の議題があれば、発言の文字数の割合で分ける。"""
import re,unicodedata,json,os,sys,time,glob,urllib.request
ALT={'衆法-164-31':'日本国憲法の改正手続に関する法律案'} # collect.py と同じ
nk=lambda s:unicodedata.normalize('NFKC',s)
sq=lambda s:re.sub(r'\s','',nk(s))
KN={c:i for i,c in enumerate('〇一二三四五六七八九')};KN['零']=0
def num(s):
    s=nk(s)
    if s.isdigit(): return int(s)
    if '十' in s:
        a,b=s.split('十',1); return (KN[a] if a else 1)*10+(KN[b] if b else 0)
    n=0
    for c in s: n=n*10+KN[c]
    return n
D='[〇零一二三四五六七八九十0-9０-９]+'
EV=re.compile(rf'(?:(正午)|(午前|午後)({D})時(?:({D})分|(半))?)(開議|開会|休憩|散会|閉会|延会)')
def events(sp):
    """[(発言の番号, 文字位置, 分, 種類)]。地の文の時刻だけを拾う（行の頭から始まるもの）"""
    out=[]
    for i,s in enumerate(sp):
        for l in re.finditer(r'[^\r\n]+',s):
            m=EV.fullmatch(re.sub(r'[\s　─―◇…・○]','',l[0]))
            if not m: continue
            if m[1]: t=720
            else:
                h=num(m[3]);t=(h%12+12 if m[2]=='午後' else h)*60+(num(m[4]) if m[4] else 30 if m[5] else 0)
            k='on' if m[6] in('開議','開会') else 'off'
            if out and t<out[-1][2] and k=='off': t+=1440 if t+1440-out[-1][2]<900 else 0
            out.append((i,l.start(),t,k))
    return out
TOP=re.compile(r'(議題と(?:いた|し|する)|議題に供)')
CHAIR=re.compile(r'^○?[^　\s]{0,12}(委員長|会長|議長|主査|団長|座長)')
def minutes(sp,titles):
    """sp=発言の文。titles={印:法案名}。{印:分}, 会議全体の分 を返す"""
    ev=events(sp);iv=[];on=None
    for e in ev:
        if e[3]=='on' and on is None and iv and e[2]<iv[-1][1][2]: break # 散会より前の時刻に戻ったら、付録の派遣報告（地方公聴会など）なので数えない
        if e[3]=='on':
            if on is None: on=e
        elif on: iv.append((on,e));on=None
    total=sum(b[2]-a[2] for a,b in iv)
    T={k:[sq(x) for x in t.split('|')] for k,t in titles.items()}
    cur=set();hit=set();W={k:0. for k in T}
    for n,(a,b) in enumerate(iv):
        seg=[] # (文字数, いまの議題)
        lo=1 if a[0]==0 else a[0]
        for i in range(lo,b[0]+1):
            s=sp[i] if i!=b[0] else sp[i][:b[1]]
            if i==a[0]: s=s[a[1]:]
            q=sq(s)
            if i>0 and TOP.search(q) and CHAIR.match(sp[i]) and not re.search('(決議案|動議)[^。]{0,8}議題と',q):
                x={k for k,t in T.items() if any(x in q for x in t)}
                if not x and re.search('(本案|両案|各案|三案|四案|五案|両法律案|各法律案)[^。]{0,20}議題',q): x=set(cur) or set(T)
                hit|=x
                # 議題を告げる文の前半は前の議題、後半は新しい議題とみなす
                j=TOP.search(q).start(); seg.append((j,set(cur)));cur=x;seg.append((len(q)-j,set(cur)))
            else: seg.append((len(q),set(cur)))
        z=sum(c for c,_ in seg) or 1
        for c,x in seg:
            for k in x: W[k]+=c/z*(b[2]-a[2])
    if not hit: W=dict.fromkeys(T,total) if len(T)==1 or any('公聴会' in s[:3000] for s in sp[1:3]) else dict.fromkeys(T) # 議題を読み上げない会議。全体を数えるか、不明（None）
    return W,total,[(a[2],b[2]) for a,b in iv]

ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def rec(i):
    c=os.environ.get('MIN_CACHE');p=c and f'{c}/{i}.json'
    if p and os.path.exists(p): b=open(p,'rb').read()
    else:
        for n in range(4):
            try:
                b=urllib.request.urlopen(urllib.request.Request(f'https://kokkai.ndl.go.jp/api/meeting?issueID={i}&recordPacking=json',headers={'User-Agent':'houan-list (nzanke.github.io/houan)'}),timeout=60).read();json.loads(b)['meetingRecord'];break
            except Exception as e: err=e;time.sleep(5*(n+1))
        else: raise err
        time.sleep(.3)
        if p: open(p,'wb').write(b)
    return [x['speech'] or '' for x in json.loads(b)['meetingRecord'][0]['speechRecord']]
def run(s,end):
    """data/hours/回次.json に {会議録の番号:{法案:分}} をためる。取得済みの会議は飛ばす"""
    B=json.load(open(f'{ROOT}/data/sessions/{s}.json'))['bills'];M={}
    for k,b in B.items():
        for m in b['meets']:
            if m[1]!='本会議' and 'kokkai' in (m[4] or ''): M.setdefault(m[4].split('/')[-1],{})[k]=b['title']+('|'+ALT[k] if k in ALT else '')
    p=f'{ROOT}/data/hours/{s}.json';os.makedirs(os.path.dirname(p),exist_ok=True)
    H=json.load(open(p)) if os.path.exists(p) else {};new=ng=0
    for i,T in sorted(M.items()):
        if set(H.get(i,{}))==set(T): continue
        if time.time()>end: break
        try: H[i]={k:None if v is None else round(v) for k,v in minutes(rec(i),T)[0].items()};new+=1
        except Exception as e: ng+=1;print(s,i,repr(e)[:120],flush=True)
        if new%50==0: json.dump(H,open(p,'w'),ensure_ascii=False)
    H={i:v for i,v in H.items() if i in M}
    json.dump(H,open(p,'w'),ensure_ascii=False)
    print(s,'会議',len(M),'新しく',new,'失敗',ng,'不明',sum(v is None for h in H.values() for v in h.values()),'0分',sum(v==0 for h in H.values() for v in h.values()),flush=True)
if __name__=='__main__':
    end=time.time()+60*float(os.environ.get('LIMIT_MIN','300'))
    for s in sys.argv[1:]: run(s,end)
