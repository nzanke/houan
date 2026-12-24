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
const SH=[[/^自由民主党.*/,'自民'],[/^立憲民主.*/,'立憲'],[/^日本維新.*/,'維新'],[/^国民民主.*/,'国民'],[/^公明党/,'公明'],[/^日本共産党/,'共産'],[/^参政党/,'参政'],[/^れいわ.*/,'れ新'],[/^中道.*/,'中道'],[/^日本保守党/,'保守'],[/^チームみらい/,'みらい'],[/^社会民主.*/,'社民']];
const short=n=>{for(const[r,s]of SH)if(r.test(n))return s;return n};
const total=b=>(b.c?.[0]||0)+(b.c?.[1]||0);
const ORDER=['自民','公明','維新','立憲','民主','中道','国民','共産','れ新','参政','みらい','保守','社民'];
let cols=[];
// 一覧の賛否は衆議院本会議、なければ参議院本会議、委員会の順で使う
const vt=b=>[b.v?.sp,b.v?.up,b.v?.sc].find(o=>o&&((o.y||[]).length||(o.n||[]).length));
function setCols(){const m=new Map;for(const b of L){const o=vt(b);if(o)for(const x of new Set([...(o.y||[]),...(o.n||[])].map(short)))m.set(x,(m.get(x)||0)+1)}
 const top=[...m].sort((a,b)=>b[1]-a[1]).slice(0,9).map(x=>x[0]),k=x=>{const i=ORDER.indexOf(x);return i<0?99:i};
 cols=top.sort((a,b)=>k(a)-k(b));document.documentElement.style.setProperty('--n',cols.length||1);
 $('head').innerHTML=`<span></span><span class="nm">法案</span><span>省庁</span><span>衆</span><span>参</span>${cols.map(c=>`<span${c.length>2?' class="l3"':''}>${E(c.slice(0,3))}</span>`).join('')+'<span></span>'}`}
const MS={内閣官房:'内閣官房',内閣府:'内閣府',文部科学省:'文科省',厚生労働省:'厚労省',農林水産省:'農水省',経済産業省:'経産省',国土交通省:'国交省',こども家庭庁:'こども庁',デジタル庁:'デジ庁'};
const ms=b=>{const a=(b.mi||'').split('・')[0];return b.kd==='閣法'?(MS[a]||a):b.kd};
const sname=(t,al)=>{let k='';const g=t.match(/^(.*)の施行に伴う関係法律の整備/);if(g)return[al?'の施行に伴う整備法':'整備法：'+g[1],''];t=t.replace(/^[^、]{4,20}を踏まえた/,'').replace(/(等)?の一部を改正する(等の)?(法律の一部を改正する)?法律案$/,(m,a)=>{k='改正';return a||''}).replace(/に関する法律案$/,'法案').replace(/を廃止する(等の)?法律案$/,()=>{k='廃止';return''}).replace(/法律案$/,'法案');return[t,k]};
function row(b){const[n,k]=sname(b.t,b.al),c=b.c||[0,0],o=vt(b),y=new Set((o?.y||[]).map(short)),x=new Set((o?.n||[]).map(short)),past=b.ap.some(z=>z<S.s);
 const w=b.st==='成立'?'ok':b.st==='継続'||b.st==='審議中'?'lo':'ng',sl=b.st==='廃案'?'成立せず':b.st;
 const wait=b.st==='成立'&&!total(b),cc=(v,h)=>`<span class="c${v?'':' z'}" title="${h}の委員会 ${v}回">${wait?'–':v}</span>`;
 return `<details class="b" data-k="${b.k}"><summary class="r"><span class="s ${w}" title="${sl}" role="img" aria-label="${sl}">${I(SI[b.st])}</span><span class="t${b.al?' one':''}" title="${E(b.t)}">${b.al?`<b>${E(b.al)}</b>`:''}${E(n)}${k?`<i>${k}</i>`:''}${past?`<span title="前の国会からの継続審議" role="img" aria-label="前の国会からの継続審議">${I('loop')}</span>`:''}</span><span class="mi">${E(ms(b))}</span>${cc(c[0],'衆議院')}${cc(c[1],'参議院')}${cols.map(p=>x.has(p)?`<span class="p no" title="${E(p)} 反対">×</span>`:y.has(p)?`<span class="p" title="${E(p)} 賛成">○</span>`:'<span class="p e"></span>').join('')}<span class="o" aria-hidden="true"></span></summary><div class="d"></div></details>`}
