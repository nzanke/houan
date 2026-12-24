"""e-Gov法令検索の公式「XML一括ダウンロード」から法律の略称を取り、scripts/egov_nick.tsv を作る（法令APIは応答が不安定なため使わない）"""
import zipfile,re,html,unicodedata,urllib.request,sys,os,tempfile
D=os.path.dirname(os.path.abspath(__file__)); URL='https://laws.e-gov.go.jp/bulkdownload?file_section=1&only_xml_flag=true'
# それだけでは何の法律か伝わらない、またはほかの法律と紛らわしい略称
NG=set('ファンド法 駐留軍法 官公法 薬物法 環境整備法 補償契約法 保安四法 石災法 アル法 共用促進法 祭典法 犯給法 就学奨励法 予責法 特土法 騒特法 空港周辺立地規制法 NSDI法 DBJ法 中確法 酒団法 漁臨法 名称位置法 品確法 有責法 プログラム法 ガイドライン関連法 周辺事態法 船舶検査法 畜安法 畜産物価格安定法 母子父子寡婦法 不動産鑑定法 情報公開法 独情法 ISP責任法 密集法 北特法 外規法 電磁的記録投票法 地方自治体財政健全化法 農山漁村余暇法 政治改革関連四法 地域主権改革関連三法 飼料安全法'.split())
def main(path=None):
    if not path:
        path=os.path.join(tempfile.gettempdir(),'egov_all.zip')
        with urllib.request.urlopen(urllib.request.Request(URL,headers={'User-Agent':'Mozilla/5.0'}),timeout=300) as r,open(path,'wb') as f:
            while b:=r.read(1<<20): f.write(b)
    z=zipfile.ZipFile(path); R={}
    for f in z.namelist():
        if not f.endswith('.xml') or not re.search(r'\d{3}AC\d',f): continue
        m=re.search(r'<LawTitle([^>]*)>(.*?)</LawTitle>',z.open(f).read(9000).decode('utf8','ignore'),re.S)
        a=m and re.search(r'Abbrev="([^"]+)"',m[1])
        if not a: continue
        t=re.sub('<[^>]+>','',m[2]).strip()
        if len(t)<=12 and not t.endswith('に関する法律'): continue
        c=[unicodedata.normalize('NFKC',x.strip()) for x in html.unescape(a[1]).split(',')]
        c=[x for x in c if x and x not in NG and len(x)<len(t)-2 and len(x)<=24]
        if c: R[t]=next((x for x in c if len(x)>=5),c[0])
    if len(R)<300: sys.exit(f'略称が少なすぎるので保存しない: {len(R)}')
    open(D+'/egov_nick.tsv','w').write(''.join(f'{k}\t{v}\n' for k,v in sorted(R.items()))); print('公式略称',len(R))
main(*sys.argv[1:2])
