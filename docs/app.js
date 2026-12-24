'use strict';
// ページ本体（index.html）は最大10分ブラウザに残るので、開くたびに最新の版と照らし、古ければ1度だけ読み直す
const fresh=()=>fetch('version.txt?'+Date.now(),{cache:'no-store'}).then(r=>r.ok?r.text():'').then(v=>{v=v.trim();
 if(/^\d{14}$/.test(v)&&v>document.documentElement.dataset.v&&!location.search.includes(v))location.replace(location.pathname+'?v='+v+location.hash)}).catch(()=>{});
fresh();addEventListener('pageshow',e=>{if(e.persisted)fresh()});
const V=document.documentElement.dataset.v,$=i=>document.getElementById(i);
const E=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const P={filt:'<path d="M4 5h16l-6 8v6l-4-2v-4z"/>', // 線だけの小さなアイコン
gov:'<path d="M3 10 12 4l9 6M5 10v8M10 10v8M14 10v8M19 10v8M3 20h18"/>',
mem:'<circle cx="12" cy="8" r="4"/><path d="M4 20c1-4 4-6 8-6s7 2 8 6"/>',
star:'<path d="m12 3 2.7 5.8 6.3.8-4.6 4.3 1.2 6.3L12 17.100l-5.600 3.100 1.200-6.300L3 9.600l6.300-.8z"/>',
loop:'<path d="M4 12a8 8 0 0 1 14-5l2 2M20 4v5h-5M20 12a8 8 0 0 1-14 5l-2-2M4 20v-5h5"/>',
ok:'<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
ng:'<circle cx="12" cy="12" r="9"/><path d="m9 9 6 6M15 9l-6 6"/>',
wait:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
talk:'<path d="M4 5h16v11H10l-5 4v-4H4z"/>',
off:'<path d="M5 21V4h9v17M14 9h5v12M3 21h18M8 8h3M8 12h3M8 16h3"/>',
vote:'<path d="M4 12h16v8H4zM8 12V4h8v8M10 8l1.500 1.500L14 6.500"/>',
news:'<path d="M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M7 9h7M7 12h7M7 15h4"/>',
doc:'<path d="M6 3h9l4 4v14H6zM15 3v4h4M9 12h7M9 16h7"/>'};
const I=n=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;
const KN={閣法:'gov',衆法:'mem',参法:'mem'},KL={閣法:'閣法',衆法:'議員立法（衆）',参法:'議員立法（参）'};
const SI={成立:'ok',廃案:'ng',否決:'ng',撤回:'ng',継続:'loop',審議中:'wait'};
const md=d=>{if(!d)return'';const a=d.split('-');return +a[1]+'月'+ +a[2]+'日'},ymd=d=>d?+d.slice(0,4)+'年'+md(d):'';
// スマホでは検索欄をヘッダーの中に置く
{const mq=matchMedia('(max-width:700px)'),q=document.querySelector('.q'),ses=document.querySelector('.ses'),put=()=>mq.matches?$('help').before(q):ses.after(q);put();mq.addEventListener('change',put)}
let X,S,L=[],ALL=null,F={},so={k:'',r:0},cur=[];
const load=u=>fetch(`data/${u}.json?v=${V}`).then(r=>{if(!r.ok)throw 0;return r.json()});
const parties=(o,w)=>(o?.[w]||[]);
const SH=[[/^自由民主党/,'自民'],[/^(立憲|立民)/,'立憲'],[/^(日本維新|おおさか|維新の党|維新・元気|維新$)/,'維新'],[/^国民民主/,'国民'],[/^国民新/,'国新'],[/^(国民の生活|生活の党)/,'生活'],[/^国民の声/,'国声'],[/^国会改革/,'国連'],[/^公明/,'公明'],[/^日本共産党/,'共産'],[/^参政党/,'参政'],[/^れいわ/,'れ新'],[/^中道/,'中道'],[/^日本保守党/,'保守'],[/^チームみらい/,'みらい'],[/^社会民主/,'社民'],[/^民主党/,'民主'],[/^民進党/,'民進'],[/^自由党/,'自由'],[/^希望の/,'希望'],[/^(新党改革|たちあがれ日本・新党改革|改革クラブ)/,'改革'],[/^たちあがれ/,'た日'],[/^みんなの/,'みんな'],[/^沖縄/,'沖縄'],[/^各派/,'無所属'],[/^無所属/,'無ク'],[/^日本のこころ/,'こころ'],[/^日本を元気/,'元気'],[/^みどりの/,'みどり'],[/^ＮＨＫ/,'Ｎ党'],[/^次世代/,'次世代'],[/^結いの/,'結い'],[/^碧水/,'碧水'],[/^いのち/,'いのち'],[/^新党大地/,'大地'],[/^志士/,'志士'],[/^(21|２１)/,'21ク'],[/君$/,'個人']];
const short=n=>{for(const[r,s]of SH)if(r.test(n))return s;return n};
// 一覧で使う1文字の略字（先頭の字で区別できないものだけ指定）
const C1={自由:'由',民進:'進',国新:'新',国声:'声',国連:'連',国守:'守',保守新党:'保',維教:'教',た日:'た',無ク:'ク',みどり:'緑',未来:'未',民維ク:'ク',立国社:'合',改会:'改'};
const c1=s=>C1[s]||s[0];
const total=b=>(b.c?.[0]||0)+(b.c?.[1]||0);
const ORDER=['自民','公明','維新','維教','立憲','民主','民進','希望','中道','国民','共産','れ新','社民','参政','みんな','みらい','生活','自由','保守','保守新党'];
const byOrder=a=>[...a].sort((x,y)=>(ORDER.indexOf(x)+1||99)-(ORDER.indexOf(y)+1||99));
const DONE=/可決|修正|成案決定/,skip=/^(各派|無所属の会)|君$/;
// 可決なら反対した会派、否決なら賛成した会派。衆参の本会議を合わせ、本会議がなければ衆院委員会
function brief(b){const v=b.v||{},all=[v.sp,v.up,v.sc].filter(Boolean),set=(a,w)=>byOrder(new Set(a.flatMap(o=>(o[w]||[]).filter(x=>!skip.test(x)).map(short))));
 const no=all.find(o=>o.r==='否決');
 if(b.st!=='成立'&&no)return['y','賛成',set([no],'y')];
 let a=[v.sp,v.up].filter(o=>o&&DONE.test(o.r));if(!a.length&&v.sc&&DONE.test(v.sc.r))a=[v.sc];
 if(!a.length)return['','',[]];
 const n=set(a,'n');if(n.length)return['n','反対',n];
 if(a.every(o=>o.w==='全会一致'))return['u','全会一致',[]];
 const m=byOrder(new Set(a.flatMap(o=>(o.m||[]).map(x=>short(x.replace(/（賛.*/,''))))));return m.length?['m','一部反対',m]:['','賛成多数',[]]}
