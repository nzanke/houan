"""data/ をまとめて docs/data/ に書き出し、読み込みの版（?v=）を付け替える"""
from collections import Counter
import json,os,re,glob,time
from collect import ROOT
from news import alias,query,passed
from names import name
J=lambda p,d=None:json.load(open(p)) if os.path.exists(p) else d
S=J(ROOT+'/data/sessions.json',{}); MAN=J(ROOT+'/data/juyo_manual.json',{}); SM=J(ROOT+'/data/summary.json',{}); SL=J(ROOT+'/data/shulinks.json',{}) # SL=衆院の附帯決議・修正案のページ
raw={int(re.search(r'(\d+)\.json',p)[1]):J(p) for p in glob.glob(ROOT+'/data/sessions/*.json')}
raw={s:raw[s] for s in sorted(raw)}
HR={i:h for p in glob.glob(ROOT+'/data/hours/*.json') for i,h in J(p).items()} # 会議ごとの審議時間（分）
latest=max(raw)
appear={}
for s,d in raw.items():
    for k in d['bills']: appear.setdefault(k,[]).append(s)
FORMAL=re.compile('閉会中審査|出頭要求|出席要求|撤回|連合審査会開会|公聴会開会|委員派遣')
MIN=[('内閣官房長官','内閣官房'),('総務大臣','総務省'),('法務大臣','法務省'),('外務大臣','外務省'),('財務大臣','財務省'),('文部科学大臣','文部科学省'),('厚生労働大臣','厚生労働省'),('農林水産大臣','農林水産省'),('経済産業大臣','経済産業省'),('国土交通大臣','国土交通省'),('環境大臣','環境省'),('防衛大臣','防衛省'),('防衛庁長官','防衛庁'),('国家公安委員会委員長','警察庁'),('復興大臣','復興庁'),('デジタル大臣','デジタル庁')]
def ministry(b,src):
    for x in src:
        if x.get('clb'): return x['clb']['min'],0
    for x in src:
        p=x.get('minister')
        if p:
            r=[v for k,v in MIN if k in re.sub('（.*?）','',p)]
            if '金融' in p: r.append('金融庁')
            if '内閣府特命' in p and not r: r=['内閣府']
            return '・'.join(dict.fromkeys(r)) or '内閣官房・内閣府',1
    return '',0
enacted=passed
def meets(b):
    """[院,会議名,日付,号,URL]。衆議院委員会は公式の審査経過を基準にし、会議録のリンクを合わせる"""
    km=b['meets']; out=[m for m in km if m[1]=='本会議' or m[0]!='衆']
    sm=b.get('shu',{}).get('meets',[]); com=[m for m in km if m[0]=='衆' and m[1]!='本会議']; used=set()
    for d,n,acts in sm:
        if acts and all(FORMAL.search(a) for a in acts): 
            used|={m[4] for m in com if m[2]==d}; continue
        c=[m for m in com if m[2]==d and m[4] not in used and (('連合' in n)==('連合' in m[1]))]
        cm=b['shu']['committee'].split('、')[0]
        if cm in ('','未付託'):
            mm=re.match(r'([^、]+?)委員長',b['shu'].get('by','')); cm=mm[1]+'委員会' if mm else ''
        name=n if n!='委員会' else cm or '委員会'
        if c: used.add(c[0][4]); out.append(c[0])
        else: out.append(['衆',name,d,'',''])
    if not sm: out+=com
    return sorted(out,key=lambda m:(m[2],m[0]))
tot={}
for s,d in raw.items():
    for k,b in d['bills'].items(): b['_m']=meets(b)
def vote(b):
    o={};h=b.get('shu',{});u=b.get('san',{})
    for n,x in (('sc',h.get('c')),('sp',h.get('p'))):
        if x and x.get('date') and (x['yes'] or x['no'] or x['how'] or x['result']): o[n]=dict(d=x['date'],r=x['result'],w=x['how'],y=x['yes'],n=x['no'])
    c=u.get('c',{})
    if c.get('date'): o['uc']=dict(d=c['date'],r=c['result'] or h.get('uc',{}).get('result',''))
    p=u.get('p',{})
    if p.get('date'):
        o['up']=dict(d=p['date'],r=p['result'],w=p.get('how',''),y=p.get('yes',[]),n=p.get('no',[]),m=p.get('mix',[]),c=p.get('n',[]),u=u.get('vote',''))
    return o
