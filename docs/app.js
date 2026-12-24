'use strict';
const V=document.documentElement.dataset.v,$=i=>document.getElementById(i);
const E=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const P={ // 線だけの小さなアイコン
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
let X,S,L=[],ALL=null,kind='',juyo=false,kei=false,cur=[];
const load=u=>fetch(`data/${u}.json?v=${V}`).then(r=>{if(!r.ok)throw 0;return r.json()});
const parties=(o,w)=>(o?.[w]||[]);
const SH=[[/^自由民主党/,'自民'],[/^(立憲|立民)/,'立憲'],[/^(日本維新|おおさか|維新の党|維新・元気|維新$)/,'維新'],[/^国民民主/,'国民'],[/^国民新/,'国新'],[/^(国民の生活|生活の党)/,'生活'],[/^国民の声/,'国声'],[/^国会改革/,'国連'],[/^公明/,'公明'],[/^日本共産党/,'共産'],[/^参政党/,'参政'],[/^れいわ/,'れ新'],[/^中道/,'中道'],[/^日本保守党/,'保守'],[/^チームみらい/,'みらい'],[/^社会民主/,'社民'],[/^民主党/,'民主'],[/^民進党/,'民進'],[/^自由党/,'自由'],[/^希望の/,'希望'],[/^(新党改革|たちあがれ日本・新党改革|改革クラブ)/,'改革'],[/^たちあがれ/,'た日'],[/^みんなの/,'みんな'],[/^沖縄/,'沖縄'],[/^各派/,'無所属'],[/^無所属/,'無ク'],[/^日本のこころ/,'こころ'],[/^日本を元気/,'元気'],[/^みどりの/,'みどり'],[/^ＮＨＫ/,'Ｎ党'],[/^次世代/,'次世代'],[/^結いの/,'結い'],[/^碧水/,'碧水'],[/^いのち/,'いのち'],[/^新党大地/,'大地'],[/^志士/,'志士'],[/^(21|２１)/,'21ク'],[/君$/,'個人']];
const short=n=>{for(const[r,s]of SH)if(r.test(n))return s;return n};
// 一覧で使う1文字の略字（先頭の字で区別できないものだけ指定）
const C1={自由:'由',民進:'進',国新:'新',国声:'声',国連:'連',国守:'守',保守新党:'保',維教:'教',た日:'た',無ク:'無',みどり:'緑',未来:'未',民維ク:'ク',立国社:'合',改会:'改'};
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
function vcell(b){const[c,l,a]=brief(b);return`<span class="v ${c||'z'}" title="${E(l+(a.length?'：'+a.join('、'):''))}">${a.length?'':l||'採決なし'}${a.map(x=>`<b>${E(c1(x))}</b>`).join('')}</span>`}
$('head').innerHTML='<span>結果<i>・種</i></span><span class="st0">種</span><span class="nm">法案</span><span class="l">省庁</span><span>衆院委</span><span>参</span><span class="l">賛否</span><span></span>';
const MS={内閣官房:'官房',内閣府:'内府',文部科学省:'文科',厚生労働省:'厚労',農林水産省:'農水',経済産業省:'経産',国土交通省:'国交',デジタル庁:'デジ',こども家庭庁:'こ家',公正取引委員会:'公取',個人情報保護委員会:'個情'};
const ms=b=>{const a=(b.mi||'').split('・')[0];return MS[a]||a.slice(0,2)};
// 衆議院の委員会の2文字略称（上から順に照らす）
const CS=[['政治倫理','倫選'],['政治改革','政改'],['地域活性化','地こ'],['特殊法人','特法'],['地方創生','地創'],['武力攻撃','有事'],['海賊','海賊'],['テロリズム','テロ'],['国家安全保障','国安'],['沖縄','沖北'],['個人情報','個情'],['社会保障と税','一体'],['教育','教育'],['環太平洋','TPP'],['行政改革','行革'],['決算','決算'],['青少年','青少'],['平和安全','平安'],['科学技術','科技'],['拉致','拉致'],['復興','復興'],['郵政','郵政'],['消費者','消費'],['災害','災害'],['憲法','憲法'],['議院運営','議運'],['厚生労働','厚労'],['国土交通','国交'],['財務金融','財金'],['経済産業','経産'],['農林水産','農水'],['文部科学','文科'],['安全保障','安保']];
const cs=n=>{if(!n)return'';for(const[k,v]of CS)if(n.includes(k))return v;return n.slice(0,2)};
const KF={閣法:'内閣提出法律案（閣法）',衆法:'衆議院議員提出法律案（衆法）',参法:'参議院議員提出法律案（参法）'};
const SL={廃案:'不成立',継続:'継続'},sl=b=>SL[b.st]||b.st,sc=b=>b.st==='成立'?'ok':b.st==='継続'||b.st==='審議中'?'lo':'ng';
const res=b=>`<span class="s ${sc(b)}">${sl(b)}</span>`,knd=b=>`<span class="k ${KN[b.kd]}" title="${KF[b.kd]}">${b.kd[0]}</span>`;
const heat=v=>!v?0:v<3?1:v<6?2:v<10?3:4;
function row(b){const c=b.c||[0,0],past=b.ap.some(z=>z<S.s);
 const wait=b.st==='成立'&&!total(b),cc=(v,h)=>`<span class="c c${heat(v)}" title="${h}の委員会 ${v}回">${wait?'–':v}</span>`;
 return `<details class="b" data-k="${b.k}"><summary class="r">${res(b)}${knd(b)}<span class="t" title="${E(b.t)}">${b.j?`<span class="st" title="重要広範議案（推定）">${I('star')}</span>`:''}${E(b.nm||b.t)}${past?`<span title="前の国会からの継続審議" role="img" aria-label="前の国会からの継続審議">${I('loop')}</span>`:''}</span><span class="mi" title="${E(b.mi||'')}">${E(ms(b))}</span><span class="c hc c${heat(c[0])}" title="衆議院 ${E(b.hc||'委員会')} ほか計${c[0]}回"><i>${E(cs(b.hc))}</i>${wait?'–':c[0]}</span>${cc(c[1],'参議院')}${vcell(b)}<span class="o" aria-hidden="true"></span></summary><div class="d"></div></details>`}
const sd=d=>{const a=d.split('-');return +a[1]+'/'+ +a[2]},NO='<span class="none">なし</span>';
function timeline(b){const v=b.v||{},pm=new Set(b.j?.c?[b.j.p,...b.j.c.map(c=>c[2])]:[]),R=[],V={衆:{c:v.sc,p:v.sp},参:{c:v.uc,p:v.up}};
 // 会議を日付順に並べ、同じ会議が続く間は1段にまとめる
 const first=(v.up?.d||'9')<(v.sp?.d||'9')?'参':'衆',rk=m=>(m[1]===first?0:10)+(m[2]==='本会議'?(V[m[1]].p?.d===m[3]?5:0):2);
 for(const m of [...(b.m||[])].sort((x,y)=>x[3].localeCompare(y[3])||rk(x)-rk(y))){const l=R[R.length-1];
  if(l&&l.s===m[0]&&l.h===m[1]&&l.n===m[2]&&m[2]!=='本会議')l.a.push(m);else R.push({s:m[0],h:m[1],n:m[2],a:[m]})}
 for(const r of R){const pl=r.n==='本会議',o=V[r.h][pl?'p':'c'],e=r.a[r.a.length-1][3];r.d=r.a[0][3];r.e=e;if(o&&o.d===e&&r.s===S.s&&!o.used){r.o=o.r;o.used=1}}
 for(const h of['衆','参'])for(const k of['c','p']){const o=V[h][k];if(!o)continue;if(!o.used)R.push({s:S.s,h,n:k==='p'?'本会議':(b.cm?.[h==='衆'?0:1]||'委員会'),a:[],d:o.d,e:o.d,o:o.r,q:k==='p'?5:3});delete o.used}
 R.sort((x,y)=>x.e.localeCompare(y.e)||(x.h===y.h?(x.q||(x.o&&x.n==='本会議'?5:x.n==='本会議'?0:2))-(y.q||(y.o&&y.n==='本会議'?5:y.n==='本会議'?0:2)):x.h===first?-1:1));
 const L=[];let yr='',ses=0;
 const li=(d,e,c,x)=>{const y=(d||'').slice(0,4),yy=y&&y!==yr?`<small>${y}年</small>`:'';if(y)yr=y;L.push(`<li class="${c}"><time>${yy}${d?sd(d)+(e&&e!==d?`<br>〜${sd(e)}`:''):''}</time><div>${x}</div></li>`)};
 if(b.sd)li(b.sd,'','edge','<b>国会に提出</b>');
 for(const r of R){if(r.s!==ses){if(ses||b.ap[0]!==S.s)L.push(`<li class="ses"><time></time><div>第${r.s}回国会</div></li>`);ses=r.s}
  const bad=/否決/.test(r.o||''),one=r.a.length===1,lk=(m,l)=>m[5]?`<a class="${pm.has(m[5])?'pm':''}" href="${m[5]}"${pm.has(m[5])?' title="総理が答弁"':''}>${l}</a>`:`<span title="会議録なし・公開前">${l}</span>`;
  li(r.d,r.e,r.o?(bad?'bad':'good'):'',`<p><i class="hs">${r.h}</i><b>${E(r.n)}</b>${r.a.length>1?` ${r.a.length}回`:''}${!r.o&&r.h==='衆'&&r.n==='本会議'&&r.d===b.pi?' 趣旨説明・質疑':''}${r.o?`<span class="s ${bad?'bad':'ok'}">${E(r.o)}</span>`:''}${one?`<span class="dt">${lk(r.a[0],r.a[0][5]?'会議録':'会議録なし')}</span>`:''}</p>${r.a.length>1?`<div class="dt">${r.a.map(m=>lk(m,sd(m[3]))).join('')}</div>`:''}`)}
 let days='';
 if(b.st==='成立'){li(b.pr||'','','edge good',`<b>${b.pr?'公布':'成立'}</b>${b.ln?` 法律第${E(b.ln)}号`:''}`);if(b.pr&&b.sd)days=`（${Math.round((Date.parse(b.pr)-Date.parse(b.sd))/864e5)}日間）`}
 else if(b.st==='継続')li(S.end||'','','edge cont','<b>次の国会へ継続</b>');
 else if(b.st==='審議中')L.push('<li class="edge cont"><time></time><div><b>審議中</b></div></li>');
 else if(b.st==='廃案')li(S.end||'','','edge end','<b>成立せずに会期終了</b>');
 else L.push(`<li class="edge ${b.st==='否決'?'bad':'end'}"><time></time><div><b>${b.st}</b></div></li>`);
 return `<h3>${I('wait')}${b.st==='成立'?'提出から公布まで':'提出からの経過'}${days}</h3><ol class="tl">${L.join('')}</ol>${pm.size?'<p class="no"><span class="pmk"></span> 橙の日は総理が答弁（重要広範と推定した根拠）</p>':''}`}
function facts(b){const f=(l,x,c)=>`<div class="${c||''}"><dt>${l}</dt><dd>${x}</dd></div>`;
 return `<dl class="fa">${f('種別',KF[b.kd],KN[b.kd])}${f('主管省庁',b.mi?E(b.mi)+(b.g?'<small>大臣の肩書きから推定</small>':''):NO)}${f('提出者',b.kd==='閣法'?'内閣':E(b.by)+(b.pt?`<small>${E(b.pt)}</small>`:''))}${f('重要広範議案',b.j?`${I('star')}該当<small>推定</small>`:NO,b.j?'jy':'')}${f('継続審議',b.ap.length>1?b.ap.map(x=>x===S.s?`<b>第${x}回</b>`:`<a href="#${x}/${b.k}">第${x}回</a>`).join(' ')+(b.en?`<small>第${b.en}回で成立</small>`:''):NO,b.ap.length>1?'lo1':'')}${f('法律番号',b.ln?`第${E(b.ln)}号`:NO)}</dl>`}
function votes(b){const v=b.v||{},R=[['衆・委員会',v.sc],['衆・本会議',v.sp],['参・本会議',v.up]].filter(r=>r[1]&&!/継続審査/.test(r[1].r)).map(([n,o])=>{const m=new Map,put=(a,k)=>{for(const x of a||[]){const z=x.replace(/（賛.*/,''),s=short(z);m.set(s,m.has(s)&&m.get(s)[0]!==k?['m',m.get(s)[1]+'、'+x]:[k,x])}};put(o.y,'y');put(o.n,'n');put(o.m,'m');return{n,o,m}});
 if(!R.length)return'<p class="none">採決の記録なし</p>';
 const PS=h=>byOrder(new Set(R.filter(r=>r.n[0]===h).flatMap(r=>[...r.m.keys()]))),W={y:['○','賛成'],n:['×','反対'],m:['△','割れた']};let h='';
 for(const r of R){const[a,z]=r.o.c||[];h+=`<div class="vr"><p><b>${r.n}</b> <span class="s ${/否決/.test(r.o.r)?'bad':'ok'}">${E(r.o.r)}</span> ${sd(r.o.d)}${a+z?` <b class="ok">賛成${a}</b> <b class="ng1">反対${z}</b>`:r.o.w?' '+E(r.o.w):''}${r.o.u?` <a href="${E(r.o.u)}">議員別の投票</a>`:''}</p>${a+z?`<div class="bar" aria-hidden="true"><span style="flex:${a}"></span>${z?`<span class="n" style="flex:${z}"></span>`:''}</div>`:''}
<div class="pt">${r.m.size?PS(r.n[0]).map(p=>{const x=r.m.get(p);return x?`<span class="${x[0]}" title="${E(x[1])} ${W[x[0]][1]}">${E(p)}<b>${W[x[0]][0]}</b></span>`:`<span class="z" title="${E(p)} 記録なし">${E(p)}<b>－</b></span>`}).join(''):`<span class="none w">${r.o.w==='全会一致'?'全会一致（会派別の記録なし）':'会派別の記録なし'}</span>`}</div></div>`}
 return h+(b.am?`<p class="no">衆院委の修正案：${E(b.am)}</p>`:'')}
function body(b){const u=b.u||[],H=(i,l)=>`<h3>${I(i)}${l}</h3>`;
 return `<p class="full">正式名称：${E(b.t)}</p>${facts(b)}${timeline(b)}${H('vote','政党別の賛否')}${votes(b)}${H('news','成立時の報道')}${b.st==='成立'?(b.n?.length?`<ul class="nw">${b.n.map(a=>`<li><small>${E(a[1])}<br>${sd(a[3])}</small><a href="${E(a[2])}">${E(a[0])}</a></li>`).join('')}</ul>`:`<p class="none">${b.ns?'自動検索は最新の国会だけ':'自動検索では見つからず'}</p>`)+(b.q?`<div class="off"><a href="https://news.google.com/search?hl=ja&gl=JP&ceid=JP:ja&q=${encodeURIComponent(b.q)}">Googleニュースで探す</a></div>`:''):`<p>${NO}</p>`}${H('doc','要旨と公式ページ')}${b.gi?`<details><summary>要旨を読む</summary>${E(b.gi)}${b.gi.length>=260?'…（続きは参議院のページ）':''}</details>`:''}<div class="off">${u[0]?`<a href="${u[0]}">衆議院の審査経過</a>`:''}${u[1]?`<a href="${u[1]}">参議院（条文・要旨）</a>`:''}${u[2]?`<a href="${u[2]}">内閣法制局</a>`:''}</div>`}
function draw(){const st=$('st').value,mi=$('mi').value,pa=$('pa').value,pv=$('pv').value,so=$('so').value;
 cur=L.filter(b=>(!kind||(kind==='閣法')===(b.kd==='閣法'))&&(!juyo||b.j)&&(!kei||b.ap.some(x=>x<S.s))&&(!st||(st==='他'?b.st!=='成立':b.st===st))&&(!mi||(b.mi||'').split('・').includes(mi))
  &&(!pa||[b.v?.sp,b.v?.up,b.v?.sc].some(o=>parties(o,pv).map(short).includes(pa))));
 if(so==='c')cur.sort((a,b)=>total(b)-total(a));
 if(so==='d'){const f=b=>b.v?.up?.d>(b.v?.sp?.d||'')?b.v.up.d:b.v?.sp?.d||'';cur.sort((a,b)=>f(b).localeCompare(f(a)))}
 $('sum').textContent=`${S.start?ymd(S.start)+'〜'+(S.end?ymd(S.end):''):''}　${cur.length===L.length?`${L.length}法案、うち成立${S.e}`:`${cur.length}法案（全${L.length}法案中）`}`;
 const G=[['重要広範議案（推定）','star',b=>b.j,'key'],['閣法（内閣提出）','gov',b=>b.kd==='閣法'],['議員立法：成立','mem',b=>b.st==='成立'],['議員立法：不成立・継続','mem',()=>1,'',1]];
 const used=new Set,narrow=cur.length<L.length;let h='';
 for(const[n,ic,f,cl,shut]of G){const a=cur.filter(b=>!used.has(b.k)&&f(b));if(!a.length)continue;a.forEach(b=>used.add(b.k));const e=a.filter(b=>b.st==='成立').length;
  h+=`<details class="g ${cl||''}" ${shut&&!narrow?'':'open'}><summary>${I(ic)}${n}<small>${a.length}法案${e&&e<a.length?`、成立${e}`:''}</small></summary>${a.map(row).join('')}</details>`}
 $('head').hidden=!cur.length;$('list').innerHTML=h||'<p>条件に合う法案はありません。</p>'}
const opt=(a,t)=>`<option value="">${t}</option>`+a.map(x=>`<option>${E(x)}</option>`).join('');
const rank=(f)=>{const m=new Map;for(const b of L)for(const x of f(b))x&&m.set(x,(m.get(x)||0)+1);return[...m].sort((a,b)=>b[1]-a[1]).map(x=>x[0])};
async function open(s,k){S=X.sessions.find(x=>x.s===+s)||X.sessions[0];$('ses').value=S.s;L=await load(S.s);
 $('st').innerHTML='<option value="">すべて</option><option>成立</option><option value="他">成立していない</option>'+['継続','否決','撤回','審議中'].filter(x=>L.some(b=>b.st===x)).map(x=>`<option>${x}</option>`).join('');
 $('mi').innerHTML=opt(rank(b=>(b.mi||'').split('・')),'すべて');
 $('pa').innerHTML=opt(rank(b=>new Set([b.v?.sp,b.v?.up,b.v?.sc].flatMap(o=>[...parties(o,'y'),...parties(o,'n')]).map(short))),'指定なし');
 if(k){kind='';juyo=kei=false;btns()}
 draw();if(k){const e=document.querySelector(`[data-k="${k}"]`);if(e){e.closest('.g').open=true;e.open=true;e.scrollIntoView()}}}
function btns(){$('kinds').innerHTML=[['','すべて','',!kind],['閣法','閣法','gov',kind==='閣法'],['議','議員立法','mem',kind==='議']].map(a=>`<button type="button" data-a="k" data-x="${a[0]}" aria-pressed="${a[3]}">${a[2]?I(a[2]):''}${a[1]}</button>`).join('')+`<button type="button" data-a="j" aria-pressed="${juyo}">${I('star')}重要広範</button><button type="button" data-a="c" aria-pressed="${kei}">${I('loop')}継続</button>`}
$('kinds').onclick=e=>{const b=e.target.closest('button');if(!b)return;const a=b.dataset.a;a==='k'?kind=b.dataset.x:a==='j'?juyo=!juyo:kei=!kei;btns();draw()};
$('list').addEventListener('toggle',e=>{const d=e.target;if(!d.matches?.('.b')||!d.open)return;const c=d.querySelector('.d');if(!c.innerHTML)c.innerHTML=body(L.find(b=>b.k===d.dataset.k))},true);
for(const i of['st','mi','pa','pv','so'])$(i).onchange=draw;
$('ses').onchange=()=>{location.hash=$('ses').value};
let tm;$('q').oninput=()=>{clearTimeout(tm);tm=setTimeout(find,180)};
async function find(){const q=$('q').value.normalize('NFKC').trim();if(!q)return draw();ALL||=await load('all');const w=q.split(/\s+/),r=ALL.filter(a=>w.every(x=>(a[1]+' '+a[6]+' '+a[7]).normalize('NFKC').includes(x)));
 $('sum').textContent=`「${q}」 全国会で${r.length}法案${r.length>200?'（新しい順に200件を表示）':''}`;$('head').hidden=true;
 $('list').innerHTML=r.slice(0,200).map(a=>`<div class="hit"><a href="#${a[2]}/${a[0]}"><div class="t">${E(a[7])}</div><div class="x">${res({st:a[3]})}${knd({kd:a[4]})}<span>第${a[2]}回国会</span>${a[5]?`<span class="key">${I('star')}重要広範（推定）</span>`:''}</div></a></div>`).join('')}
$('help').onclick=()=>{const h=$('about').hidden;$('about').hidden=!h;$('help').setAttribute('aria-expanded',h)};
const go=()=>{const[s,k]=decodeURIComponent(location.hash.slice(1)).split('/');$('q').value='';open(s,k).catch(()=>{$('sum').textContent='データを読み込めませんでした。時間をおいて開き直してください。'})};
$('about').innerHTML=`<ul><li><span class="s ok lg">成立</span> <span class="s lo lg">継続</span> <span class="s ng lg">不成立</span> 結果</li><li><span class="k gov">閣</span> 内閣提出（閣法）</li><li><span class="k mem">衆</span> <span class="k mem">参</span> 議員立法（衆法・参法）</li><li><span class="st">${I('star')}</span>重要広範議案（推定）</li><li>${I('loop')} 前の国会からの継続審議</li><li><span class="c c1 lg">2</span> <span class="c c2 lg">5</span> <span class="c c3 lg">9</span> <span class="c c4 lg">10</span> 委員会の審議回数（濃いほど多い）</li><li><span class="v u">全会一致</span></li><li><span class="v n"><b>共</b><b>れ</b></span> 可決した法案に反対した政党</li><li><span class="v m"><b>い</b></span> 反対した議員がいる政党（党内で票が割れた）</li><li><span class="v y"><b>立</b><b>共</b></span> 否決された法案に賛成した政党</li></ul>
<p><b>省庁</b>と<b>衆院委</b>は2文字に略しています（官房＝内閣官房、内府＝内閣府、こ家＝こども家庭庁、財金＝財務金融委員会、倫選＝政治倫理・公選法特別委員会、地こ＝地域・こども・デジタル特別委員会、有事＝武力攻撃事態特別委員会など）。衆院委は主に審議した委員会と衆院の審議回数、<b>参</b>は参院の委員会の審議回数です。<b>賛否</b>は衆参の本会議を合わせたもので、どちらかで反対した政党を略字（自＝自民、公＝公明、維＝維新、立＝立憲、国＝国民、共＝共産、れ＝れいわ、参＝参政、社＝社民、民＝民主など）で出します。政党別の全体は、行を開くと見られます。</p>
<p><b>重要広範議案</b>は、委員会に付託する前に本会議で趣旨説明と質疑を行う重要な議案のうち、各会派の合意で総理が本会議や委員会の質疑に出席するものです。公式の一覧が見つからないため、衆議院本会議の質疑で総理が答弁し、委員会の質疑にも総理が出席した内閣提出法案に印を付けています（推定）。</p>
<p><b>委員会の回数</b>は、継続審議になった分も含めた合計です。衆議院は公式の審査経過、参議院は会議録の議題から数え、参考人を呼ぶ手続きや閉会中審査の手続きだけの日は除いています。</p>
<p><b>会派の賛否</b>は公式記録の会派名のままです。参議院は、押しボタン投票のときだけ会派別に出ます。</p>
<p><b>会議録</b>は公開まで数週間かかるため、最近の法案は回数やリンクが後から増えます。</p>`;
load('index').then(d=>{X=d;$('ses').innerHTML=d.sessions.map(s=>`<option value="${s.s}">第${s.s}回${s.type?' '+s.type:''}${s.start?' '+s.start.slice(0,4)+'年':''}</option>`).join('');
 $('foot').innerHTML=`<p>${ymd(d.updated)}更新。出典：衆議院「法律案等審査経過概要」「議案情報」、参議院「議案情報」「本会議投票結果」、国立国会図書館「国会会議録検索システム」、内閣法制局。記事の検索はGoogleニュース。各ページの情報を加工して作成。</p>`;btns();go()}).catch(()=>{$('sum').textContent='データを読み込めませんでした。'});
addEventListener('hashchange',go);