// 会派の議員数（衆参の合計、各国会の召集日）が多い順。［最初の国会, 順番］。出典は衆議院「衆議院の動き」の会派別議員数の推移と両院の会派別所属議員数
const SEAT=[[153,'自民 民主 公明 共産 自由 社民 国連 保守 保守新党 無ク 21ク'],[158,'自民 民主 公明 共産 社民 無ク 改革 みどり'],[163,'自民 民主 公明 共産 社民 国民 国新 改革'],
[172,'民主 自民 公明 共産 社民 国民 みんな 国新 改革 日本 国守 た日'],[175,'民主 自民 公明 みんな 共産 社民 国民 きづな 国新 改革 日本 大地 改会 減税 国守'],[181,'民主 自民 生活 公明 みんな 共産 社民 維新 太陽 大地 国新 改会 減税 みどり 改革'],
[182,'自民 民主 維新 公明 みんな 生活 共産 社民 みどり 国新 改革 大地'],[184,'自民 民主 維新 公明 みんな 共産 結い 生活 社民 改革'],[187,'自民 民主 維新 公明 次世代 みんな 共産 生活 社民 無ク 改革'],
[188,'自民 民主 公明 維新 共産 次世代 元気 社民 生活 無ク 改革'],[190,'自民 民進 民維ク 民主 公明 共産 維新 結集 生活 社民 元気 こころ 無ク 改革'],[191,'自民 民進 公明 共産 維新 希望 生活 社民 こころ 無ク 沖縄'],
[195,'自民 立憲 公明 希望 民進 共産 維新 無会 社民 国声 無ク 沖縄'],[196,'自民 国民 立憲 公明 希望 民進 共産 維新 無会 自由 社民 国声 沖縄'],[197,'自民 立憲 国民 公明 維新 共産 無会 社保 希望 自由 社民 未来 沖縄'],
[200,'自民 立国社 立憲 国民 公明 維新 共産 希望 社民 れ新 沖縄 碧水 みんな'],[202,'自民 立憲 公明 維新 国民 共産 れ新 沖縄 碧水'],[206,'自民 立憲 公明 維新 国民 共産 れ新 有志 沖縄 碧水'],[209,'自民 立憲 維新 維教 公明 国民 共産 れ新 有志 沖縄 Ｎ党'],
[215,'自民 立憲 維新 公明 国民 共産 れ新 参政 有志 保守 Ｎ党 沖縄 社民'],[218,'自民 立憲 維新 国民 公明 参政 れ新 共産 有志 改革 保守 沖縄 社民 みらい こども'],[221,'自民 維新 国民 中道 立憲 参政 公明 みらい 共産 れ新 いのち 保守 沖縄 社民 志士']].map(([s,o])=>[s,o.split(' ')]);
const seat=x=>{const o=SEAT.filter(z=>z[0]<=S.s).pop()[1];return o.indexOf(x)+1||99};
function vcell(b){const[c,l,a]=brief(b),k=[...a].sort((x,y)=>seat(x)-seat(y));return`<span class="v ${c||'z'}" title="${E(l+(a.length?'：'+a.join('、'):''))}">${a.length?'':l||'採決なし'}${a.map(x=>{const n=k.indexOf(x);return`<b style="--n:${n}"${n>4?' class="over"':''}>${E(c1(x))}</b>`}).join('')}</span>`}
// 見出し＝並べ替えボタン。val は小さいほど先、null は常に最後。t は［1回目, 2回目］の並び順の名前
const MO=['内閣官房','内閣法制局','人事院','内閣府','宮内庁','公正取引委員会','国家公安委員会','警察庁','個人情報保護委員会','金融庁','消費者庁','こども家庭庁','デジタル庁','復興庁','総務省','法務省','外務省','財務省','文部科学省','厚生労働省','農林水産省','経済産業省','国土交通省','環境省','防衛庁','防衛省'];
const last=b=>[b.v?.sp?.d,b.v?.up?.d].filter(Boolean).sort().pop()||'0000-00-00',dn=d=>+d.replace(/-/g,'');
const cnt=i=>b=>b.st==='成立'&&!total(b)?null:-(b.c?.[i]||0);
const opp=b=>{const[c,l,a]=brief(b);if(c==='y'){const o=[b.v.sp,b.v.up,b.v.sc].find(o=>o?.r==='否決');return-new Set((o.n||[]).filter(x=>!skip.test(x)).map(short)).size}return c==='n'?-a.length:c==='m'?-.5:c==='u'?0:l?-.2:null};
const SO={st:['結果',['成立が先（新しい順）','不成立が先'],b=>['成立','継続','審議中','廃案','撤回','否決'].indexOf(b.st)*1e9-dn(last(b))],
kd:['種',['閣法が先','議員立法が先'],b=>['閣法','衆法','参法'].indexOf(b.kd)],
nm:['法案',['提出が早い順','提出が遅い順'],b=>b.sd?dn(b.sd):null],
mi:['省庁',['省庁ごと','省庁ごと（逆順）'],b=>{const m=(b.mi||'').split('・')[0];return m?(MO.indexOf(m)+1||99):null}],
hc:['<span>衆<em>院委</em></span>',['衆院の審議が多い順','衆院の審議が少ない順'],cnt(0)],
uc:['参',['参院の審議が多い順','参院の審議が少ない順'],cnt(1)],
tm:['時間',['審議時間が長い順','審議時間が短い順'],b=>-mins(b)||null],
v:['賛否',['反対した政党が多い順','反対した政党が少ない順'],opp]};
function heads(){$('head').innerHTML=Object.entries(SO).map(([k,[n,t]])=>{const on=so.k===k;return`<button type="button" class="h-${k}" data-s="${k}" aria-pressed="${on}" title="${on?`今は${t[so.r]}`:`押すと${t[0]}`}">${n}${k==='nm'?'<small>提出順</small>':''}<svg viewBox="0 0 8 12" aria-hidden="true"><path class="${on&&so.r?'on':''}" d="M4 0 8 5H0z"/><path class="${on&&!so.r?'on':''}" d="M4 12 0 7h8z"/></svg></button>`}).join('')+'<span></span>';
 $('sinfo').innerHTML=so.k?`<b>${SO[so.k][1][so.r]}</b><button type="button" id="undo">元の並びに戻す</button>`:'見出しを押すと並べ替え'}