out_all=[];os.makedirs(ROOT+'/docs/data',exist_ok=True)
summary=[]
for s,d in raw.items():
    news=J(f'{ROOT}/data/news/{s}.json',{}); L=[]
    for k,b in d['bills'].items():
        ap=appear[k]; src=[raw[x]['bills'][k] for x in ap]; h=b.get('shu',{});u=b.get('san',{})
        en=[x for x in ap if enacted(raw[x]['bills'][k])]
        if enacted(b): st='成立'
        elif any(x>s for x in ap) or (s==latest and re.search('閉会中審査|継続',h.get('keizoku','')+u.get('c',{}).get('result',''))): st='継続'
        elif '撤回' in json.dumps([h.get('meets'),h.get('p'),h.get('c'),u.get('c'),u.get('p')],ensure_ascii=False) : st='撤回'
        elif '否決' in (h.get('p',{}).get('result',''),u.get('p',{}).get('result','')): st='否決'
        elif s==latest and not S.get(str(s),{}).get('end','')<time.strftime('%Y-%m-%d'): st='審議中'
        else: st='廃案'
        # これまでの会議を国会ごとに（継続分も含める）
        ms=[[x]+m for x in ap if x<=s for m in raw[x]['bills'][k]['_m']]
        v=vote(b)
        for hh,o in (('衆',v.get('sp')),('参',v.get('up'))):
            if o and not any(m[0]==s and m[1]==hh and m[2]=='本会議' and m[3]==o['d'] for m in ms):
                ms.append([s,hh,'本会議',o['d'],'',d.get('plenary',{}).get(hh+o['d'],'')])
        mi_=[(m,HR.get((m[5] or '').split('/')[-1],{}).get(k)) for m in ms]
        ms=[m+[x] if x else m for m,x in mi_]
        co=[(m,x) for m,x in mi_ if m[2]!='本会議']
        hm=[sum(x or 0 for m,x in co if m[1]==hh) for hh in '衆参']
        cnt=lambda hh,now:sum(1 for m in ms if m[1]==hh and m[2]!='本会議' and (not now or m[0]==s))
        pm=[x for x in src if x.get('pm_plenary') and x.get('pm_comm')]
        jy=MAN.get(k,{}).get('juyo') if k in MAN else bool(pm) and b['kind']=='閣法'
        mi,guess=ministry(b,src)
        by='内閣' if b['kind']=='閣法' else re.sub(r'\s+','',u.get('by') or '') or re.split('、',h.get('by',''))[0].replace('提出','')
        r=dict(k=k,t=b['title'],kd=b['kind'],sb=b['sub'],no=b['no'],st=st,by=by,pt=h.get('party') or next((x['shu']['party'] for x in src if x.get('shu',{}).get('party')),''),
          sd=h.get('submitted') or u.get('submitted',''),mi=mi,g=guess,cm=[h.get('committee',''),u.get('committee','')],
          c=[cnt('衆',0),cnt('参',0)],ap=ap,m=ms,v=v,pi=h.get('plenary_intro',''),am=h.get('amend',''),fu=[1 if h.get('futai') else 0,b.get('futai_u',0)] if h.get('futai') or b.get('futai_u') else 0,md=''.join(z for z,o in (('衆',v.get('sc')),('衆',v.get('sp')),('参',v.get('uc')),('参',v.get('up'))) if o and '修正' in o['r']),gi=u.get('gist',''),
          pr=u.get('promulgated',''),ln=u.get('lawno',''),u=[h.get('url',''),u.get('url',''),next((x['clb']['url'] for x in src if x.get('clb')),'')])
        cc=Counter(m[2] for m in ms if m[1]=='衆' and not re.search('本会議|連合|公聴会|参考人会|小委員会',m[2]) and m[2]!='委員会')
        hc=cc.most_common(1)[0][0] if cc else h.get('committee','').split('、')[0]
        if hc and hc!='未付託': r['hc']=hc.split('\u3000')[0]
        nm=name(b['title'])
        if nm!=b['title']: r['nm']=nm
        if k in SM: r['sm']=[SM[k]['l'],SM[k]['p'],SM[k]['e'],SM[k].get('a',[]),SM[k].get('f',[]),SM[k].get('h',''),SM[k].get('q','')]
        sl=SL.get(k,{})
        if r['fu'] and r['fu'][0]: # 附帯決議のページがなければ、採決した日の会議録
            kd=[m[5] for m in ms if m[1]=='衆' and m[2]!='本会議' and m[3]==v.get('sc',{}).get('d') and 'kokkai' in (m[5] or '')]
            r['fu'][0]=sl.get('f') or (kd and kd[-1]) or 1
        if '衆' in r['md'] and sl.get('s'): r['ms']=[sl['s'],sl.get('h',0)]
        if jy: r['j']=dict(p=pm[0]['pm_plenary'],c=[[m[0],m[1],m[4],m[2]] for m in pm[0]['pm_comm']]) if pm else dict(note=MAN[k].get('note',''))
        if any(hm): r['h']=hm; r['hx']=int(any(x is None for m,x in co)) # hx=時間のわからない会議がある
        if en and en[0]!=s: r['en']=en[0]
        if news.get(k): r['n']=[[a['t'],a['s'],a['u'],a['d']] for a in news[k]['a']]; r['q']=news[k]['q']
        elif enacted(b): r['q']=query(b); r['ns']=1
        r={x:y for x,y in r.items() if y not in ('',None,[],{},False,0)}; L.append(r)
        if s==ap[-1]: out_all.append([k,b['title'],s,st,b['kind'],1 if jy else 0,alias(b['title']),name(b['title'])])
    json.dump(L,open(f'{ROOT}/docs/data/{s}.json','w'),ensure_ascii=False,separators=(',',':'))
    summary.append(dict(s=s,**S.get(str(s),{}),n=len(L),e=sum(x['st']=='成立' for x in L),j=sum('j' in x for x in L),mt=d.get('complete_minutes','')))
json.dump(dict(updated=time.strftime('%Y-%m-%d',time.gmtime(time.time()+32400)),sessions=summary[::-1]),open(ROOT+'/docs/data/index.json','w'),ensure_ascii=False,separators=(',',':'))
json.dump(out_all[::-1],open(ROOT+'/docs/data/all.json','w'),ensure_ascii=False,separators=(',',':'))
v=time.strftime('%Y%m%d%H%M%S'); p=ROOT+'/docs/index.html'
if os.path.exists(p):
    t=open(p).read(); t=re.sub(r'\?v=\w*','?v='+v,t); t=re.sub(r'data-v="\w*"',f'data-v="{v}"',t); open(p,'w').write(t)
open(ROOT+'/docs/version.txt','w').write(v)  # ページ本体が古いまま残っていないかの照合用
print('回次',len(summary),'法案',len(out_all),'重要広範',sum(x[5] for x in out_all))
