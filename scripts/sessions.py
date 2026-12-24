"""各国会の種別と会期を参議院の議案一覧から読む -> data/sessions.json"""
import re,json,os
from collect import get,SAN,ROOT,nk,date,txt
p=ROOT+'/data/sessions.json'; old=json.load(open(p)) if os.path.exists(p) else {}
os.makedirs(ROOT+'/data',exist_ok=True)
latest=max([int(x) for x in old],default=222)
for s in list(range(153,latest+3)):
    if str(s) in old and s<latest: continue
    t=get(f'{SAN}{s}/gian.htm',ok404=True)
    m=re.search(r'第\s*(\d+)\s*回国会\s*[（(]([^）)]+)[）)]\s*[（(]([^）)]*?日)\s*[^\d\s令平]*\s*([^）)]*)[）)]',nk(txt(t)))
    if m and int(m[1])==s: old[str(s)]=dict(type=m[2],start=date(m[3]),end=date(m[4]))
json.dump(old,open(p,'w'),ensure_ascii=False,indent=0)
print(len(old),list(old.items())[-3:])