function sortBy(k){so=k!==so.k?{k,r:0}:so.r||!k?{k:'',r:0}:{k,r:1};heads();draw();const y=$('line').offsetTop;if(scrollY>y)scrollTo(0,y)}
$('head').onclick=e=>{const b=e.target.closest('button');if(b)sortBy(b.dataset.s)};
$('sinfo').onclick=e=>{if(e.target.id==='undo')sortBy('')};
const MS={内閣官房:'官房',内閣府:'内府',文部科学省:'文科',厚生労働省:'厚労',農林水産省:'農水',経済産業省:'経産',国土交通省:'国交',デジタル庁:'デジ',こども家庭庁:'こ家',公正取引委員会:'公取',個人情報保護委員会:'個情'};
const ms=b=>{const a=(b.mi||'').split('・')[0];return MS[a]||a.slice(0,2)};
// 衆議院の委員会の2文字略称（上から順に照らす）
const CS=[['政治倫理','倫選'],['政治改革','政改'],['地域活性化','地こ'],['特殊法人','特法'],['地方創生','地創'],['武力攻撃','有事'],['海賊','海賊'],['テロリズム','テロ'],['国家安全保障','国安'],['沖縄','沖北'],['個人情報','個情'],['社会保障と税','一体'],['教育','教育'],['環太平洋','TPP'],['行政改革','行革'],['決算','決算'],['青少年','青少'],['平和安全','平安'],['科学技術','科技'],['拉致','拉致'],['復興','復興'],['郵政','郵政'],['消費者','消費'],['災害','災害'],['憲法','憲法'],['議院運営','議運'],['厚生労働','厚労'],['国土交通','国交'],['財務金融','財金'],['経済産業','経産'],['農林水産','農水'],['文部科学','文科'],['安全保障','安保']];
const cs=n=>{if(!n)return'';for(const[k,v]of CS)if(n.includes(k))return v;return n.slice(0,2)};
const KF={閣法:'内閣提出法律案（閣法）',衆法:'衆議院議員提出法律案（衆法）',参法:'参議院議員提出法律案（参法）'};
const SL={廃案:'不成立',継続:'継続'},sl=b=>SL[b.st]||b.st,sc=b=>b.st==='成立'?'ok':b.st==='継続'||b.st==='審議中'?'lo':b.st==='否決'?'rj':'ng';
const res=b=>`<span class="s ${sc(b)}">${sl(b)}</span>`,knd=b=>`<span class="k ${KN[b.kd]}" title="${KF[b.kd]}">${b.kd[0]}<em>${b.kd[1]}</em></span>`;
const heat=m=>!m?0:m<180?1:m<480?2:m<1200?3:4; // 審議時間（分）：3・8・20時間で区切る
const mins=b=>b.h?b.h[0]+b.h[1]:0; // 一覧に出す時間（分）
function tcell(b){const m=mins(b);if(!m){const w=total(b)?(b.m||[]).some(x=>x[2]!=='本会議'&&/kokkai/.test(x[5]))?['まだ不明','会議録はあるが、時間をまだ計測していない']:['まだ不明','会議録が未公開のため、審議時間がまだわからない']:b.st==='成立'?['–','委員会の審議の記録なし']:[0,'委員会の審議なし'];return`<span class="c tm c0${total(b)?' wt':''}" title="${w[1]}">${w[0]}</span>`}
 return`<span class="c tm c${heat(m)}" title="委員会の審議 衆${hm(b.h[0])}・参${hm(b.h[1])}${b.hx?'（時間のわからない会議を除く）':''}">${Math.max(m/60,.1).toFixed(1)}${b.hx?'<i>+</i>':''}<em>時間</em></span>`}
