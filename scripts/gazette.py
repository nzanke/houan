"""会議録がまだ公開されていない委員会を、両院の公報「委員会経過」（翌日には出る）で補う。
返すのは [{house,name,no,date,url,text}]。text は空白を除いた1委員会分の経過"""
import re,html,urllib.parse
from concurrent.futures import ThreadPoolExecutor
from collect import get,norm,nk
SK='https://www.shugiin.go.jp/internet/itdb_kouhou.nsf/html/kouhou/'
UK='https://www.sangiin.go.jp/japanese/joho1/kousei/koho/'
def plain(t):
    t=re.sub(r'(?is)<script.*?</script>|<style.*?</style>','',t); return norm(html.unescape(re.sub(r'<[^>]+>','',t)))
def blocks(txt,house,date,url):
    # 「委員会名(第N回)」ごとに区切る。参議院は見出しと本文で委員会名が2度続く
    ms=list(re.finditer(r'([^。()△]{2,90}?(?:委員会|審査会|調査会|審議会))\(第([\d一二三四五六七八九十百〇]+)回\)',txt)); out=[]
    for a,b in zip(ms,ms[1:]+[None]):
        n=re.sub(r'^.*(?:経過|である)','',a[1]); h=len(n)//2
        if len(n)%2==0 and n[:h]==n[h:]: n=n[:h]
        out.append(dict(house=house,name=n,no=f'第{a[2]}回',date=date,url=url,text=txt[a.end():b.start() if b else a.end()+3000]))
    return out
def pmap(f,a):
    with ThreadPoolExecutor(6) as ex: return list(ex.map(f,a))
def shugiin(s,since):
    t=get(SK+'kaiji_m.htm','cp932',ok404=True); L=list(dict.fromkeys(re.findall(rf'(?i)href="(it{s}\d{{4}}_l\.htm)"',t)))
    U=[]
    for d in pmap(lambda f:get(SK+f,'cp932'),L):
        m=re.search(r'令和(\d+)年(\d+)月(\d+)日付',nk(d))
        if not m: continue
        date='%d-%02d-%02d'%(2018+int(m[1]),int(m[2]),int(m[3])); i=d.rfind('委員会経過')
        if date<=since or i<0: continue
        U+=[(date,SK+u) for u in dict.fromkeys(re.findall(r'(?i)href="(\w+_\d+\.htm)"',d[i:]))]
    return [b for r in pmap(lambda x:blocks(plain(get(x[1],'cp932')),'衆',x[0],x[1]),U) for b in r]
def sangiin(s,since):
    t=get(f'{UK}{s}/keika.htm',ok404=True)
    U=[(f'{y}-{m}-{d}',f'{UK}{s}/keika/i{y}{m}{d}.htm') for y,m,d in dict.fromkeys(re.findall(r'keika/i(\d{4})(\d\d)(\d\d)\.htm',t))]
    return [b for r in pmap(lambda x:blocks(plain(get(x[1],ok404=True)),'参',x[0],x[1]),[u for u in U if u[0]>since]) for b in r]
if __name__=='__main__':
    import sys
    for f in (shugiin,sangiin):
        r=f(int(sys.argv[1]),sys.argv[2]); print(len(r),[(x['name'],x['no'],x['date'],x['text'][:60]) for x in r][:6])