function voteBox(n,o){if(!o)return'';let h='';
 if(o.y?.length)h+=`<div class="yy"><b>賛成</b><span>${o.y.map(E).join('、')}</span></div>`;
 if(o.n?.length)h+=`<div class="nn"><b>反対</b><span>${o.n.map(E).join('、')}</span></div>`;
 if(o.m?.length)h+=`<div class="yy"><b>票割れ</b><span>${o.m.map(E).join('、')}</span></div>`;
 if(!h&&n==='参・本会議')h='<div class="no">会派別の賛否は公式記録なし（押しボタン投票でない採決）</div>';
 return `<div><dt>${n}</dt><dd>${md(o.d)}　${E(o.r)}${o.w?'（'+E(o.w)+(o.c?.length?`、${o.c[0]}対${o.c[1]}`:'')+'）':''}${o.u?` <a href="${E(o.u)}">議員別の投票</a>`:''}${h}</dd></div>`}
function meetBox(b,h){const g=(b.m||[]).filter(m=>m[1]===h);if(!g.length)return'';const by=new Map;
 for(const m of g){const n=(m[0]!==S.s?`第${m[0]}回国会 `:'')+m[2];by.has(n)||by.set(n,[]);by.get(n).push(m)}
 let o=`<p><b>${h==='衆'?'衆議院':'参議院'}</b></p>`;
 for(const[n,a]of by)o+=`<div class="no">${E(n)}（${a.length}回）</div><div class="dates">${a.map(m=>m[5]?`<a href="${m[5]}">${md(m[3])}</a>`:`<i>${md(m[3])}</i>`).join('')}</div>`;
 return o}
function body(b){const past=b.ap.filter(x=>x<S.s),later=b.ap.filter(x=>x>S.s),v=b.v||{};let h='';
 h+=`<p class="full"><b>${E(b.t)}</b></p><h3>${I('doc')}基本情報</h3><p>${b.st==='廃案'?'成立せず':b.st}${b.st==='継続'?'審議（次の国会へ）':''}</p><p>${b.kd==='閣法'?'内閣提出':'提出者：'+E(b.by)}（第${b.sb}回国会 ${b.kd}第${b.no}号）${b.sd?'、'+ymd(b.sd)+'提出':''}</p>`;
 if(b.pt)h+=`<p>提出会派：${E(b.pt)}</p>`;
 if(b.mi)h+=`<p>主管省庁：${E(b.mi)}${b.g?'<span class="no">（趣旨説明をした大臣の肩書きから推定）</span>':''}</p>`;
 const cm=(b.cm||[]).filter(Boolean);if(cm.length)h+=`<p>付託委員会：${[b.cm[0]&&'衆 '+E(b.cm[0]),b.cm[1]&&'参 '+E(b.cm[1])].filter(Boolean).join('、')}</p>`;
 if(b.pr||b.ln)h+=`<p>公布：${ymd(b.pr)}${b.ln?` 法律第${E(b.ln)}号`:''}</p>`;
 if(b.gi)h+=`<details><summary>法案の要旨</summary><p>${E(b.gi)}${b.gi.length>=260?'…（続きは参議院のページ）':''}</p></details>`;
 if(b.j)h+=`<h3>${I('star')}重要広範議案と推定した根拠</h3><p>${b.j.p?`<a href="${b.j.p}">衆議院本会議</a>の趣旨説明に対する質疑で総理が答弁し、次の委員会の質疑にも出席しました。</p>${[...b.j.c.reduce((m,c)=>{const n=(c[0]==='衆'?'衆議院 ':'参議院 ')+c[1];m.has(n)||m.set(n,new Map);m.get(n).set(c[2],c[3]);return m},new Map)].map(([n,a])=>`<div class="no">${E(n)}</div><div class="dates">${[...a].map(x=>`<a href="${x[0]}">${md(x[1])}</a>`).join('')}</div>`).join('')}<p>`:E(b.j.note||'手動で指定')}</p>`;
 if(past.length||later.length||b.en)h+=`<h3>${I('loop')}継続審議の経過</h3><p>${b.ap.map(x=>`<a href="#${x}/${b.k}">第${x}回</a>`).join('、')}${b.en?`（第${b.en}回で成立）`:''}</p>`;
 const vb=voteBox('衆・委員会',v.sc)+voteBox('衆・本会議',v.sp)+voteBox('参・委員会',v.uc)+voteBox('参・本会議',v.up);
 if(vb)h+=`<h3>${I('vote')}採決と会派の賛否</h3><dl class="v">${vb}</dl>`;
 if(b.am)h+=`<p class="no">衆議院委員会の修正案：${E(b.am)}</p>`;
 const mb=meetBox(b,'衆')+meetBox(b,'参');
 h+=`<h3>${I('talk')}審議した会議と会議録</h3>${mb||'<p class="no">この法案を審議した会議は見つかりません</p>'}`;
 if(b.st==='成立'){h+=`<h3>${I('news')}成立当時の報道</h3>`;
  if(b.n?.length)h+=`<ul>${b.n.map(a=>`<li><a href="${E(a[2])}">${E(a[0])}</a> <small>${E(a[1])} ${md(a[3])}</small></li>`).join('')}</ul>`;
  else h+=`<p class="no">${b.ns?'記事の自動検索は最新の国会だけで行っています':'自動検索では見つかりませんでした'}</p>`;
  if(b.q)h+=`<p><a href="https://news.google.com/search?hl=ja&gl=JP&ceid=JP:ja&q=${encodeURIComponent(b.q)}">成立前後の記事をGoogleニュースで探す</a></p>`}
 const u=b.u||[];h+=`<h3>${I('doc')}公式ページ</h3><div class="off">${u[0]?`<a href="${u[0]}">衆議院の審査経過</a>`:''}${u[1]?`<a href="${u[1]}">参議院の議案情報（条文・要旨）</a>`:''}${u[2]?`<a href="${u[2]}">内閣法制局</a>`:''}</div>`;
 return h}