function row(b){const imp=so.k&&b.j?'<i class="mk imp" title="重要広範議案（推定）">重</i>':'',c=b.c||[0,0],past=b.ap.some(z=>z<S.s);
 const wait=b.st==='成立'&&!total(b),cc=(v,h)=>`<span class="c uc${v?'':' c0'}" title="${h}の委員会 ${v}回">${wait?'–':v}</span>`;
 return `<details class="b" data-k="${b.k}"><summary class="r">${res(b)}${knd(b)}<span class="t" title="${E(b.t)}">${E(b.nm||b.t)}${imp}${b.md?'<i class="mk" title="修正あり">修</i>':''}${b.fu?'<i class="mk" title="附帯決議あり">附</i>':''}${past?`<span title="前の国会からの継続審議" role="img" aria-label="前の国会からの継続審議">${I('loop')}</span>`:''}</span><span class="mi" title="${E(b.mi||'')}">${E(ms(b))}</span><span class="c hc${c[0]?'':' c0'}" title="衆議院 ${E(b.hc||'委員会')} ほか計${c[0]}回"><i>${E(cs(b.hc))}</i>${wait?'–':c[0]}</span>${cc(c[1],'参議院')}${tcell(b)}${vcell(b)}<span class="o" aria-hidden="true"></span></summary><div class="d"></div></details>`}
const hm=v=>v<60?v+'分':(v/60).toFixed(1).replace('.0','')+'時間',ht=b=>b.h?`${hm(b.h[0]+b.h[1])}${b.hx?'以上':''}`:'';
const sd=d=>{const a=d.split('-');return +a[1]+'/'+ +a[2]},NO='<span class="none">なし</span>';
const row1=(a,c)=>`<tr${c?` class="${c}"`:''}>${a}</tr>`,sec=(l,n)=>`<tr class="h"><th colspan="${n}">${l}</th></tr>`;
const cname=n=>/連合/.test(n)?'連合審査会':n.replace(/^我が国及び国際社会の/,'').replace(/に関する(調査)?特別委員会/,'特別委').replace(/特別委員会/,'特別委');
function facts(b){const c=(l,x)=>`<th>${l}</th><td>${x||NO}</td>`; // 3行の表。項目の位置は全法案で同じ
 return `<table class="tb f2">${row1(c('提出',b.kd==='閣法'?'内閣':E(b.by))+(b.kd==='閣法'?c('省庁',b.mi&&E(b.mi)+(b.g?'<small>（推定）</small>':'')):c('会派',E(b.pt||''))))}${row1(c('継続',b.ap.length>1&&'第'+b.ap.map(x=>x===S.s?`<b>${x}</b>`:`<a href="#${x}/${b.k}">${x}</a>`).join('・')+'回')+c('法律',b.ln?`第${E(b.ln)}号`:b.st==='成立'&&'公布前'))}${row1(c('修正',b.md&&[...new Set(b.md)].map(x=>x==='衆'&&b.ms?`<a href="${E(b.ms[0])}">衆院（${b.ms[1]?'修正案':'要旨'}）</a>`:({衆:'衆院',参:'参院'})[x]).join('・')+'で修正')+c('附帯',b.fu&&[b.fu[0]&&(b.fu[0]===1?'衆院':`<a href="${E(b.fu[0])}">衆院${/kokkai/.test(b.fu[0])?'（会議録）':''}</a>`),b.fu[1]&&(b.fu[1]===1?'参院':`<a href="${E(b.fu[1])}">参院</a>`)].filter(Boolean).join('・')))}</table>`}
function timeline(b){const v=b.v||{},pm=new Set(b.j?.c?[b.j.p,...b.j.c.map(c=>c[2])]:[]),R=[],V={衆:{c:v.sc,p:v.sp},参:{c:v.uc,p:v.up}},used=new Set;
 // 同じ国会・同じ委員会は1行にまとめる。本会議は1日1行
 for(const m of [...(b.m||[])].sort((x,y)=>x[3].localeCompare(y[3]))){const r=m[2]!=='本会議'&&R.find(l=>l.s===m[0]&&l.h===m[1]&&l.n===m[2]);r?r.a.push(m):R.push({s:m[0],h:m[1],n:m[2],a:[m]})}
 for(const r of R){r.d=r.a[0][3];r.e=r.a[r.a.length-1][3]}
 for(const h of['衆','参'])for(const k of['c','p']){const o=V[h][k];if(!o)continue;const pl=k==='p',r=R.find(r=>r.s===S.s&&r.h===h&&(r.n==='本会議')===pl&&!/連合|公聴会|参考人会/.test(r.n)&&r.e===o.d&&!r.o);
  r?r.o=o.r:R.push({s:S.s,h,n:pl?'本会議':(b.cm?.[h==='衆'?0:1]||'委員会'),a:[],d:o.d,e:o.d,o:o.r})}
 const first=(v.up?.d||'9')<(v.sp?.d||'9')?'参':'衆',rk=r=>(r.h===first?0:10)+(r.n==='本会議'?(r.o?5:0):/連合|公聴会|参考人会/.test(r.n)?3:2);
 R.sort((x,y)=>x.d.localeCompare(y.d)||rk(x)-rk(y));
 let h='',ses=0;const last=R.filter(r=>r.o&&r.n==='本会議').map(r=>r.e).sort().pop();
 const days=b.st==='成立'&&b.sd&&last?`（${Math.round((Date.parse(last)-Date.parse(b.sd))/864e5)}日間）`:'';
 h+=sec((b.st==='成立'?'提出から成立まで':'提出からの経過')+days+(b.h?`　委員会の審議 ${ht(b)}`:''),4)+(R.some(r=>r.a.some(m=>m[5]&&!/kokkai/.test(m[5])))?row1('<td colspan="4"><span class="gzk"></span> 枠線の日は会議録がまだ出ていないため、公報の委員会経過に飛びます。会議録が出たら、会議録へのリンクに変わります</td>','nt'):'')+row1('<th></th><th>会議</th><th>開催日（押すと会議録）</th><th>結果</th>','ph');
 const day=m=>m[5]&&!/kokkai/.test(m[5])?`<a class="gz" title="会議録は未公開。公報の委員会経過を開く" href="${m[5]}">${sd(m[3])}</a>`:m[5]?`<a class="${pm.has(m[5])?'pm':''}" href="${m[5]}"${pm.has(m[5])?' title="総理が答弁"':''}>${sd(m[3])}</a>`:`<span title="会議録なし・公開前">${sd(m[3])}</span>`;
 const pt=(l,d)=>row1(`<td colspan="2" class="bd">${l}</td><td class="da">${d}</td><td></td>`);
 if(b.sd)h+=pt('国会に提出',`${b.sd.slice(0,4)}/${sd(b.sd)}`);
 for(const r of R){if(r.s!==ses){if(ses||b.ap[0]!==r.s)h+=row1(`<td colspan="4">第${r.s}回国会（${r.d.slice(0,4)}年）</td>`,'ses');ses=r.s}
  const bad=/否決/.test(r.o||'');
  h+=row1(`<td class="hs">${r.h}</td><td title="${E(r.n)}">${E(cname(r.n))}${r.h==='衆'&&r.n==='本会議'&&!r.o&&r.d===b.pi?'<small> 趣旨説明</small>':''}${(x=>x?`<small class="hr">${hm(x)}</small>`:'')(r.a.reduce((s,m)=>s+(m[6]||0),0))}</td><td><div class="dt">${r.a.length?r.a.map(day).join(''):`<span>${sd(r.d)}</span>`}</div></td><td class="rs ${r.o?(bad?'bad':'ok1'):''}">${E(r.o||'')}</td>`)}
 if(b.h)h+=row1(`<td colspan="4">時間は会議録の開会・休憩・散会の時刻から計算した目安${b.hx?'。時間のわからない会議は含まない':''}</td>`,'nt');
 const end={継続:'次の国会へ継続',廃案:'成立せず会期終了',審議中:'審議中',撤回:'撤回'}[b.st];
 if(end)h+=pt(end,/継続|廃案/.test(b.st)&&S.end?sd(S.end):'');
 
 if(pm.size)h+=row1('<td colspan="4"><span class="pmk"></span> 濃い橙は総理が答弁した日（重要広範と推定した根拠）</td>','nt');
 return `<table class="tb tl"><colgroup><col class="t1"><col class="t2"><col><col class="t4"></colgroup>${h}</table>`}
function votes(b){const v=b.v||{},R=[['衆委',v.sc],['衆本',v.sp],['参本',v.up]].filter(r=>r[1]&&!/継続審査/.test(r[1].r)).map(([n,o])=>{const m=new Map,put=(a,k)=>{for(const x of a||[]){const z=x.replace(/（賛.*/,''),s=short(z);m.set(s,m.has(s)&&m.get(s)[0]!==k?['m',m.get(s)[1]+'、'+x]:[k,x])}};put(o.y,'y');put(o.n,'n');put(o.m,'m');return{n,o,m}});
 const P=byOrder(new Set(R.flatMap(r=>[...r.m.keys()]))),W={y:['○','賛成'],n:['×','反対'],m:['△','割れた']},N=P.length;
 if(!R.length)return`<table class="tb">${sec('政党別の賛否',1)}<tr><td>${NO}（採決の記録なし）</td></tr></table>`;
 return `<table class="tb vt"><colgroup><col class="v1"><col class="v2">${N?`<col span="${N}">`:'<col>'}</colgroup>${sec('政党別の賛否',2+(N||1))}${N?row1(`<th></th><th>結果</th>${P.map(p=>`<th title="${E(p)}"><span class="pw${p.length>2?' p3':''}">${E(p)}</span><span class="n1">${E(c1(p))}</span></th>`).join('')}`,'ph'):''}${R.map(r=>{const c=r.o.c,k=c?.length?`${c[0]}対${c[1]}`:r.o.w==='全会一致'?'全会一致':'';
  return row1(`<th>${r.n}</th><td class="rs ${/否決/.test(r.o.r)?'bad':'ok1'}">${E(r.o.r)}${k?`<small>${r.o.u?`<a href="${E(r.o.u)}" title="議員別の投票">${k}</a>`:k}</small>`:''}</td>${r.m.size?P.map(p=>{const x=r.m.get(p);return x?`<td class="${x[0]}" title="${E(x[1])} ${W[x[0]][1]}">${W[x[0]][0]}</td>`:'<td class="z"></td>'}).join(''):`<td class="none" colspan="${N||1}">会派別の記録なし</td>`}`)}).join('')}${b.am?row1(`<th>修正</th><td colspan="${1+(N||1)}" class="lt">${E(b.am)}</td>`):''}</table>`}