function draw(){const st=$('st').value,mi=$('mi').value,pa=$('pa').value,pv=$('pv').value,so=$('so').value;
 cur=L.filter(b=>(!kind||(kind==='閣法')===(b.kd==='閣法'))&&(!juyo||b.j)&&(!kei||b.ap.some(x=>x<S.s))&&(!st||(st==='他'?b.st!=='成立':b.st===st))&&(!mi||(b.mi||'').split('・').includes(mi))
  &&(!pa||[b.v?.sp,b.v?.up,b.v?.sc].some(o=>parties(o,pv).map(short).includes(pa))));
 if(so==='c')cur.sort((a,b)=>total(b)-total(a));
 if(so==='d'){const f=b=>b.v?.up?.d>(b.v?.sp?.d||'')?b.v.up.d:b.v?.sp?.d||'';cur.sort((a,b)=>f(b).localeCompare(f(a)))}
 $('sum').textContent=`${S.start?ymd(S.start)+'〜'+(S.end?ymd(S.end):''):''}　${cur.length===L.length?`${L.length}法案、うち成立${S.e}`:`${cur.length}法案（全${L.length}法案中）`}`;
 const G=[['重要広範議案（推定）','star',b=>b.j,'key'],['閣法（内閣提出）','gov',b=>b.kd==='閣法'],['議員立法：成立','mem',b=>b.st==='成立'],['議員立法：成立せず・継続','mem',()=>1,'',1]];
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
 setCols();draw();if(k){const e=document.querySelector(`[data-k="${k}"]`);if(e){e.closest('.g').open=true;e.open=true;e.scrollIntoView()}}}