function gist(b){if(!b.sm||b.st!=='成立')return'';const[l,p,e,a,f,h,q0]=b.sm,U=x=>`<ul>${x.map(y=>`<li>${E(y)}</li>`).join('')}</ul>`; // 要約（公式の議案要旨・修正案要旨・附帯決議をもとにAIが作成し、data/summary.json に置く）
 const A=(u,t)=>typeof u==='string'?`<a href="${E(u)}">${t}</a>`:t,fu=b.fu||[],q=[...q0].filter(x=>typeof fu[x==='衆'?0:1]!=='string');
 return`<table class="tb sm">${sec('内容',1)}<tr><td><b>${E(l)}</b>${U(p)}${e?`<p>施行：${E(e)}</p>`:''}</td></tr>${a.length?`<tr><td><b class="h">国会での修正（${A(b.ms?.[0],'衆院')}）</b>${U(a)}</td></tr>`:''}${f.length||q.length?`<tr><td><b class="h">附帯決議${h?`（${[...h].map(x=>A(fu[x==='衆'?0:1],x+'院')).join('・')}）`:''}</b>${f.length?U(f):''}${q.length?`<p>${q.map(x=>x+'院').join('・')}の附帯決議は、本文がまだ確認できていません</p>`:''}</td></tr>`:''}<tr><td><p class="by">AIが<a href="${E(b.u?.[1]||'')}">参議院の議案要旨</a>${a.length?'・修正案要旨':''}${f.length?'・附帯決議':''}をもとに作成。${f.length?'附帯決議はおもな項目だけ。':''}正確な内容は公式の文書で確認を</p></td></tr></table>`}
function body(b){const u=b.u||[],L=[u[0]&&['衆議院',u[0]],u[1]&&['参議院（条文）',u[1]],u[2]&&['法制局',u[2]]].filter(Boolean);
 return `<p class="full">正式名称：${E(b.t)}</p>${gist(b)}${facts(b)}${timeline(b)}${votes(b)}<table class="tb nw"><colgroup><col class="n1c"><col class="n2c"><col></colgroup>${sec('成立時の報道',3)}${b.st==='成立'?(b.n||[]).map(a=>row1(`<td class="da">${sd(a[3])}</td><td class="nm1" title="${E(a[1])}">${E(a[1])}</td><td><a href="${E(a[2])}">${E(a[0])}</a></td>`)).join('')+(b.q?row1(`<td colspan="3">${b.n?.length?'':b.ns?'<span class="none">自動検索は最新の国会だけ</span> ':'<span class="none">自動検索では見つからず</span> '}<a href="https://news.google.com/search?hl=ja&gl=JP&ceid=JP:ja&q=${encodeURIComponent(b.q)}">Googleニュースで探す</a></td>`):''):`<tr><td colspan="3">${NO}</td></tr>`}</table><table class="tb lk">${b.gi?`<tr><th>要旨</th><td colspan="${L.length||1}"><details><summary>読む</summary>${E(b.gi)}${b.gi.length>=260?'…（続きは参議院のページ）':''}</details></td></tr>`:''}<tr><th>公式</th>${L.map(l=>`<td><a href="${l[1]}">${l[0]}</a></td>`).join('')}</tr></table>`}
function draw(){
 cur=L.filter(b=>(!F.kd||(F.kd==='閣法')===(b.kd==='閣法'))&&(!F.j||b.j)&&(!F.c||b.ap.some(x=>x<S.s))&&(!F.m||b.md)&&(!F.f||b.fu)&&(!F.st||(F.st==='他'?b.st!=='成立':b.st===F.st))&&(!F.mi||(b.mi||'').split('・').includes(F.mi))
  &&(!F.pa||[b.v?.sp,b.v?.up,b.v?.sc].some(o=>parties(o,F.pv||'n').map(short).includes(F.pa))));
 if(so.k){const f=SO[so.k][2],d=so.r?-1:1,m=new Map(cur.map(b=>[b,f(b)]));cur.sort((a,b)=>{const x=m.get(a),y=m.get(b);return x===y?0:x===null?1:y===null?-1:(x-y)*d})}
 $('sum').textContent=`${S.start?S.start.slice(0,4)+'/'+sd(S.start)+'〜'+(S.end?(S.end.slice(0,4)===S.start.slice(0,4)?'':S.end.slice(0,4)+'/')+sd(S.end):''):''}　${cur.length===L.length?`${L.length}法案、うち成立${S.e}`:`${cur.length}法案（全${L.length}法案中）`}`;
 const G=[['重要広範議案（推定）','star',b=>b.j,'key'],['閣法（内閣提出）','gov',b=>b.kd==='閣法'],['議員立法：成立','mem',b=>b.st==='成立'],['議員立法：不成立・継続','mem',()=>1,'',1]];
 const used=new Set,narrow=cur.length<L.length;let h='';
 if(so.k)h=cur.map(row).join('');else for(const[n,ic,f,cl,shut]of G){const a=cur.filter(b=>!used.has(b.k)&&f(b));if(!a.length)continue;a.forEach(b=>used.add(b.k));const e=a.filter(b=>b.st==='成立').length;
  h+=`<details class="g ${cl||''}" ${shut&&!narrow?'':'open'}><summary>${I(ic)}${n}<small>${a.length}法案${e&&e<a.length?`、成立${e}`:''}</small></summary>${a.map(row).join('')}</details>`}
 $('head').hidden=!cur.length;$('list').innerHTML=h||'<p>条件に合う法案はありません。</p>'}
const rank=(f)=>{const m=new Map;for(const b of L)for(const x of f(b))x&&m.set(x,(m.get(x)||0)+1);return[...m].sort((a,b)=>b[1]-a[1]).map(x=>x[0])};
async function open(s,k){S=X.sessions.find(x=>x.s===+s)||X.sessions[0];$('ses').value=S.s;L=await load(S.s);
 LS={st:['成立','他',...['継続','否決','撤回','審議中'].filter(x=>L.some(b=>b.st===x))],mi:rank(b=>(b.mi||'').split('・')),pa:rank(b=>new Set([b.v?.sp,b.v?.up,b.v?.sc].flatMap(o=>[...parties(o,'y'),...parties(o,'n')]).map(short)))};
 for(const i of['st','mi','pa'])if(!LS[i].includes(F[i]))delete F[i]; // 選んだ国会にない条件は外す
 if(k){F={};so={k:'',r:0}}
 heads();filt();
 draw();if(k){const e=document.querySelector(`[data-k="${k}"]`);if(e){e.closest('.g').open=true;e.open=true;e.scrollIntoView()}}}
// 絞り込み：条件はすべて F に入れ、1つのボタンの中で選ぶ。選んだ条件はボタンの横に並べ、押すと外れる
let LS={st:[],mi:[],pa:[]};
const FN={kd:v=>v==='閣法'?'閣法':'議員立法',j:()=>'重要広範',c:()=>'継続審議',m:()=>'修正あり',f:()=>'附帯決議あり',st:v=>v==='他'?'成立していない':v,mi:v=>v,pa:v=>`${v}が${F.pv==='y'?'賛成':'反対'}`};
function filt(){const on=Object.keys(FN).filter(k=>F[k]),B=(k,v,l,i)=>`<button type="button" data-f="${k}" data-v="${v}" aria-pressed="${F[k]===v}">${i?I(i):''}${l}</button>`;
 $('fb').innerHTML=I('filt')+'絞り込み'+(on.length?`<b>${on.length}</b>`:'');
 $('chips').innerHTML=on.map(k=>`<button type="button" data-x="${k}" aria-label="${E(FN[k](F[k]))}を外す">${E(FN[k](F[k]))}<span aria-hidden="true">×</span></button>`).join('')+(on.length>1?'<button type="button" class="all" data-x="">すべて外す</button>':'');
 const R=(l,x)=>`<div class="fr"><span>${l}</span><div>${x}</div></div>`,O=(k,l)=>`<select data-f="${k}" aria-label="${l}"><option value="">指定なし</option>${LS[k].map(x=>`<option${F[k]===x?' selected':''}>${E(x)}</option>`).join('')}</select>`;
 $('panel').innerHTML=R('種別',B('kd','閣法','閣法','gov')+B('kd','議','議員立法','mem'))+R('結果',LS.st.map(x=>B('st',x,FN.st(x))).join(''))+R('特徴',B('j','1','重要広範','star')+B('c','1','継続審議','loop')+B('m','1','修正あり')+B('f','1','附帯決議あり'))+R('省庁',O('mi','省庁'))+R('政党',O('pa','政党')+(F.pa?B('pv','n','反対した')+B('pv','y','賛成した'):''))}
const setF=(k,v)=>{if(k==='pv')F.pv=v;else if(!v||F[k]===v)delete F[k];else F[k]=v;if(F.pa)F.pv||='n';else delete F.pv;filt();draw()};
$('fb').onclick=()=>{const h=$('panel').hidden;$('panel').hidden=!h;$('fb').setAttribute('aria-expanded',h)};
$('chips').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.x)setF(b.dataset.x,'');else{F={};filt();draw()}};
$('panel').onclick=e=>{const b=e.target.closest('button');if(!b)return;const{f,v}=b.dataset;setF(f,v);$('panel').querySelector(`button[data-f="${f}"][data-v="${v}"]`)?.focus()};
$('panel').onchange=e=>{const k=e.target.dataset.f;setF(k,e.target.value);$('panel').querySelector(`select[data-f="${k}"]`).focus()};
$('list').addEventListener('toggle',e=>{const d=e.target;if(!d.matches?.('.b')||!d.open)return;const c=d.querySelector('.d');if(!c.innerHTML)c.innerHTML=body(L.find(b=>b.k===d.dataset.k))},true);
$('ses').onchange=()=>{location.hash=$('ses').value};
let tm;$('q').oninput=()=>{clearTimeout(tm);tm=setTimeout(find,180)};
async function find(){const q=$('q').value.normalize('NFKC').trim(),s=!!q;$('bar').hidden=$('sinfo').hidden=s;if(s)$('panel').hidden=true,$('fb').setAttribute('aria-expanded',false);if(!q)return draw();ALL||=await load('all');const w=q.split(/\s+/),r=ALL.filter(a=>w.every(x=>(a[1]+' '+a[6]+' '+a[7]).normalize('NFKC').includes(x)));
 $('sum').textContent=`「${q}」 全国会で${r.length}法案${r.length>200?'（新しい順に200件を表示）':''}`;$('head').hidden=true;
 $('list').innerHTML=r.slice(0,200).map(a=>`<div class="hit"><a href="#${a[2]}/${a[0]}"><div class="t">${E(a[7])}</div><div class="x">${res({st:a[3]})}${knd({kd:a[4]})}<span>第${a[2]}回国会</span>${a[5]?`<span class="key">${I('star')}重要広範（推定）</span>`:''}</div></a></div>`).join('')}