function btns(){$('kinds').innerHTML=[['','すべて','',!kind],['閣法','閣法','gov',kind==='閣法'],['議','議員立法','mem',kind==='議']].map(a=>`<button type="button" data-a="k" data-x="${a[0]}" aria-pressed="${a[3]}">${a[2]?I(a[2]):''}${a[1]}</button>`).join('')+`<button type="button" data-a="j" aria-pressed="${juyo}">${I('star')}重要広範</button><button type="button" data-a="c" aria-pressed="${kei}">${I('loop')}継続</button>`}
$('kinds').onclick=e=>{const b=e.target.closest('button');if(!b)return;const a=b.dataset.a;a==='k'?kind=b.dataset.x:a==='j'?juyo=!juyo:kei=!kei;btns();draw()};
$('list').addEventListener('toggle',e=>{const d=e.target;if(!d.matches?.('.b')||!d.open)return;const c=d.querySelector('.d');if(!c.innerHTML)c.innerHTML=body(L.find(b=>b.k===d.dataset.k))},true);
for(const i of['st','mi','pa','pv','so'])$(i).onchange=draw;
$('ses').onchange=()=>{location.hash=$('ses').value};
let tm;$('q').oninput=()=>{clearTimeout(tm);tm=setTimeout(find,180)};
async function find(){const q=$('q').value.normalize('NFKC').trim();if(!q)return draw();ALL||=await load('all');const w=q.split(/\s+/),r=ALL.filter(a=>w.every(x=>(a[1]+' '+a[6]).normalize('NFKC').includes(x)));
 $('sum').textContent=`「${q}」 全国会で${r.length}法案${r.length>200?'（新しい順に200件を表示）':''}`;$('head').hidden=true;
 $('list').innerHTML=r.slice(0,200).map(a=>`<div class="hit"><a href="#${a[2]}/${a[0]}"><div class="t">${E(a[1])}</div><div class="x"><span class="${a[3]==='成立'?'ok':''}">${I(SI[a[3]])}${a[3]==='廃案'?'成立せず':a[3]}</span><span>${I(KN[a[4]])}${KL[a[4]]}</span><span>第${a[2]}回国会</span>${a[5]?`<span class="key">${I('star')}重要広範（推定）</span>`:''}</div></a></div>`).join('')}
$('help').onclick=()=>{const h=$('about').hidden;$('about').hidden=!h;$('help').setAttribute('aria-expanded',h)};
const go=()=>{const[s,k]=decodeURIComponent(location.hash.slice(1)).split('/');$('q').value='';open(s,k).catch(()=>{$('sum').textContent='データを読み込めませんでした。時間をおいて開き直してください。'})};
$('about').innerHTML=`<ul>${[['gov','閣法（内閣提出）'],['mem','議員立法（衆法・参法）'],['star','重要広範議案（推定）'],['loop','前の国会から継続して審議'],['ok','成立'],['ng','成立せず・否決・撤回'],['loop','次の国会へ継続（結果の欄）']].map(a=>`<li>${I(a[0])} ${a[1]}</li>`).join('')}</ul>
<p><b>「衆」「参」の数字</b>は、それぞれの委員会で審議した回数です。<b>○×</b>は会派の賛否で、衆議院本会議の採決を使い、それがないときは参議院本会議、委員会の順で補っています。空欄は記録がないものです。</p>
<p><b>重要広範議案</b>は、委員会に付託する前に本会議で趣旨説明と質疑を行う重要な議案のうち、各会派の合意で総理が本会議や委員会の質疑に出席するものです。公式の一覧が見つからないため、衆議院本会議の質疑で総理が答弁し、委員会の質疑にも総理が出席した内閣提出法案に印を付けています（推定）。</p>
<p><b>委員会の回数</b>は、継続審議になった分も含めた合計です。衆議院は公式の審査経過、参議院は会議録の議題から数え、参考人を呼ぶ手続きや閉会中審査の手続きだけの日は除いています。</p>
<p><b>会派の賛否</b>は公式記録の会派名のままです。参議院は、押しボタン投票のときだけ会派別に出ます。</p>
<p><b>会議録</b>は公開まで数週間かかるため、最近の法案は回数やリンクが後から増えます。</p>`;
load('index').then(d=>{X=d;$('ses').innerHTML=d.sessions.map(s=>`<option value="${s.s}">第${s.s}回${s.type?' '+s.type:''}${s.start?' '+s.start.slice(0,4)+'年':''}</option>`).join('');
 $('foot').innerHTML=`<p>${ymd(d.updated)}更新。出典：衆議院「法律案等審査経過概要」「議案情報」、参議院「議案情報」「本会議投票結果」、国立国会図書館「国会会議録検索システム」、内閣法制局。記事の検索はGoogleニュース。各ページの情報を加工して作成。</p>`;btns();go()}).catch(()=>{$('sum').textContent='データを読み込めませんでした。'});
addEventListener('hashchange',go);