$('help').onclick=()=>{const h=$('about').hidden;$('about').hidden=!h;$('help').setAttribute('aria-expanded',h)};
const go=()=>{const[s,k]=decodeURIComponent(location.hash.slice(1)).split('/');$('q').value='';$('bar').hidden=$('sinfo').hidden=false;open(s,k).catch(()=>{$('sum').textContent='データを読み込めませんでした。時間をおいて開き直してください。'})};
$('about').innerHTML=`<ul><li><span class="s ok lg">成立</span> <span class="s lo lg">継続</span> <span class="s ng lg">不成立</span> <span class="s rj lg">否決</span> 結果</li><li><span class="k gov">閣</span> 内閣提出（閣法）</li><li><span class="k mem">衆</span> <span class="k mem">参</span> 議員立法（衆法・参法）</li><li>${I('star')} 重要広範議案（推定。一覧の先頭にまとめて表示。並べ替え中は <i class="mk imp">重</i>）</li><li>${I('loop')} 前の国会からの継続審議</li><li><span class="c c1 lg">2.9</span> <span class="c c2 lg">7.9</span> <span class="c c3 lg">19.9</span> <span class="c c4 lg">20.0</span> 審議時間（濃いほど長い。3・8・20時間で区切る）</li><li><i class="mk">修</i> 国会で修正　<i class="mk">附</i> 附帯決議あり</li><li><span class="v u">全会一致</span></li><li><span class="v n"><b>共</b><b>れ</b></span> 可決した法案に反対した政党</li><li><span class="v m"><b>い</b></span> 反対した議員がいる政党（党内で票が割れた）</li><li><span class="v y"><b>立</b><b>共</b></span> 否決された法案に賛成した政党</li></ul>
<p><b>並べ替え</b>は一覧の見出しを押します。もう1度押すと逆順、3度目で元の並びに戻ります。並べ替え中は、重要広範や閣法などの区切りをなくして1つの一覧にします。</p><p><b>スマホの一覧</b>では省庁・委員会・審議回数を省いています。政党は、衆参を合わせた会派の議員数（その国会の召集日）が多い順に5つまでです。すべての政党と省いた項目は、行を開くと見られます。</p><p><b>省庁</b>と<b>衆院委</b>は2文字に略しています（官房＝内閣官房、内府＝内閣府、こ家＝こども家庭庁、財金＝財務金融委員会、倫選＝政治倫理・公選法特別委員会、地こ＝地域・こども・デジタル特別委員会、有事＝武力攻撃事態特別委員会など）。衆院委は主に審議した委員会と衆院の審議回数、<b>参</b>は参院の委員会の審議回数です。<b>賛否</b>は衆参の本会議を合わせたもので、どちらかで反対した政党を略字（自＝自民、公＝公明、維＝維新、立＝立憲、国＝国民、共＝共産、れ＝れいわ、参＝参政、社＝社民、民＝民主など）で出します。政党別の全体は、行を開くと見られます。</p>
<p><b>重要広範議案</b>は、委員会に付託する前に本会議で趣旨説明と質疑を行う重要な議案のうち、各会派の合意で総理が本会議や委員会の質疑に出席するものです。公式の一覧が見つからないため、衆議院本会議の質疑で総理が答弁し、委員会の質疑にも総理が出席した内閣提出法案に印を付けています（推定）。</p>
<p><b>内容の要約</b>は、参議院が公開している議案要旨をもとにAI（Claude）が書いたものです。第217回国会（2025年）以降に成立した法案にあります。「国会での修正」と「附帯決議」は、公式の修正案要旨と附帯決議から、おもな項目を短くまとめています。附帯決議は、法律の運用などについて委員会が政府などに求めるもので、法的な拘束力はありません。文の最後の（衆院）（参院）は、その院の附帯決議にある項目です。</p><p><b>数字の見方</b>：たとえば「内閣 7　6　47.1」は、衆院は内閣委員会を中心に7回、参院は6回、合わせて47.1時間審議したという意味です。「+」は、会議録が未公開などで時間のわからない会議があり、実際はもっと長いことを示します。「まだ不明」は、委員会で審議されたものの、会議録が未公開などで時間を計算できない法案です。審議がなかったわけではなく、会議録が公開されると自動で時間に変わります。「0」は委員会で審議されていない法案です。</p><p><b>委員会の回数</b>は、継続審議になった分も含めた合計です。衆議院は公式の審査経過、参議院は会議録の議題から数え、参考人を呼ぶ手続きや閉会中審査の手続きだけの日は除いています。</p>
<p><b>審議時間</b>は、衆参の委員会の合計です。会議録にある開会・休憩・散会の時刻から計算した目安で、公式の数字ではありません。趣旨説明・参考人質疑・国会内の公聴会・採決を含み、休憩、本会議、地方公聴会などの派遣は含みません。同じ日に別の議題も扱ったときは、発言の文字数の割合で分けています。まとめて審議した法案には、それぞれ同じ時間が付きます。</p><p><b>報道の審議時間との違い</b>：報道は参考人質疑や趣旨説明を除くことがあり、その場合はここの数字のほうが長くなります。安全保障関連法（2015年）は、参院事務局の集計で衆院116.5時間・参院100.1時間、ここの計算では111.9時間・102.5時間です。</p><p><b>会派の賛否</b>は公式記録の会派名のままです。参議院は、押しボタン投票のときだけ会派別に出ます。</p>
<p><b>会議録</b>は公開まで数週間かかるため、最近の法案は両院の公報（委員会経過）で審議日を補っています。<b>附帯決議</b>は、下線のある院名を押すと全文を開きます。リンクは衆議院が第169回国会（2008年）以降、参議院が第164回国会（2006年）以降です。衆議院のそれより前は、採決した日の会議録を開きます。<b>修正</b>のリンクは、衆議院の修正案要旨か、修正案の条文を開きます。</p>`;
load('index').then(d=>{X=d;$('ses').innerHTML=d.sessions.map(s=>`<option value="${s.s}">第${s.s}回${s.type?' '+s.type:''}${s.start?' '+s.start.slice(0,4)+'年':''}</option>`).join('');
 $('foot').innerHTML=`<p>${ymd(d.updated)}更新。出典：衆議院「法律案等審査経過概要」「議案情報」、参議院「議案情報」「本会議投票結果」、国立国会図書館「国会会議録検索システム」、内閣法制局。記事の検索はGoogleニュース。各ページの情報を加工して作成。</p>`;go()}).catch(()=>{$('sum').textContent='データを読み込めませんでした。'});
addEventListener('hashchange',go);
