// 題組：在錄音室裡一題一題測，像考題一樣。四份卷：🎯 音準／📝 歌詞／🥁 進拍／🗺 架構
// 音準：每次抽 10 題（整句、句首音、句尾長音、高音句、大跳音），錄完「輪流比」＝原唱一句、我一句，聽到不對的字點起來
// 以前錯過的題目優先再考；成績單列出要練的字
const QZK='scene-pquiz-v1';
let Q=null;
const QMODE={
  sing:{n:'🎤 唱',v:'唱',t:'照平常唱：歌詞加旋律一起測，看咬字時音會不會跑。'},
  hum:{n:'🎵 哼',v:'哼',t:'用哼的（嗯～），不唱詞：只剩旋律，最容易聽出音高準不準。'},
  solo:{n:'🤫 清唱',v:'清唱',t:'前一句放原唱帶妳進來，輪到這句全部安靜（伴奏也沒有），妳自己清唱；錄完比一比，看音有沒有跑掉。'},
  mind:{n:'🧠 腦內',v:'腦內唱',t:'原曲會在這裡消音，妳在心裡繼續唱；聲音回來那一刻，聽自己還在不在音上。'}};
const QCAT={
  pitch:{n:'🎯 音準',res:{ok:'✓ 準',some:'△ 低空飛過',bad:'✗ 不及格'},sc:['準','低空飛過','不及格'],pass:'不準的字不超過 2 個'},
  lyr:{n:'📝 歌詞',res:{ok:'✓ 全對',some:'△ 卡 1～2 個字',bad:'✗ 想不起來'},sc:['全對','卡幾個字','想不起來'],pass:'整句唱得出來，卡不超過 2 個字'},
  beat:{n:'🥁 進拍',res:{ok:'✓ 準時',some:'⏩ 搶太早',bad:'⏪ 慢半拍'},sc:['準時','搶太早','慢半拍'],pass:'跟原唱同一刻開口'},
  exam:{n:'✍️ 筆試',res:{ok:'✓ 全對',some:'△ 錯 1～2 個',bad:'✗ 錯更多'},sc:['全對','錯 1～2 個','錯更多'],pass:'記號和音高錯不超過 2 個'},
  map:{n:'🗺 架構',res:{ok:'✓ 全對',some:'△ 錯 1 個',bad:'✗ 錯 2 個以上'},sc:['全對','錯 1 個','錯 2 個以上'],pass:'每一排都選對'}};
const QTYPE={
  '':{n:'整句',t:''},
  f:{n:'句首音',t:'不先聽原唱：伴奏放到這句前，直接唱出第一個字（歌詞下有金色底線的字）。考的是「起音」記不記得。比的時候只比開頭。'},
  t:{n:'句尾長音',t:'這句最後的長音（歌詞下有金色底線的字）：撐住、不往下掉、不抖。想只聽句尾，用右邊「✂️ 框選幾個字」。'},
  h:{n:'高音句',t:'這句是整首最高的幾句之一（從原唱人聲聽出來的）：注意有沒有真的唱上去。'},
  j:{n:'大跳音',t:''},
  s:{n:'整段連唱',t:'這個 Part 一句一句考完了，最後整段連起來唱一次：換句、換氣的地方音有沒有跑掉。'}};
const qzBrush=()=>qzLS('scene-qbrush')||'d';
const QMARKS={pitch:[['d','↑','再高'],['u','↓','再低'],['w','〰','穩定'],['r','♫','轉音'],['k','😬','咬字'],['a','⚠','注意']],lyr:[['x','✗','卡住／唱錯'],['k','😬','咬字'],['a','⚠','注意']]};
const qzDay=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
function qzAll(){try{return JSON.parse(localStorage.getItem(QZK)||'{}')||{}}catch(e){return {}}}
function qzDayRec(){return (qzAll()[key]||{})[qzDay()]||{}}
function qzGet(id){const T=qzAll()[key]||{},D=T[qzDay()]||{};if(D[id])return D[id];const ds=Object.keys(T).filter(d=>d<qzDay()).sort().reverse();for(const d of ds)if(T[d][id]&&T[d][id].res)return T[d][id];return {}}
function qzSet(id,o,raw){const A=qzAll(),T=A[key]=A[key]||{},D=T[qzDay()]=T[qzDay()]||{};D[id]=raw?o:Object.assign(D[id]||{},o);try{localStorage.setItem(QZK,JSON.stringify(A))}catch(e){}}
const qzLS=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k)||'';localStorage.setItem(k,v)}catch(e){return ''}};
// ---------- 歌詞、時間 ----------
const qzAllLines=()=>blocks?blocks.flat():[];
function qzLines(s){return blocks&&blocks[s]?blocks[s]:[]}
function qzPool(){const L=getLines(),A=qzAllLines();return A.map((t,i)=>i).filter(i=>L[i]!=null&&A[i].replace(/\s/g,'').length>1)}
function qzLineRange0(g){const L=getLines(),s=secOfLine(g),[,e]=secRange(s),a=L[g];let b=L[g+1];if(b==null||b<=a||secOfLine(g+1)!==s)b=e;return [a,Math.min(b,a+12)]}
// 每句的範圍：先用原唱人聲檔把句尾沒在唱的部分剪掉（間奏、換氣很長的地方），再套她自己調過的
const qzRngAll=()=>{try{return JSON.parse(qzLS('scene-qrng')||'{}')||{}}catch(e){return {}}};
const qzTrimC=new Map();
function qzTrimEnd(a,b){const l=qLane('vocal');if(!l||b-a<1.5)return b;const k=key+'|'+a.toFixed(2)+'|'+b.toFixed(2);if(qzTrimC.has(k))return qzTrimC.get(k);
  const bf=l.buf,sr=bf.sampleRate,d=bf.getChannelData(0),d1=bf.numberOfChannels>1?bf.getChannelData(1):d,W=Math.round(sr*.02),th=laneLoud(bf)*.22;
  const en=i=>{let s2=0;for(let k2=i;k2<i+W&&k2<d.length;k2++){const x=(d[k2]+d1[k2])/2;s2+=x*x}return Math.sqrt(s2/W)};
  let last=null;for(let i=Math.min(d.length-W,Math.round(b*sr)-W);i>Math.round((a+.5)*sr);i-=W){if(en(i)>=th){last=(i+W)/sr;break}}
  const nb=last==null?b:Math.min(b,last+.6),r=b-nb>.8?nb:b;qzTrimC.set(k,r);return r}
function qzLineAuto(g){const [a,b]=qzLineRange0(g);return [a,qzTrimEnd(a,b)]}
function qzWholeAuto(sec){const L=getLines(),[sa,sb]=secRange(sec),f=L[lineOff(sec)],a=f!=null&&f>=sa&&f<sb?f:sa;return [a,qzTrimEnd(a,sb)]}
// 幾句一組連唱（她自己選的，例如第 1–3 句）：從第一句開頭到最後一句結束
function qzGrpAuto(q){const L=getLines(),[,sb]=secRange(q.s),o=lineOff(q.s),g0=o+q.a-1,g1=o+q.b-1,a=L[g0];if(a==null)return qzWholeAuto(q.s);
  let e=L[g1+1];if(e==null||e<=a||secOfLine(g1+1)!==q.s)e=sb;return [a,qzTrimEnd(a,e)]}
function qzMultiAuto(q){return [qzWholeAuto(q.s0)[0],qzWholeAuto(q.s)[1]]}
function qzWholeRange(sec,q){const o=(qzRngAll()[key]||{})[q&&(q.a||q.R)?qzRk(q):'S'+sec];if(o&&o.length===2&&o[1]>o[0])return o;return q&&q.R?qzMultiAuto(q):q&&q.a?qzGrpAuto(q):qzWholeAuto(sec)}
const qzRk=q=>q.l!=null?q.l:q.R?'R'+q.s0+'-'+q.s:q.a?'S'+q.s+'.'+q.a+'-'+q.b:'S'+q.s,qzRAuto=q=>q.l!=null?qzLineAuto(q.l):q.R?qzMultiAuto(q):q.a?qzGrpAuto(q):qzWholeAuto(q.s),qzRCur=q=>q.l!=null?(q.t==='f'?qzRecRange(q):qzLineRange(q.l)):qzWholeRange(q.s,q);
function qzLineRange(g){const o=(qzRngAll()[key]||{})[g];if(o&&o.length===2&&o[1]>o[0])return o;return qzLineAuto(g)}
// 每段開頭、或前面空很久的句子＝要自己進拍的地方
function qzEntries(){const L=getLines();return qzPool().filter(g=>g===0||L[g-1]==null||secOfLine(g)!==secOfLine(g-1)||L[g]-qzLineRange(g-1)[0]>6)}
// ---------- 原唱音高分析（有「原唱人聲」那軌才做）：找高音句、大跳音 ----------
// 人聲分析（哪幾句最高、哪裡有大跳）很花時間：算好存起來，句子時間沒改就直接用
const qzPASig=()=>qzPool().map(g=>qzLineRange0(g).map(x=>x.toFixed(1)).join('-')).join(',');
function qzAnalyze(){const c=window._qzPA||(window._qzPA={});if(c[key])return c[key];
  let sv;try{sv=(JSON.parse(localStorage.getItem('scene-qpa')||'{}')||{})[key]}catch(e){}const sig=qzPASig();if(sv&&sv.sig===sig)return c[key]={hi:sv.hi,jump:sv.jump};
  const r=qzAnalyze0();if(r){try{const A=JSON.parse(localStorage.getItem('scene-qpa')||'{}')||{};A[key]={sig,hi:r.hi,jump:r.jump};localStorage.setItem('scene-qpa',JSON.stringify(A))}catch(e){}}return r}
// 人聲軌晚一點才解好：題庫（高音句、大跳）重算一次
function qzLaneReady(id){if(id!=='vocal'||!Q)return;window._qzPA&&delete window._qzPA[key];qzTrimC.clear&&qzTrimC.clear();Q.bank=null;if(Q.home)qzRender()}
function qzAnalyze0(){const c=window._qzPA;const ln=qLane('vocal');if(!ln)return null;
  const b=ln.buf,sr0=b.sampleRate,ds=Math.max(1,Math.round(sr0/11025)),sr=sr0/ds,d0=b.getChannelData(0),hi={},jump={};
  const W=Math.round(sr*.04),hop=Math.round(sr*.03),minL=Math.floor(sr/900),maxL=Math.ceil(sr/80),K=Math.max(2,Math.round(.3/(hop/sr)));
  qzPool().forEach(g=>{const [a,e]=qzLineRange(g),n=Math.max(0,Math.floor((e-a)*sr)),o=Math.floor(a*sr0),x=new Float32Array(n);
    for(let i=0;i<n;i++){let s=0;const k=o+i*ds;for(let j=0;j<ds;j++)s+=d0[k+j]||0;x[i]=s/ds}
    const m=[];for(let s=0;s+W+maxL<x.length;s+=hop){let en=0;for(let i=0;i<W;i+=2)en+=x[s+i]*x[s+i];if(en/(W/2)<2e-5){m.push(null);continue}
      const r=new Float32Array(maxL+2);let best=0;for(let Lg=minL;Lg<=maxL;Lg++){let c2=0,e2=0;for(let i=0;i<W;i+=2){const y=x[s+i+Lg];c2+=x[s+i]*y;e2+=y*y}const v=c2/Math.sqrt(en*e2+1e-12);r[Lg]=v;if(v>best)best=v}
      if(best<.7){m.push(null);continue}let lag=maxL;for(let Lg=minL+1;Lg<maxL;Lg++)if(r[Lg]>=best*.92&&r[Lg]>=r[Lg-1]&&r[Lg]>=r[Lg+1]){lag=Lg;break}
      m.push(69+12*Math.log2(sr/lag/440))}
    const v=m.filter(z=>z!=null).sort((p,q)=>p-q);if(v.length<5)return;hi[g]=v[Math.floor(v.length*.85)];
    let bj=0,bt=0;for(let i=K+1;i<m.length;i++){const p=m[i],q=m[i-K];if(p==null||q==null||m[i-1]==null||m[i-K-1]==null)continue;
      if(Math.abs(p-m[i-1])>.8||Math.abs(q-m[i-K-1])>.8)continue;const dl=p-q;if(Math.abs(dl)>Math.abs(bj)&&Math.abs(dl)<14){bj=dl;bt=a+(i-K/2)*hop/sr}}
    if(Math.abs(bj)>=5)jump[g]={st:Math.round(bj),t:+bt.toFixed(2)}});
  return c[key]={hi,jump}}
// ---------- 題庫（像考照 App）：整首每一句都出題；每份卷可以照順序或隨機，Part 照段落分 ----------
const QRE={whole:/^P(\d+)(?:\.(\d+)-(\d+))?$/,multi:/^R(\d+)-(\d+)$/,pitch:/^L(\d+)([ftjh]?)$/,lyr:/^Y(\d+)$/,exam:/^X(\d+)$/,beat:/^B(\d+)$/};
const QCATS=['pitch','lyr','beat','map'];
const QPAPER={all:{n:'🔀 全部混合'},pitch:{n:'🎯 音準'},lyr:{n:'📝 歌詞'},beat:{n:'🥁 進拍'},map:{n:'🗺 架構'},wrong:{n:'❌ 錯題本'}}; // 「今天練什麼」健檢跟這個同順序
function qzQ(id,j){let m;
  if((m=id.match(QRE.pitch))){const l=+m[1],t=m[2]||'';return {id,cat:'pitch',l,s:secOfLine(l),t,m:'sing'}/* 每題都先唱 */}
  if((m=id.match(QRE.multi)))return {id,cat:'pitch',l:null,s:+m[2],s0:+m[1],R:1,t:'s',m:'sing'}; // 好幾個 Part 一起連唱
  if((m=id.match(QRE.whole)))return m[2]?{id,cat:'pitch',l:null,s:+m[1],t:'s',m:'sing',a:+m[2],b:+m[3]}:{id,cat:'pitch',l:null,s:+m[1],t:'s',m:'sing'}; // 整段連唱：這個 Part 每句考完，最後整段唱一次
  if((m=id.match(QRE.exam)))return {id,cat:'exam',l:+m[1],s:secOfLine(+m[1])}; // ✍️ 記號筆試：憑記憶標回記號和音高
  if((m=id.match(QRE.lyr)))return {id,cat:'lyr',l:+m[1],s:secOfLine(+m[1])};
  if((m=id.match(QRE.beat)))return {id,cat:'beat',l:+m[1],s:secOfLine(+m[1])};
  if((m=id.match(/^M(\d+)$/)))return {id,cat:'map',s:+m[1]};
  if((m=id.match(/^N(\d+)$/)))return {id,cat:'map',l:+m[1],s:secOfLine(+m[1]),w:1}; // 🔎 看一句歌詞，猜是哪一段
  return null}
// 音準題的題型：大跳音、高音句（有原唱人聲才分析得出來）＞每段第一句＝句首音＞每段最後一句＝句尾長音＞其他整句
const qzGrpAll=()=>{try{return JSON.parse(qzLS('scene-qgrp')||'{}')||{}}catch(e){return {}}};
function qzGrps(s){return ((qzGrpAll()[key]||{})[s]||[]).filter(g=>g[1]<=qzLines(s).length).sort((x,y)=>x[0]-y[0]||x[1]-y[1])}
function qzGrpSave(s,f){const A=qzGrpAll(),B=A[key]=A[key]||{};B[s]=f(B[s]||[]);qzLS('scene-qgrp',JSON.stringify(A))}
// 幾句一組：點第一句、再點最後一句，就多一題「第 a–b 句連唱」（放在這個 Part 的整段連唱前面）
function qzGrpRow(q){const n=qzLines(q.s).length,gs=qzGrps(q.s),sel=Q.gsel;
  return `<div class="qz-tr qz-grp"><span class="qz-tl">幾句一組</span>${Array.from({length:n},(_,i)=>i+1).map(k=>`<button data-q="grp" data-n="${k}" class="${sel===k?'on':q.a&&k>=q.a&&k<=q.b?'in':''}">${k}</button>`).join('')}<span class="qz-tg">${sel?`再點最後一句（從第 ${sel} 句）`:'點第一句、再點最後一句'}</span></div>
  ${gs.length||q.a?`<div class="qz-tr qz-grp"><span class="qz-tl">已經組好</span>${gs.map(([a,b])=>{const id=`P${q.s}.${a}-${b}`;return `<span class="qz-gc${q.id===id?' cur':''}"><button data-q="grpgo" data-id="${id}">${a}–${b}</button><button data-q="grpdel" data-id="${id}" aria-label="刪掉這組">✕</button></span>`}).join('')}<button data-q="grpgo" data-id="P${q.s}" class="${q.a?'':'cur'}">整段</button></div>`:''}`}
function qzGoId(id){let i=Q.list.findIndex(x=>x.id===id);if(i<0){const nq=qzQ(id);if(!nq)return;const w=Q.list.findIndex(x=>x.id==='P'+nq.s);i=w<0?Q.i+1:w;Q.list.splice(i,0,nq)}
  sStop();Q.seq=null;Q.act='';Q.i=i;qzSaveLast();qzFocus();qzRender()}
function qzBank(){const pool=qzPool(),pa=qzAnalyze(),out=[],L=getLines(),ent=new Set(qzEntries());
  const H=pa?Object.keys(pa.hi).map(Number).sort((x,y)=>pa.hi[y]-pa.hi[x]).slice(0,Math.max(4,Math.round(pool.length/6))):[];
  const lastOf=g=>secOfLine(g+1)!==secOfLine(g)||g===qzAllLines().length-1,firstOf=g=>g===0||secOfLine(g-1)!==secOfLine(g);
  let sec=-1;
  pool.forEach(g=>{const s=secOfLine(g);
    for(let k=sec+1;k<=s;k++)out.push(qzQ('M'+k));sec=Math.max(sec,s);
    if(ent.has(g))out.push(qzQ('B'+g));
    out.push(qzQ('Y'+g));
    if(qzNcOk(g))out.push(qzQ('N'+g));
    const t=pa&&pa.jump[g]?'j':H.includes(g)?'h':firstOf(g)?'f':lastOf(g)?'t':'';out.push(qzQ('L'+g+t));
    if(lastOf(g)&&qzLines(s).length>=2){qzGrps(s).forEach(([a,b])=>out.push(qzQ(`P${s}.${a}-${b}`)));out.push(qzQ('P'+s))}});
  for(let k=sec+1;k<SCENES[key].steps.length;k++)out.push(qzQ('M'+k));
  qzMultis().forEach(([a,b])=>{const q=qzQ(`R${a}-${b}`);let i=-1;out.forEach((x,j)=>{if(x.cat==='pitch'&&x.s<=b)i=j});out.splice(i+1,0,q)});
  return out}
const qzMultis=()=>((qzGrpAll()[key]||{}).R||[]).filter(g=>g[1]<SCENES[key].steps.length);
// 每一題最近一次的作答（今天的優先）
function qzLatest(){const T=qzAll()[key]||{},o={};Object.keys(T).sort().forEach(d=>Object.keys(T[d]).forEach(id=>{const r=T[d][id];if(r&&r.res)o[id.replace(/^(L\d+)[ftjh]$/,'$1')]=r.res}));return o}
const qzBase=id=>id.replace(/^(L\d+)[ftjh]$/,'$1');
// 錯題本分類：單句／幾句一組／整段／幾個 Part
const QKIND={line:'單句',grp:'幾句一組',whole:'整段',multi:'幾個 Part'};
const qzKind=q=>q.R?'multi':q.t==='s'&&q.a?'grp':q.t==='s'||q.l==null?'whole':'line';
// 每一卷都能切「只考錯題」（最近一次 △ 或 ✗）和題型（單句／幾句一組／整段／幾個 Part）；plain=1 不套這兩個
function qzPaperList(cat,part,plain){const bank=Q.bank||(Q.bank=qzBank()),lt=qzLatest(),wo=cat==='wrong'||(!plain&&Q.wo),wk=plain?'all':Q.wk||'all';
  return bank.filter(q=>(cat==='all'||cat==='wrong'||q.cat===cat)&&(!wo||lt[qzBase(q.id)]==='some'||lt[qzBase(q.id)]==='bad')&&(part==='all'||q.s===+part)&&(wk==='all'||qzKind(q)===wk))}
function qzDoneN(list){const lt=qzLatest();return list.filter(q=>lt[qzBase(q.id)]).length}
function qzPct(list){const lt=qzLatest();if(!list.length)return 0;return Math.round(list.filter(q=>lt[qzBase(q.id)]==='ok').length/list.length*100)}
function qzShuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const qzLastAll=()=>{try{return JSON.parse(qzLS('scene-pquiz-last')||'{}')||{}}catch(e){return {}}};
function qzSaveLast(){if(!Q||!Q.paper)return;const A=qzLastAll();A[key]=Object.assign({},Q.paper,{ids:Q.list.map(q=>q.id),i:Q.i,t:Date.now(),song:SCENES[key].title,name:qzPaperName(Q.paper)});qzLS('scene-pquiz-last',JSON.stringify(A))}
function qzPaperName(p){const sc=SCENES[key];return QPAPER[p.cat].n+(p.part==='all'?'':`・Part ${+p.part+1} ${sc.steps[+p.part].sec}`)+(p.wo?'・只考錯題':'')+(p.wk&&QKIND[p.wk]?'・'+QKIND[p.wk]:'')+(p.ord==='rand'?'・隨機':'・照順序')}
function qzBegin(cat,part,ord,ids,i){const list=ids?ids.map(id=>qzQ(id)).filter(Boolean):qzPaperList(cat,part);if(!list.length){qzHint('這份卷現在沒有題目');return}
  Q.paper={cat,part,ord,wk:!ids&&Q.wk&&Q.wk!=='all'?Q.wk:undefined,wo:!ids&&Q.wo?1:undefined};Q.list=ord==='rand'&&!ids?qzShuffle(list):list;Q.home=false;Q.sum=false;Q.i=Math.min(i||0,Q.list.length-1);Q.act='';Q.rev=false;Q.seq=null;Q.k=-2;qzSaveLast();qzFocus();qzRender();Q.planCat=null;qzPlanDraw()}
function qzText(q){if(q.R){let o=[];for(let k=q.s0;k<=q.s;k++)o=o.concat(qzLines(k));return o}return q.l!=null?[qzAllLines()[q.l]||'']:q.cat==='map'?[]:q.a?qzLines(q.s).slice(q.a-1,q.b):qzLines(q.s)}
function qzGl(q,li){if(q.R)return (blocks?lineOff(q.s0):0)+li;return q.l!=null?q.l:(blocks?lineOff(q.s):0)+(q.a?q.a-1:0)+li}
// 這題要比的範圍
function qzRange(q){if(q.t==='s')return qzWholeRange(q.s,q);if(q.cat==='map'||q.l==null)return secRange(q.s);const [a,b]=qzLineRange(q.l);
  if(q.cat==='beat')return [Math.max(0,a-1),a+2.5];
  if(q.cat!=='pitch')return [a,b];
  if(q.t==='f')return [a,Math.min(b,a+1.5)];
  return [a,b]}
// 這題要錄的範圍
function qzRecRange(q){if(q.t==='s')return qzWholeRange(q.s,q);if(q.l==null)return secRange(q.s);const [a,b]=qzLineRange(q.l);if(q.cat==='beat')return [Math.max(0,a-2),a+2.5];if(q.t==='f'&&!(qzRngAll()[key]||{})[q.l])return [a,Math.min(b,a+1.5)];return [a,b]} // 句首題：自動只比開頭 1.5 秒；她自己調過範圍就照她的
const qzCut=q=>Q&&Q.cut&&Q.cutQ===q.id?Q.cut:null;
function qzRanges(q){if(qzCut(q))return [qzCut(q)];if(q.l!=null||q.cat==='beat'||q.t==='s')return [q.cat==='pitch'?qzRecRange(q):qzRange(q)];const L=getLines(),n=qzText(q).length,out=[];for(let li=0;li<n;li++){const g=qzGl(q,li);if(L[g]!=null)out.push(qzLineRange(g))}return out.length?out:[qzRange(q)]}
const qLane=id=>S&&S.lanes.find(l=>l.id===id&&(id==='me'||l.buf));
const qzRef=()=>qLane('vocal')?'vocal':qLane('orig')?'orig':'inst';
const qzBack=()=>qLane('inst')?'inst':'orig';
const qzOrig=()=>qLane('orig')?(qLane('vocal')?['orig','vocal']:['orig']):[qzBack(),qzRef()];/* 原曲裡人聲常被伴奏蓋住：有人聲軌就疊上去 */
function qzHear(ids){S.lanes.forEach(l=>{l.solo=false;l.mute=!ids.includes(l.id)});sGains();sDraw()}
// 原唱→伴奏換軌時用淡入淡出（0.15 秒），不然會聽到一個斷點
function qzHearFade(ids,d=.15){const c=S.ctx,old={};S.lanes.forEach(l=>{const g=S.gains[l.id];if(g)old[l.id]=g.gain.value});qzHear(ids);if(!c)return;const t=c.currentTime;S.lanes.forEach(l=>{const g=S.gains[l.id];if(!g||!(l.id in old))return;const v=g.gain.value;g.gain.cancelScheduledValues(t);g.gain.setValueAtTime(old[l.id],t);g.gain.linearRampToValueAtTime(v,t+d)})}
function qzHas(a,b){return sCover().some(c=>c.a<b-.2&&c.b>a+.2)}
function qzHint(t){if(Q){Q.tip=t;const e=document.querySelector('#s-quiz .qz-tipbar');if(e){e.textContent=t;e.hidden=!t}clearTimeout(Q.tipT);Q.tipT=setTimeout(()=>{if(Q){Q.tip='';const e2=document.querySelector('#s-quiz .qz-tipbar');if(e2)e2.hidden=true}},6000)}else try{sHint(t)}catch(e){}}
// ---------- 開關、播放 ----------
function qzOpen(cat){
  if(!S)return;if(getTimes().length<2){qzHint('這首還沒對拍：先在歌詞表對拍，題組才知道每一段在哪裡');return}
  if(S.recd)return;sStop();
  Q={prev:S.lanes.map(l=>({id:l.id,mute:l.mute,solo:l.solo})),act:'',mute:null,k:-2,home:true,hc:QPAPER[cat]?cat:(QPAPER[qzLS('scene-pquiz-hc')]?qzLS('scene-pquiz-hc'):'pitch'),list:[],i:0};
  if(!QPAPER[Q.hc])Q.hc='pitch';Q.wo=qzLS('scene-pquiz-wo')==='1';if(Q.hc==='wrong'){Q.hc='all';Q.wo=true}
  S.big=false;S.noBig=1;sBig();qzRender();setTimeout(sLayout,50);
}
function qzClose(){document.getElementById('qz-plan')?.remove();
  if(!Q)return;qzSlowStop();if(S){if(S.recd)_qzRecStop(true);sStop();Q.prev.forEach(p=>{const l=S.lanes.find(x=>x.id===p.id);if(l){l.mute=p.mute;l.solo=p.solo}});sGains();S.stopAt=0}
  if(S)S.noBig=0;Q=null;const el=document.getElementById('s-quiz');if(el)el.remove();document.querySelector('#studio .qz-x')?.remove();const d=document.getElementById('studio');if(d)d.classList.remove('quiz');if(S)setTimeout(sLayout,50);qzTdel();
}
function qzFocus(){const q=Q.list[Q.i];if(!q)return;S.sel=qzRecRange(q);if(q.cat==='lyr'&&q.l!=null){const w=qzSwPt(q);if(w<S.sel[1]-.3)S.sel=[w,S.sel[1]]}{const [x,y]=S.sel,k=takes.slice().sort((u,v)=>v.at-u.at).find(k=>k.start<y&&k.end>x);S.selTake=k?k.id:null}S.loop=false;S.pos=S.sel[0];sView0();sDraw()}
function qzGo(j){if(S&&S.recd)return;Q.seq=null;Q.mc=null;sStop();Q.i=Math.max(0,Math.min(Q.list.length-1,j));Q.sum=false;Q.act='';Q.rev=false;Q.k=-2;qzSaveLast();qzFocus();qzRender()}

// ---------- 音高提示：照她給的簡譜，一個字一個音（原調 Eb，跟著升降 Key）。預設收起來，免得太依賴 ----------
// 每個字：字 音(用 - 連，.＝低八度，'＝高八度，b＝降) 拍數
const QNOTES={prank:{base:63,bpm:68,mod:{from:8,off:2},song:'我 5. .25|找 5. .25|不 5. .5|到 5. .25|很 7. .75|好 7. .25|的 7. .75|原 1 .25|因 1 .25|去 1 .5|阻 5. .5|擋 5. .5|這 5. .25|一 6. .75|切 1 .25|的 1 .75|情 3 .25|意 3 1|這 1 .25|感 1 .25|覺 1 .25|太 1 .25|奇 2 .75|異 5. .25|我 5. .25|抱 5. .25|歉 3. .25|不 5. .25|能 5. .75|說 6. .25|明 6.-5. 1.5|我 5. .25|相 5. .25|信 5. .5|這 5. .25|愛 7. .75|情 7. .25|的 7. .75|定 1 .25|義 1 .25|奇 1 .5|蹟 1 .5|會 1 .5|發 1 .25|生 2 .75|也 2 .25|不 5 .5|一 4 .25|定 3-4-3 1.25|風 1 .25|溫 1 .25|柔 1 .25|的 1 .25|清 2 .75|晰 2 .25|也 1 .25|許 1 .25|飄 1 .25|來 1 .25|好 3 1.25|消 5 .5|息 1-2-1 2|一 6. .25|切 7. .75|新 1 .25|鮮 1 .25|有 6. .25|點 7. .75|冒 1 .25|險 1 .25|請 6. .25|告 7. .5|訴 1 .25|我 1 .25|怎 2 .5|麼 5 .25|走 5 .5|到 3 .25|終 2 .25|點 1 .25|沒 6 .25|有 5 .25|人 5 .5|瞭 1 .25|解 1 .25|沒 6 .25|有 5 .25|人 5 .5|像 1 .25|我 1 .25|和 4 .5|陌 3 .25|生 2 .25|人 2 .25|的 1 .25|愛 2 .25|戀 2 2.25|我 5 .25|想 5 .25|我 5 .5|會 5 .25|開 5 .75|始 5 .25|想 5 .75|念 3 .25|你 3 .25|可 3 .5|是 5-5 .5|我 5 .25|剛 5 .25|剛 5 .25|才 6 .75|遇 5 .25|見 5 .75|了 3 .25|你 2-1 1.25|我 5. .25|懷 3 .25|疑 2 .5|這 5. .25|奇 3 .25|遇 2 .5|只 5. .25|是 1 .25|個 7. .25|惡 7. .5|作 6. .25|劇 1 .5|哦 2-2-1-1 2.75|我 5 .25|想 5 .25|我 5 .5|已 5 .25|慢 5 .75|慢 5 .25|喜 5 .75|歡 3 .25|你 3 .25|因 3 .5|為 5-5 .5|我 5 .25|擁 5 .25|有 5 .25|愛 6 .75|情 5 .25|的 5 .75|勇 3 .25|氣 2-1 1.5|我 5. .25|任 3 .25|性 2 .33|投 5 .33|入 5 .58|你 5 .25|給 5 .25|的 5 .25|惡 5 .25|作 3 .25|劇 3-3 2.5|你 5. .25|給 2 .25|的 2 .25|惡 2 .25|作 1 .25|劇 3-2-1 3.5|我 6. .25|才 7. .75|發 1 .25|現 1 .25|你 6. .25|很 7. .75|耀 1 .25|眼 1 .25|請 6. .25|讓 7. .5|我 1 .25|再 1 .25|瞧 2 .5|瞧 5 .25|你 5 .5|的 3 .25|雙 2 .25|眼 1 .25'},houlai:{base:63,bpm:75,song:'後 3-2 .5|來 1 1.5|我 1 .5|總 1 .5|算 2 .5|學 3 .5|會 4 .5|了 3 1.5|如 3-4 .5|何 2 .25|去 1 .25|愛 2 .75|可 7. .25|惜 7. .25|你 1 1.25|早 6. .25|已 6. .25|遠 7. .25|去 1 1|消 1 .5|失 2 .5|在 3 .25|人 7. .25|海 7. 3|後 1-7. .5|來 6. 1.5|終 6 .5|於 5 .5|在 4 .5|眼 3 .5|淚 4 .5|中 5 1.5|明 7. .5|白 1 1.5|有 4 .25|些 3 .25|人 4 1.5|一 4 .25|旦 4 .25|錯 3 .5|過 2 .5|就 1 .25|不 7. .25|再 2-1 3.5|梔 1 .25|子 7. .25|花 1 1.5|白 3. .25|花 4. .25|瓣 5. 2.5|落 6. .25|在 6. .25|我 6. 1|藍 5. .5|色 4. .5|百 6. .5|褶 5. .25|裙 2. .25|上 3. 3|愛 4.-5. 2|你 5. 1.5|你 3. .5|輕 5. 1.5|聲 6. .5|說 6. 2|我 4. .25|低 6. .25|下 6. .25|頭 1 .75|聞 1 .25|見 2 .25|一 7. .5|陣 6. .5|芬 6. .5|芳 5. 2.5|那 1 .25|個 7. .25|永 1 1|恆 1 .5|的 3. .5|夜 4. .5|晚 5. 2|十 6. .5|七 5. .5|歲 4. .5|仲 3. .5|夏 4. 1.5|你 4. .25|吻 4. .25|我 b6. .5|的 b6. 1|那 5. .25|個 4. .25|夜 b6. .5|晚 5. 3|讓 6. .5|我 7. .5|往 1 .5|後 1 .5|的 1 .5|時 2 .5|光 3 1.5|每 3 .5|當 4 .5|有 3 .5|感 2-1 .5|嘆 2 2|總 6. .25|想 6. .25|起 7. 1|當 7. .25|天 1 .25|的 2 .5|星 2-1 .5|光 1 3|那 1 .25|時 7. .25|候 1 1.5|的 3. .25|愛 4. .25|情 5. 4|為 6. .25|什 6. .25|麼 6. 1|就 5. .5|能 4. .5|那 6. .5|樣 5. .5|簡 2. .5|單 3. 2.5|而 3. .5|又 4. .5|是 4. .5|為 4. .5|什 5. .5|麼 5. 1.5|人 3. .5|年 5. 1.5|少 6. .5|時 6. 2|一 4. .5|定 6. .5|要 6. .5|讓 1 .5|深 1 .5|愛 2 .5|的 7. .5|人 6. .5|受 6. .5|傷 5. 2.5|在 1 .5|這 1 .5|相 7. .5|似 1 .5|的 1 .5|深 3. .5|夜 4. .5|裡 5. 2|你 6. .5|是 5. .5|否 4. .5|一 3. .5|樣 4. 1.5|也 4. .25|在 4. .25|靜 b6. .5|靜 b6. 1|追 5. .25|悔 4. .25|感 b6. .5|傷 5. 3|如 6. .5|果 7. .5|當 1 .5|時 1 .5|我 1 .5|們 2 .5|能 3 1.5|不 3 .5|那 4 .5|麼 3 .5|倔 2-1 1|強 2 1.5|現 6. .25|在 6. .25|也 7. 1|不 7. .25|那 1 .25|麼 2 .5|遺 2-1 .5|憾 1 2.5|你 6. .25|都 6. .25|如 4 .5|何 3 .5|回 4 .25|憶 1 .25|我 7. 1.5|帶 6. .25|著 6. .25|笑 6. .25|或 5 .5|是 4 .5|很 5 .25|沈 4 .25|默 3 1.5|這 3 .25|些 3 .25|年 2 .5|來 1 1.25|有 6. .25|沒 6. .25|有 7. .25|人 1 .5|能 6. .5|讓 1 .5|你 3 .5|不 3 .25|寂 2 .25|寞 2 2.5|後 3-2 .5|來 1 1.5|我 1 .5|總 1 .5|算 2 .5|學 3 .5|會 4 .5|了 3 1.5|如 3-4 .5|何 2 .25|去 1 .25|愛 2 .75|可 7. .25|惜 7. .25|你 1 1.25|早 6. .25|已 6. .25|遠 7. .25|去 1 1|消 1 .5|失 2 .5|在 3 .25|人 7. .25|海 7. 3|後 1-7. .5|來 6. 1.5|終 6 .5|於 5 .5|在 4 .5|眼 3 .5|淚 4 .5|中 5 1.5|明 7. .5|白 1 1.5|有 4 .25|些 3 .25|人 4 1.5|一 4 .25|旦 4 .25|錯 3 .5|過 2 .5|就 1 .25|不 7. .25|再 2-1 3.5|永 5. 1.5|遠 1 .5|不 1-5. .5|會 5. .25|再 5 .25|重 4-3 .5|來 4 2.5|有 1 .25|一 1 .25|個 4 .25|男 4 .25|孩 4 1.5|愛 4 .75|著 3 1|那 2 .25|個 1 .25|女 1 .25|孩 1 3'}};
const QNORM={'妳':'你','沉':'沈','裏':'裡','着':'著','歎':'嘆'};
const qzNorm=t=>[...t].map(c=>QNORM[c]||c).filter(c=>/\p{Script=Han}/u.test(c)).join('');
const qzSongT=k=>{const d=QNOTES[k];if(!d)return null;if(!d.tk)d.tk=d.song.split('|').map(x=>{const [c,n,b]=x.split(' ');return [c,n,+b]});return d.tk};
function qzNotes(q){const tk=qzSongT(key);if(!tk)return null;const t=qzNorm(qzText(q).join(''));if(!t)return null;const all=tk.map(x=>x[0]).join('');let i=all.indexOf(t);if(i<0)return null;
  const d=QNOTES[key],md=d.mod&&q.s!=null&&q.s>=d.mod.from?d.mod.off:0;return {k:t,i0:i,w:tk.slice(i,i+t.length),base:d.base+md,bpm:d.bpm}} // mod：從第幾段起轉調（惡作劇最後副歌 Eb→F）
const QSEMI=[0,0,2,4,5,7,9,11];
const qzMidi=(n,base)=>{const m=n.match(/^(b|#)?(\d)(\.|')?$/);if(!m)return base;return base+QSEMI[+m[2]]+(m[1]==='b'?-1:m[1]==='#'?1:0)+(m[3]==='.'?-12:m[3]==="'"?12:0)+((typeof getKey==='function')?getKey():0)};
const qzSol=n=>{const m=n.match(/^(b|#)?(\d)(\.|')?$/);if(!m)return n;return (m[1]==='b'?'♭':m[1]==='#'?'♯':'')+m[2]+(m[3]==='.'?'̣':m[3]==="'"?'̇':'')};
const qzNs=ns=>ns.split('-');
function qzToneAt(c,list,base,T,vol){const out=c.createGain();out.gain.value=vol;out.connect(c.destination);const nodes=[];
  for(const [n,d] of list){const hz=440*Math.pow(2,(qzMidi(n,base)-69)/12),g0=.9;
    [[1,'triangle',1],[2,'sine',.3],[3,'sine',.08]].forEach(([mul,ty,g])=>{const o=c.createOscillator(),e=c.createGain();o.type=ty;o.frequency.value=hz*mul;e.gain.setValueAtTime(0,T);e.gain.linearRampToValueAtTime(g*g0,T+.012);e.gain.setTargetAtTime(g*g0*.35,T+.02,Math.max(.05,d*.5));e.gain.setTargetAtTime(0,T+Math.max(.03,d-.03),.012);o.connect(e);e.connect(out);o.start(T);o.stop(T+d+.08);nodes.push(o)});
    T+=d}return {nodes,end:T}}
async function qzTone(list,base){qzSlowStop();sStop();await sWake();const c=S.ctx,f=qzSpeed();const r=qzToneAt(c,list.map(([n,d])=>[n,d/f]),base,c.currentTime+.05,.4);
  Q.slow={srcs:r.nodes,t:setTimeout(()=>{if(Q&&Q.slow&&Q.slow.srcs===r.nodes){Q.slow=null}},(r.end-c.currentTime)*1000+100)}}
async function qzMix(q){ // 鋼琴音疊在原唱上，用這句的開頭到結尾去對（簡譜的拍子按比例攤開，大約對得上）
  const N=qzNotes(q);if(!N)return;if(Q.slow&&Q.act==='mix'){qzSlowStop();Q.act='';qzRender();return}
  qzSlowStop();sStop();Q.seq=null;Q.lastRun=null;const f=qzSpeed();await sWake();const c=S.ctx,[from,until]=qzRange(q),id=qzRef();
  const k=[id,from.toFixed(2),until.toFixed(2),f].join('|');let v=qzSlowCache.get(k);
  if(!v){const sg=qzSeg(id,Math.max(0,from),until);if(!sg||!sg.x.length)return;const y=qzStretch(sg.x,sg.sr,f),bf=c.createBuffer(1,y.length,sg.sr);bf.copyToChannel(y,0);v=bf;qzSlowCache.set(k,v)}
  const T=c.currentTime+.08,s=c.createBufferSource(),g=c.createGain();const l0=S.lanes.find(z=>z.id===id);g.gain.value=.9*(l0&&l0.vol!=null?l0.vol:1)*laneNorm(l0);g.connect(id==='me'?meOut(c,qzMaster(c)):qzMaster(c));s.buffer=v;s.connect(g);s.start(T);
  const tot=N.w.reduce((a,x)=>a+x[2],0),sec=(until-from)/f/tot,L=[];N.w.forEach(([ch,ns,b])=>{const a=qzNs(ns);a.forEach(n=>L.push([n,b*sec/a.length]))});
  const r=qzToneAt(c,L,N.base,T,.3),srcs=[s,...r.nodes];Q.act='mix';Q.who='';
  Q.slow={srcs,t:setTimeout(()=>{if(!Q||!Q.slow||Q.slow.srcs!==srcs)return;Q.slow=null;Q.act='';qzRender()},(until-from)/f*1000+150)};qzRender()}
const qzBadAll=()=>{try{return JSON.parse(qzLS('scene-tonebad')||'{}')||{}}catch(e){return {}}};
function qzToneSel(N){return (Q.toneSel&&Q.toneSel.k===N.k)?Q.toneSel.i:[]}
function qzToneRow(q){const N=qzNotes(q);if(!N)return '';
  if(Q.toneOpen!==q.id)return `<div class="qz-tr"><span class="qz-tl">音高提示</span><button data-q="topen">💡 打開提示（簡譜音）</button><span class="qz-tg">先自己聽原唱，真的卡住再打開</span><button data-q="jp" class="qz-jpb">📄 看簡譜</button></div>`;
  const sel=qzToneSel(N),bad=(qzBadAll()[key]||{}),lab=sel.length?sel.map(i=>N.w[i][0]).join(''):'整句',on=x=>Q.slow&&Q.act===x;
  return `<div class="qz-tr qz-tw"><span class="qz-tl">音高提示</span><div class="qz-chips">${N.w.map(([ch,ns],i)=>`<button data-q="tone" data-w="${i}" class="qz-nt${sel.includes(i)?' on':''}${bad[N.i0+i]?' bad':''}"><b>${esc(ch)}</b><small>${qzNs(ns).map(qzSol).join('→')}</small></button>`).join('')}<span class="qz-tact"><button data-q="tone" data-w="-1">▶ ${esc(lab)}</button>${sel.length?'<button data-q="tone" data-w="-2">全部</button>':''}<button data-q="tmix" class="${on('mix')?'on':''}">${on('mix')?'⏹ 停':'🎹＋原唱'}</button><button data-q="tbad" class="${Q.toneBad?'on':''}">${Q.toneBad?'點聽起來怪的字…':'標「怪」'}</button><button data-q="jp">📄 看簡譜</button><button data-q="tclose" class="qz-sr">收起</button></span></div></div>`}
// ---------- 📄 看簡譜：她自己的簡譜照片（第一次從相簿選），只存在這台 iPad（不放公開網站）----------
function qzJpPick(){const i=document.createElement('input');i.type='file';i.accept='image/*';i.style.display='none';document.body.appendChild(i);i.onchange=async()=>{const f=i.files&&i.files[0];i.remove();if(!f)return;try{await putFile(key+'|jianpu',f)}catch(e){qzHint('存不下這張照片');return}qzJpShow(f)};i.click()}
async function qzJp(){const f=await getFile(key+'|jianpu');if(f)qzJpShow(f);else{qzHint('第一次：從相簿選這首歌的簡譜照片');qzJpPick()}}
function qzJpShow(f){const u=URL.createObjectURL(f),o=document.createElement('div');o.className='qz-jp';let z=1;
  o.innerHTML=`<div class="qz-jpbar"><b>${esc(SCENES[key]&&SCENES[key].title||'')} 簡譜</b><button data-z="-1">－</button><button data-z="1">＋</button><button data-jp="re">換一張</button><button data-jp="x">✕ 關閉</button></div><div class="qz-jpsc"><img src="${u}" alt="簡譜"></div>`;
  const img=o.querySelector('img'),set=()=>{img.style.width=(z*100)+'%'};set();
  o.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.z){z=Math.max(1,Math.min(4,z+(+b.dataset.z)*.5));set()}else if(b.dataset.jp==='re'){URL.revokeObjectURL(u);o.remove();qzJpPick()}else if(b.dataset.jp==='x'){URL.revokeObjectURL(u);o.remove()}});
  img.addEventListener('dblclick',()=>{z=z>1?1:2.5;set()});document.body.appendChild(o)}
// ---------- 放慢（音高不變）：把那一小段先拉長（WSOLA），再自己播 ----------
const qzSpeed=()=>{const v=Math.round(+(qzLS('scene-pquiz-speed')||1)*100)/100;return v>=.3&&v<=1?v:1};
function qzStretch(x,sr,f){ // x 單聲道，f＝速度（0.5＝慢一倍）→ 長度變 1/f 倍
  if(f>=1)return x;const r=1/f,W=2*Math.round(1024*sr/44100),Hs=W/2,Ha=Hs/r,S2=Math.round(512*sr/44100),len=x.length;
  if(len<W*2)return x;const frames=Math.floor((len-W)/Ha)+1,maxP=len-W,out=new Float32Array((frames-1)*Hs+W);
  const win=new Float32Array(W);for(let i=0;i<W;i++)win[i]=.5-.5*Math.cos(2*Math.PI*i/W);let prev=0;
  for(let k=0;k<frames;k++){let p=Math.min(maxP,Math.round(k*Ha));
    if(k>0){const tgt=prev+Hs;if(tgt<=maxP){let best=p,bv=-Infinity;for(let q=Math.max(0,p-S2);q<=Math.min(maxP,p+S2);q+=2){let s=0;for(let i=0;i<Hs;i+=4)s+=x[q+i]*x[tgt+i];if(s>bv){bv=s;best=q}}p=best}}
    prev=p;const o=k*Hs;for(let i=0;i<W;i++)out[o+i]+=x[p+i]*win[i]}
  return out}
const qzSlowCache=new Map();
function qzSeg(id,from,until){ // 這條軌在 from–until 的聲音（單聲道）
  if(id==='me'){const cs=sCover().filter(c=>c.b>from&&c.a<until);if(!cs.length)return null;const v0=S.bufs.get(cs[0].k.id);if(!v0)return null;const sr=v0.buf.sampleRate,n=Math.round((until-from)*sr),y=new Float32Array(n);
    cs.forEach(c=>{const v=S.bufs.get(c.k.id);if(!v)return;const b=v.buf,ch=b.getChannelData(0);if(b.sampleRate!==sr)return;const a=Math.max(c.a,from),e=Math.min(c.b,until);
      for(let t=Math.round((a-from)*sr),j=Math.round((a-c.o)*sr),te=Math.round((e-from)*sr);t<te;t++,j++)if(j>=0&&j<ch.length)y[t]=ch[j]});return {x:y,sr}}
  const l=S.lanes.find(z=>z.id===id);if(!l||!l.buf)return null;const b=l.buf,sr=b.sampleRate,a=Math.max(0,Math.round(from*sr)),e=Math.min(b.length,Math.round(until*sr)),y=new Float32Array(Math.max(0,e-a));
  for(let c=0;c<b.numberOfChannels;c++){const d=b.getChannelData(c);for(let i=0;i<y.length;i++)y[i]+=d[a+i]/b.numberOfChannels}return {x:y,sr}}
function qzSlowStop(){if(Q&&Q.slow){Q.slow.srcs.forEach(s=>{try{s.stop()}catch(e){}});clearTimeout(Q.slow.t);Q.slow=null}}
async function qzSlow(act,ids,from,until,who,done){
  qzSlowStop();sStop();const f=qzSpeed();await sWake();const c=S.ctx,T=c.currentTime+.06,srcs=[];
  for(const id of ids){const k=[id,from.toFixed(2),until.toFixed(2),f,id==='me'?takes.map(t=>t.id+':'+(t.adj||0)).join(','):''].join('|');
    let v=qzSlowCache.get(k);if(!v){const sg=qzSeg(id,Math.max(0,from),until);if(!sg||!sg.x.length)continue;const y=qzStretch(sg.x,sg.sr,f),b=c.createBuffer(1,y.length,sg.sr);b.copyToChannel(y,0);v=b;if(qzSlowCache.size>40)qzSlowCache.clear();qzSlowCache.set(k,v)}
    const l=S.lanes.find(z=>z.id===id),g=c.createGain();g.gain.value=l?(l.vol==null?1:l.vol)*laneNorm(l):1;g.connect(id==='me'?meOut(c,qzMaster(c)):qzMaster(c));const s=c.createBufferSource();s.buffer=v;s.connect(g);s.start(T);srcs.push(s)}
  const dur=(until-from)/f;Q.act=act;Q.who=who||'';Q.slow={srcs,t:setTimeout(()=>{if(!Q||!Q.slow||Q.slow.srcs!==srcs)return;Q.slow=null;done?done():qzSlowEnd()},dur*1000+120)};qzRender()}
function qzSlowEnd(){if(!Q)return;if(Q.seq&&Q.seq.length&&Q.act){setTimeout(()=>{if(Q&&Q.seq)qzNext()},350);return}
  if(Q.lastRun){const fn=Q.lastRun;Q.seq=null;setTimeout(()=>{if(Q&&Q.lastRun===fn){fn();Q.lastRun=fn}},400);return}
  Q.seq=null;Q.act='';Q.who='';qzRender()}
function qzPlay(act,ids,from,until,mute){
  Q.seq=null;Q.lastRun=null;Q.who='';
  if(Q.slow){const same=Q.act===act;qzSlowStop();Q.act='';if(same){qzRender();return}}
  if(qzSpeed()<1&&!mute){qzSlow(act,ids,from,until);return}
  if(S.playing&&Q.act===act){sStop();Q.act='';Q.mute=null;qzRender();return}
  sStop();qzHear(ids);S.loop=false;S.stopAt=until;Q.act=act;Q.mute=mute||null;Q.inn=false;sPlay(Math.max(0,from));qzRender()}
// 輪流比：原唱一句 → 我一句 → 下一句…
function qzSeq(act,items){Q.lastRun=null;if(Q.slow){const same=Q.act===act;qzSlowStop();if(same){Q.seq=null;Q.act='';Q.who='';qzRender();return}}if(S.playing&&Q.act===act){Q.seq=null;sStop();Q.act='';Q.who='';qzRender();return}sStop();Q.seq=items.slice();Q.act=act;Q.mute=null;qzNext()}
function qzNext(){if(!Q||!S)return;const it=Q.seq&&Q.seq.shift();if(!it){Q.seq=null;Q.act='';Q.who='';qzRender();return}
  if(qzSpeed()<1){qzSlow(Q.act,it.ids,Math.max(0,it.r[0]-.15),it.r[1]+.1,it.who);return}
  qzHear(it.ids);S.loop=false;S.stopAt=it.r[1]+.1;Q.who=it.who;sPlay(Math.max(0,it.r[0]-.15));qzRender()}
function qzAlt(q){const its=[];qzRanges(q).forEach(r=>{its.push({ids:qzCI([qzRef()]),r,who:'原唱'});its.push({ids:qzCI(['me']),r,who:'我'})});qzSeq('alt',its)}
// ---------- 🧽 去伴奏（實驗）：錄音時喇叭放的伴奏會被麥克風收進去；用「當時放了什麼」去估它，從錄音裡壓掉 ----------
// 原本的錄音不動，去掉的版本另外存在 k.cblob；「我的聲音：原始／去伴奏」切換要聽哪一個
const qzUseCl=()=>{try{return localStorage.getItem('scene-pquiz-clean')!=='0'}catch(e){return true}};
function qzTakeOf(q){const [x,y]=qzRecRange(q);return takes.filter(k=>{const d=kd(k);return k.start+d<y&&k.end+d>x}).sort((a,b)=>b.at-a.at)[0]||null}
function qzFFT(re,im,inv){const n=re.length;for(let i=1,j=0;i<n;i++){let b=n>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){let t=re[i];re[i]=re[j];re[j]=t;t=im[i];im[i]=im[j];im[j]=t}}
  for(let len=2;len<=n;len<<=1){const a=(inv?2:-2)*Math.PI/len,wr=Math.cos(a),wi=Math.sin(a);for(let i=0;i<n;i+=len){let cr=1,ci=0;for(let j=0;j<len/2;j++){const u=i+j,v=u+len/2,xr=re[v]*cr-im[v]*ci,xi=re[v]*ci+im[v]*cr;re[v]=re[u]-xr;im[v]=im[u]-xi;re[u]+=xr;im[u]+=xi;const t=cr*wr-ci*wi;ci=cr*wi+ci*wr;cr=t}}}
  if(inv)for(let i=0;i<n;i++){re[i]/=n;im[i]/=n}}
function qzMono(b){const d=b.getChannelData(0);if(b.numberOfChannels<2)return d;const e=b.getChannelData(1),o=new Float32Array(d.length);for(let i=0;i<d.length;i++)o[i]=(d[i]+e[i])/2;return o}
async function qzClean(k){const kb=await takeBuf(k);if(!kb||!kb.buf)return false;
  // 用原始錄音（就算現在在聽去伴奏版）
  let raw=kb.buf;if(k.cblob&&qzUseCl()){try{raw=await decodeHead(k.blob)}catch(e){return false}}
  const x=raw.getChannelData(0),sr=raw.sampleRate,o=k.start-(k.lead||0);/* 喇叭聲跟錄音時間走（不管她手動挪對齊） */
  // 當時喇叭放的：接唱點之前放 p0，之後放 p1（舊錄音沒記，就當整段都是伴奏）
  const sw=k.sw||{},p0=sw.p0||(qLane('inst')?'inst':'orig'),p1=sw.p1===undefined?p0:sw.p1,at=sw.at==null?-1e9:sw.at;
  const ln=id=>{const l=id&&S.lanes.find(z=>z.id===id&&z.buf);return l?{d:qzMono(l.buf),sr:l.buf.sampleRate,g:(l.vol==null?1:l.vol)*laneNorm(l)}:null},L0=ln(p0),L1=ln(p1);
  if(!L0&&!L1)return false;
  const ref=lag=>{const r=new Float32Array(x.length);for(let i=0;i<x.length;i++){const t=o+i/sr+lag,L=t<at?L0:L1;if(!L)continue;const f=t*L.sr,j=Math.floor(f);if(j<0||j+1>=L.d.length)continue;r[i]=L.g*(L.d[j]+(L.d[j+1]-L.d[j])*(f-j))}return r};
  const N=2048,H=512,K=N/2+1,win=new Float32Array(N).map((_,i)=>.5-.5*Math.cos(2*Math.PI*i/N)),F=Math.ceil(x.length/H)+1;
  const spec=a=>{const M=[],P=[];for(let f=0;f<F;f++){const re=new Float32Array(N),im=new Float32Array(N),s0=f*H-N/2;for(let i=0;i<N;i++){const j=s0+i;if(j>=0&&j<a.length)re[i]=a[j]*win[i]}qzFFT(re,im);M.push(re);P.push(im)}return [M,P]};
  const lmag=([A,B])=>A.map((re,f)=>{const o2=new Float32Array(K);for(let k2=0;k2<K;k2++)o2[k2]=Math.log(1e-6+Math.hypot(re[k2],B[f][k2]));return o2});
  // 找喇叭聲在錄音裡晚了多少：兩邊的頻譜一格一格錯開比（−0.08～+0.25 秒），再用 1/4 格細調
  const zm=L=>{for(let k2=0;k2<K;k2++){let m=0;L.forEach(v=>m+=v[k2]);m/=L.length;L.forEach(v=>v[k2]-=m)}return L};
  const sc=(LX,LR,s)=>{let c=0;for(let f=0;f<LX.length;f++){const g=f-s;if(g<0||g>=LR.length)continue;const a=LX[f],b=LR[g];for(let k2=2;k2<K>>1;k2++)c+=a[k2]*b[k2]}return c};
  const XS=spec(x),LX=zm(lmag(XS));let best=0,bv=-1e18;{const LR=zm(lmag(spec(ref(0))));for(let s2=-Math.round(.08*sr/H);s2<=Math.round(.25*sr/H);s2++){const c=sc(LX,LR,s2);if(c>bv){bv=c;best=s2*H/sr}}}
  {let b2=best,v2=-1e18;for(const d of [-.375,-.25,-.125,0,.125,.25,.375]){const lg=best+d*H/sr,c=sc(LX,zm(lmag(spec(ref(-lg)))),0);if(c>v2){v2=c;b2=lg}}best=b2}
  const R=ref(-best);
  const [XR,XI]=XS,[RR,RI]=spec(R),mag=(a,b,f,k2)=>Math.hypot(a[f][k2],b[f][k2]);
  // 每個頻率：麥克風收到的伴奏大約是放出去的幾倍（取比較小的那幾格＝她沒在唱的時候）
  const Hk=new Float32Array(K),tmp=[];for(let k2=0;k2<K;k2++){tmp.length=0;let mx=0;for(let f=0;f<F;f++)mx=Math.max(mx,mag(RR,RI,f,k2));for(let f=0;f<F;f++){const r=mag(RR,RI,f,k2);if(r>mx*.05)tmp.push(mag(XR,XI,f,k2)/r)}tmp.sort((a,b)=>a-b);Hk[k2]=tmp.length>4?tmp[Math.floor(tmp.length*.2)]:0}
  const Hs=new Float32Array(K);for(let k2=0;k2<K;k2++){let s=0,n=0;for(let j=-3;j<=3;j++){const q2=k2+j;if(q2>=0&&q2<K){s+=Hk[q2];n++}}Hs[k2]=s/n}
  const out=new Float32Array(x.length),norm=new Float32Array(x.length),rs=new Float32Array(K);
  // v251：她聽到金屬聲（頻譜相減的「音樂雜訊」）→ 改用 decision-directed 維納濾波（逐格平滑），再把增益在頻率上抹平，留一點底
  const ps=new Float32Array(K),gr=new Float32Array(K),gs=new Float32Array(K);
  for(let f=0;f<F;f++){const re=XR[f],im=XI[f];
    for(let k2=0;k2<K;k2++){const r=mag(RR,RI,f,k2);rs[k2]=Math.max(r,rs[k2]*.75);/* 殘響拖尾 */const x2=re[k2]*re[k2]+im[k2]*im[k2],b=1e-12+Math.pow(1.4*Hs[k2]*rs[k2],2);
      const pr=.96*ps[k2]/b+.04*Math.max(0,x2/b-1),g=pr/(1+pr);gr[k2]=g;ps[k2]=g*g*x2}
    for(let k2=0;k2<K;k2++){let t=0,n=0;for(let j=-2;j<=2;j++){const q2=k2+j;if(q2>=0&&q2<K){t+=gr[q2];n++}}gs[k2]=Math.max(.12,t/n)}
    for(let k2=0;k2<K;k2++){const g=gs[k2];re[k2]*=g;im[k2]*=g;if(k2>0&&k2<N/2){re[N-k2]=re[k2];im[N-k2]=-im[k2]}}
    qzFFT(re,im,true);const s0=f*H-N/2;for(let i=0;i<N;i++){const j=s0+i;if(j>=0&&j<x.length){out[j]+=re[i]*win[i];norm[j]+=win[i]*win[i]}}}
  for(let i=0;i<x.length;i++)out[i]=norm[i]>1e-6?out[i]/norm[i]:0;
  const b=S.ctx.createBuffer(1,out.length,sr);b.copyToChannel(out,0);k.cblob=toWav(b);k.clag=best;
  if(qzUseCl())S.bufs.set(k.id,{buf:b,peaks:peaksOf(b)});await saveTakes();return true}
async function qzClSwap(on){try{localStorage.setItem('scene-pquiz-clean',on?'1':'0')}catch(e){}sStop();
  for(const k of takes)if(k.cblob){let b=null;try{b=await decodeHead(on?k.cblob:k.blob)}catch(e){}if(b)S.bufs.set(k.id,{buf:b,peaks:peaksOf(b)})}sDraw();qzRender()}
function qzClRow(q){const k=qzTakeOf(q);if(!k)return '';const u=qzUseCl();
  return `<div class="qz-st qz-cl"><span>我的聲音</span>${k.cblob?`<div class="qz-seg"><button data-q="clsw" data-v="0" class="${!u?'on':''}">原始錄音</button><button data-q="clsw" data-v="1" class="${u?'on':''}">🧽 去伴奏</button></div><button data-q="clean" class="qz-clre">重做</button>`:`<button data-q="clean">${Q.cleaning?'處理中…':'🧽 去伴奏（實驗）'}</button>`}</div>`}
// 比一比加伴奏（她要比一比時也能調伴奏）：開了就把伴奏軌一起放，大小用音量列的「伴奏」
const qzCmpInst=()=>{try{return localStorage.getItem('scene-pquiz-cmpinst')==='1'}catch(e){return false}};
const qzCI=ids=>qzCmpInst()&&qLane('inst')&&!ids.includes('inst')&&!ids.includes('orig')?[...ids,'inst']:ids;
// 音量列：每一條聲音各自一個滑桿，聽、錄、比一比都用同一組（存在錄音室設定，下次還在）
function qzVolRow(){const N={orig:'原曲',inst:'伴奏',vocal:'原唱人聲',me:'我的聲音'};
  const it=['orig','inst','vocal','me'].map(id=>{const l=S.lanes.find(z=>z.id===id);if(!l||(id!=='me'&&!l.buf))return '';return `<label class="qz-vl"><span>${N[id]}</span><input type="range" min="0" max="${id==='me'?3:2}" step=".05" value="${l.vol}" data-act="svol" data-l="${id}"><i>${Math.round(l.vol*100)}%</i></label>`}).join('');
  return `<div class="qz-tr qz-vols"><span class="qz-tl">音量</span><div class="qz-vg">${it}</div>${qLane('inst')?`<button data-q="cmpinst" class="qz-ci${qzCmpInst()?' on':''}">${qzCmpInst()?'✓ ':''}比一比加伴奏</button>`:''}</div>`}
// 拍歌詞時常點在重拍（例：「後來」點在「來」），但「後」是前一小節的弱起拍、早就開始唱了。
// 用原唱人聲檔往前找：t 那時候如果已經在唱，就往回找到這口氣真正開口的地方（最多 1.5 秒）
function qzOnset(t){const l=qLane('vocal');if(!l)return t-.3;const b=l.buf,sr=b.sampleRate,d=b.getChannelData(0),d1=b.numberOfChannels>1?b.getChannelData(1):d,W=Math.round(sr*.02);
  const en=i=>{let s2=0;for(let k=i;k<i+W&&k<d.length;k++){const x=(d[k]+d1[k])/2;s2+=x*x}return Math.sqrt(s2/W)};const th=laneLoud(b)*.22;
  let i=Math.round(t*sr)-W,quiet=0,lastLoud=t;if(i<0||en(i)<th&&en(i-W)<th)return t;
  let found=false;for(let n=0;n<75&&i>0;n++,i-=W){if(en(i)<th){quiet++;if(quiet>=6){found=true;break}}else{quiet=0;lastLoud=i/sr}}
  if(found)return Math.max(t-1.5,lastLoud-.03);
  /* 前一句的長音一路連到這句（中間沒有停）：不要往回切掉前一句，改在 t 前 0.6 秒內最小聲的那一下換 */
  let best=t,bv=Infinity;for(let j=Math.round(t*sr)-W;j>Math.round((t-.6)*sr)&&j>0;j-=Math.round(W/2)){const v=en(j);if(v<bv){bv=v;best=j/sr}}return best}
function qzMind(q){const L=getLines();
  const cu=qzCut(q);if(cu){/* 有框選：只考框起來那段；框裡有好幾句就消到最後一句前，聲音回來對對看；只有一句就消中間 */const [x,y]=cu,ts=L.filter(t=>t!=null&&t>x+.3&&t<y-.5);
    const w=[x-.05,y];qzPlay('mind',qzOrig(),Math.max(0,x-1.5),y+2.5,w);return}
  if(q.l!=null){const [a,b]=qzLineRange(q.l),pv=L[q.l-1],from=Math.max(0,Math.min(pv!=null&&pv<a&&a-pv<12?pv-.2:a,a-5));qzPlay('mind',qzOrig(),Math.min(from,qzOnset(a)-1),b+2.5,[Math.min(a-.05,qzOnset(a)),b-.1]);return}
  const [a,b]=secRange(q.s),off=lineOff(q.s),n=qzLines(q.s).length,t=[];for(let i=0;i<n;i++)t.push(L[off+i]);
  /* 整段都消音（只剩伴奏），唱完後原唱回來對對看 */const t0=t[0]!=null?Math.min(t[0]-.05,qzOnset(t[0])):a,w=[t0,b-.1];qzPlay('mind',qzOrig(),a-1.5,b+2.5,w)}
function qzRec(q,quiet){qzSlowStop();if(S.recd){sRecStop();return}const [x,y]=qzCut(q)||qzRecRange(q);/* 有框選就只錄框起來那段 */sStop();Q.seq=null;// 接唱：前奏放原唱（有人聲）帶妳進來，輪到妳就只剩伴奏；句首音題只放伴奏，練自己找音
  const solo=q.cat==='pitch'&&(quiet||(qzGet(q.id).m||q.m)==='solo')&&!!qLane('orig'),sw=solo||(q.t!=='f'&&q.cat!=='beat'&&qLane('inst')&&qLane('orig'));Q.swMute=solo;qzHear([sw?'orig':qzBack()]);Q.swAt=sw?Math.max(0,Math.min(x,qzOnset(q.l!=null?qzLineRange(q.l)[0]:x))):null;S.sel=[x,y];S.loop=true;S.stopAt=0;S.pos=x;Q.act='';
  // 一定唱到題目結尾就自動停（不靠段落長度判斷）
  Q.recR=[x,y];Q.recSw={p0:sw?'orig':qzBack(),p1:sw?(solo?null:(qLane('inst')?'inst':qzBack())):(sw?null:qzBack()),at:sw?Q.swAt:null};S.pre=4;sRecStart().then(()=>{S.pre=0;const r=S&&S.recd;if(!r)return qzRender();r.until=Math.min(S.dur,y+.5);
    // 保險：畫面時間沒在走（iPad 背景/省電）也照真實秒數停
    const ms=(r.until-r.from+1.5)*1000;setTimeout(()=>{if(S&&S.recd===r)sRecStop()},ms);qzRender()})}
// 題組的錄音：同一題只留最新一次，舊的自動丟掉，裝置才不會被塞滿
const _qzSave=saveTakes;
saveTakes=async function(){
  if(Q&&Q.recR&&takes.length){const nw=takes[takes.length-1],[x,y]=Q.recR;
    if(!nw.qz&&Date.now()-nw.at<60000){nw.qz=1;if(Q.recSw)nw.sw=Q.recSw;takes=takes.filter(k=>k===nw||!(k.qz&&k.start<y&&k.end>x))}Q.recR=null}
  try{await putFile(key+'|takes',takes)}catch(e){
    // 空間不夠：先丟掉題組的舊錄音（只留最新一次）再存一次
    const nw=takes[takes.length-1],n0=takes.length;takes=takes.filter(k=>k===nw||!k.qz);
    try{if(takes.length<n0){await putFile(key+'|takes',takes);qzHint&&qzHint('裝置空間快滿了，已經把題組的舊錄音清掉');return}}catch(e2){}
    if(takes.length>3&&confirm(`這台裝置空間不夠，這次錄音還沒存到。\n\n這首歌有 ${takes.length} 次錄音，要刪掉舊的、只留最新 3 次，再存一次嗎？`)){
      takes=takes.slice().sort((a,b)=>a.at-b.at).slice(-3);try{await putFile(key+'|takes',takes);if(S)sDraw();qzHint('存好了，舊錄音已經清掉');return}catch(e3){}}
    alert('這台裝置空間不夠，錄音沒存到')}};
// 錄完：回到題目
const _qzRecStop=sRecStop;
sRecStop=async function(c){const was=!!(S&&S.recd);await _qzRecStop(c);
  if(Q&&was&&S){S.loop=false;Q.act='';if(!c){const q=Q.list[Q.i];qzSet(q.id,{rec:1});qzHint(q.cat==='beat'?'錄好了：按「輪流比」，聽原唱和妳是不是同一刻開口':'錄好了：按「輪流比」，原唱一句、妳一句，聽到不對的字就點它')}qzRender()}};
const _qzClose=closeStudio;
closeStudio=function(){qzClose();_qzClose()};
const _qzOpenStudio=openStudio;
openStudio=async function(){await _qzOpenStudio();const top=document.querySelector('#studio .s-top');
  if(top&&!top.querySelector('.qz-open')){const b=document.createElement('button');b.className='qz-open';b.dataset.q='open';b.textContent='🎯 題組';top.insertBefore(b,document.getElementById('s-time'))}
  if(window.qzWant){const c=window.qzWant;window.qzWant=0;if(c==='cont'){qzOpen('');const l=qzLastAll()[key];if(l&&l.ids&&Q)qzBegin(l.cat,l.part,l.ord,l.ids,l.i)}else qzOpen(typeof c==='string'?c:'')}if(document.getElementById('qz-load'))qzLog('題組打開了');document.getElementById('qz-load')?.remove()};

// 錄音軌上點一段錄音（選到）→ 右上角出現刪除鍵，不管是不是這一題的
const _qzDraw=sDraw;
sDraw=function(){_qzDraw.apply(this,arguments);qzTdel()};
// 框選⇄歌詞：每句的時間、框到哪幾句就讓那幾句亮起來
function qzLineSpan(q,li){const L=getLines(),g=qzGl(q,li),n=qzText(q).length,a=L[g];if(a==null)return null;let b=li<n-1?L[g+1]:null;if(b==null||b<=a)b=qzRange(q)[1];return [a,b]}
function qzCutLyr(q,c){const ly=document.querySelector('#s-quiz .qz-lyr');if(ly)ly.classList.toggle('cutting',!!c);if(ly&&c&&!qzBx)setTimeout(()=>{const f=ly.querySelector('p.incut');if(f&&ly.scrollHeight>ly.clientHeight+4){const t=f.offsetTop-ly.offsetTop-30;if(t<ly.scrollTop||t>ly.scrollTop+ly.clientHeight-40)ly.scrollTop=t}},0);document.querySelectorAll('#s-quiz .qz-lyr p[data-li]').forEach(p=>{const sp=c&&qzLineSpan(q,+p.dataset.li);p.classList.toggle('incut',!!(sp&&Math.min(sp[1],c[1])-Math.max(sp[0],c[0])>Math.min(.6,(sp[1]-sp[0])*.4)))})}
// 歌詞框撐滿右邊剩下的高度；放不下才捲動
function qzFitLyr(){const box=document.getElementById('s-quiz'),ly=box&&box.querySelector('.qz-lyr.many');if(!ly)return;ly.style.removeProperty('--lf');
  let f=17;while(ly.scrollHeight>ly.clientHeight&&f>14){f-=.5;ly.style.setProperty('--lf',f+'px')}}  // 歌詞框放不下：字縮小一點（最小 14px），還是不夠才捲
let qzRO=null;function qzWatch(el){if(!window.ResizeObserver||!el)return;if(!qzRO)qzRO=new ResizeObserver(()=>{if(typeof Q!=='undefined'&&Q&&!Q.home&&!Q.sum)qzFitLyr()});qzRO.disconnect();qzRO.observe(el)}
addEventListener('resize',()=>{if(typeof Q!=='undefined'&&Q&&!Q.home&&!Q.sum)setTimeout(qzFitLyr,150)});
function qzCutGo(){sDraw();qzRender();const b=document.querySelector('#s-quiz [data-q=alt]');if(b&&!b.disabled){b.click();qzHint('框好了：原唱、妳輪流放這一段，會一直重複；按「⏹ 停」停下來')}else{const r=document.querySelector('#s-quiz [data-q=cmp][data-c=ref]');if(r)r.click();qzHint('框好了：原唱這一段會一直重複；按「⏹ 停」停下來')}}
function qzCutDraw(){const q=Q&&Q.list&&Q.list[Q.i],c=q&&qzCut(q);if(q)qzCutLyr(q,c);if(!c||!S)return;
  document.querySelectorAll('#studio canvas[data-l]').forEach(cv=>{const g=cv.getContext('2d'),w=cv.width,h=cv.height,x=sX(c[0],w),x2=sX(c[1],w);
    g.fillStyle='rgba(120,200,255,.18)';g.fillRect(x,0,x2-x,h);g.fillStyle='rgba(120,200,255,.9)';g.fillRect(x,0,2,h);g.fillRect(x2-2,0,2,h)})}
let qzBx=null;
addEventListener('pointerdown',e=>{if(!Q||!S||Q.boxing||!e.target.closest||!e.target.closest('#studio canvas'))return;const q=Q.list&&Q.list[Q.i],c=q&&qzCut(q);if(!c||S.recd)return;
  const r=e.target.getBoundingClientRect(),x=e.clientX-r.left,xa=sX(c[0],r.width),xb=sX(c[1],r.width),near=Math.max(18,(xb-xa)/4);
  let edge=Math.abs(x-xa)<=near&&Math.abs(x-xa)<=Math.abs(x-xb)?0:Math.abs(x-xb)<=near?1:-1;if(edge<0)return;
  e.stopImmediatePropagation();e.preventDefault();qzBx={r,edge,id:e.pointerId}},true);
addEventListener('pointerdown',e=>{if(!Q||!Q.boxing||!S||!e.target.closest||!e.target.closest('#studio canvas'))return;e.stopImmediatePropagation();e.preventDefault();
  const r=e.target.getBoundingClientRect(),t=sT(e.clientX-r.left,r.width);qzBx={r,t0:t,id:e.pointerId};Q.cut=[t,t];Q.cutQ=Q.list[Q.i].id;sDraw()},true);
addEventListener('pointermove',e=>{if(!qzBx||e.pointerId!==qzBx.id)return;e.stopImmediatePropagation();e.preventDefault();const t=sT(e.clientX-qzBx.r.left,qzBx.r.width);
  if(qzBx.edge!=null){const c=Q.cut.slice();c[qzBx.edge]=qzBx.edge?Math.max(c[0]+.15,Math.min(S.dur,t)):Math.max(0,Math.min(c[1]-.15,t));Q.cut=c;sDraw();return}Q.cut=[Math.max(0,Math.min(qzBx.t0,t)),Math.min(S.dur,Math.max(qzBx.t0,t))];sDraw()},true);
['pointerup','pointercancel'].forEach(n=>addEventListener(n,e=>{if(!qzBx||e.pointerId!==qzBx.id)return;e.stopImmediatePropagation();if(qzBx.edge!=null){qzBx=null;qzRender();return}qzBx=null;Q.boxing=false;
  if(!Q.cut||Q.cut[1]-Q.cut[0]<.25){Q.cut=null;qzHint('範圍太短，再拖長一點');sDraw();qzRender();return}
  qzCutGo()},true));
function qzUndo(){const u=tkUndo.pop();if(!u||!S)return;sStop();
  if(u.t==='move'){const k=takes.find(x=>x.id===u.id);if(k){k.adj=u.adj;S.selTake=k.id}}
  else if(u.t==='del'){takes.push(u.k);S.selTake=u.k.id;S.bufs.delete(u.k.id);takeBuf(u.k).then(()=>{sDraw();qzRender()})}
  saveTakes();sDraw();qzRender();qzHint(u.t==='move'?'已經移回原本的位置':'錄音救回來了')}
function qzTdel(){qzCutDraw();{const d=document.getElementById('studio');let u=document.getElementById('qz-undo');
  if(d&&!u){u=document.createElement('button');u.id='qz-undo';u.innerHTML='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg>復原';u.onclick=qzUndo;d.appendChild(u)}
  if(u){const ln=d&&d.querySelector('.s-lane.me');if(ln){const r=ln.getBoundingClientRect();u.style.top=(r.top+52)+'px'}u.hidden=!(Q&&!Q.home&&!Q.sum&&S&&!S.recd&&tkUndo.length)}}const d=document.getElementById('studio');if(!d)return;let b=document.getElementById('qz-tdel');
  const k=Q&&!Q.home&&!Q.sum&&S&&!S.recd&&S.selTake&&takes.find(x=>x.id===S.selTake);
  if(!k){if(b)b.hidden=true;return}
  if(!b){b=document.createElement('button');b.id='qz-tdel';b.textContent='🗑 刪掉選到的錄音';d.appendChild(b);
    b.onclick=()=>{const k=takes.find(x=>x.id===S.selTake);if(!k||!confirm('刪掉選到的這段錄音？'))return;sStop();tkUndo.push({t:'del',k});takes=takes.filter(t=>t!==k);S.bufs.delete(k.id);S.selTake=null;saveTakes();sDraw();qzRender();qzHint('刪掉了')}}
  const ln=d.querySelector('.s-lane.me');if(ln){const r=ln.getBoundingClientRect();b.style.top=(r.top+8)+'px'}b.hidden=false}
// 錄音室每一格畫面會叫這個：腦內唱的消音、亮目前這一句；p<0＝播完了
function qzTick(p){
  if(Q&&Q.swAt!=null&&(S.recd||Q.act==='lplayv'||Q.act==='lplayq')&&p>=Q.swAt-.05){Q.swAt=null;qzHearFade((Q.act==='lplayq'&&!S.recd)||(S.recd&&Q.swMute)?[]:[qLane('inst')?'inst':qzBack()])}
  if(!Q||Q.sum)return;const el=document.getElementById('s-quiz');if(!el)return;
  if(p<0){el.classList.remove('hush');Q.mute=null;if(Q.seq&&Q.seq.length&&Q.act){setTimeout(()=>{if(Q&&Q.seq)qzNext()},350);return}
    if(Q.lastRun){const f=Q.lastRun;Q.seq=null;setTimeout(()=>{if(Q&&Q.lastRun===f){f();Q.lastRun=f}},400);return}Q.seq=null;Q.act='';Q.who='';qzRender();return}
  if(Q.mute){const inn=p>=Q.mute[0]&&p<Q.mute[1];if(inn!==Q.inn){Q.inn=inn;if(inn)S.lanes.forEach(l=>{const g=S.gains[l.id];if(g)g.gain.value=l.id==='inst'&&l.buf?(l.vol||1)*laneNorm(l):0});else sGains();el.classList.toggle('hush',inn);if(!inn&&p<Q.mute[1]+1)qzHint('🎧 聲音回來了：妳還在音上嗎？')}}
  const q=Q.list[Q.i];if(!q)return;const L=getLines();let k=-1;qzText(q).forEach((_,li)=>{const t=L[qzGl(q,li)];if(t!=null&&p>=t-.3)k=li});
  if(k!==Q.k){Q.k=k;el.querySelectorAll('.qz-lyr p').forEach(x=>x.classList.toggle('on',+x.dataset.li===k))}
}
// ---------- 畫面 ----------
// ---------- 字的記號（再高/再低…/音高）：同一個字只有一份，單句、幾句一組、連唱都讀寫同一份 ----------
// scene-qword {song:{cat:{mk:{'全曲第幾句:第幾個字':記號}, pn:{'句:字':1}}}}
const QWK='scene-qword';
function qzWAll(){try{return JSON.parse(qzLS(QWK)||'{}')||{}}catch(e){return {}}}
function qzW(cat){qzWMig();const A=qzWAll(),B=A[key]=A[key]||{},c=B[cat]=B[cat]||{};c.mk=c.mk||{};c.pn=c.pn||{};if(!c.kz){c.kz={};Object.keys(c.mk).forEach(k=>{if(c.mk[k]==='k'){c.kz[k]=1;delete c.mk[k]}})}/* 咬字是另外一層，可以跟其他記號疊在同一個字 */return {A,c}}
// 第一次：把以前各題分開存的記號搬過來（舊資料留著不刪）。先搬連唱/幾句一組，再搬單句，單句的蓋過去；同類新的蓋舊的
function qzWMig(){const A=qzWAll();if(A[key]&&A[key]._mig)return;const B=A[key]=A[key]||{};const T=qzAll()[key]||{},days=Object.keys(T).sort();
  const put=(id,r)=>{const q=qzQ(id);if(!q||!QMARKS[q.cat]||(!r.mk&&!r.pn))return;const c=B[q.cat]=B[q.cat]||{mk:{},pn:{}};
    Object.entries(r.mk||{}).forEach(([k,v])=>{const [li,ci]=k.split(':').map(Number);c.mk[qzGl(q,li)+':'+ci]=v});Object.keys(r.pn||{}).forEach(k=>{const [li,ci]=k.split(':').map(Number);c.pn[qzGl(q,li)+':'+ci]=1})};
  try{[false,true].forEach(single=>days.forEach(d=>Object.entries(T[d]).forEach(([id,r])=>{const q=qzQ(id);if(q&&(q.l!=null)===single)put(id,r)})))}catch(e){}
  B._mig=1;qzLS(QWK,JSON.stringify(A))}
// 這題看到的記號（key 換成題目裡的「第幾行:第幾個字」）
function qzMkOf(q,cat){const {c}=qzW(cat||(q.cat==='exam'?'pitch':q.cat)),mk={},pn={},kz={};qzText(q).forEach((ln,li)=>{const g=qzGl(q,li);[...ln].forEach((_,ci)=>{const k=g+':'+ci;if(c.mk[k])mk[li+':'+ci]=c.mk[k];if(c.pn[k])pn[li+':'+ci]=1;if(c.kz[k])kz[li+':'+ci]=1})});return {mk,pn,kz}}
function qzMkPut(q,lk,f){const [li,ci]=lk.split(':').map(Number),{A,c}=qzW(q.cat);f(c,qzGl(q,li)+':'+ci);Q.bank=null;qzLS(QWK,JSON.stringify(A))}
const qzLineHasMk=(cat,g)=>{const {c}=qzW(cat),pre=g+':';return Object.keys(c.mk).some(k=>k.startsWith(pre))||Object.keys(c.kz||{}).some(k=>k.startsWith(pre))||Object.keys(c.pn).some(k=>k.startsWith(pre))};
function qzMarksTxt(q,r0){const r0b=qzMkOf(q),r={mk:Object.assign({},r0b.mk)};Object.keys(r0b.kz).forEach(k=>{if(!r.mk[k])r.mk[k]='k'});const _u=0,L=qzText(q),MK=QMARKS[q.cat]||[],out=[];Object.keys(r.mk||{}).sort((x,y)=>{const [a,b]=x.split(':').map(Number),[c,d]=y.split(':').map(Number);return a-c||b-d}).forEach(k=>{
  const [li,ci]=k.split(':').map(Number),ch=[...(L[li]||'')][ci],M=MK.find(m=>m[0]===r.mk[k]);if(ch&&M)out.push({li,ci,ch,M})});return out}
function qzLabel(q){const sc=SCENES[key],A=qzAllLines();if(q.cat==='map'&&q.w)return '🔎 '+(A[q.l]||'');if(q.cat==='map')return `第 ${q.s+1} 段・${sc.steps[q.s].sec}`;if(q.l!=null)return A[q.l]||'';if(q.R)return `Part ${q.s0+1}–${q.s+1}`;return sc.steps[q.s].sec+(q.a?`・第 ${q.a}–${q.b} 句`:'')}
function qzTag(q,r){if(q.cat==='pitch')return (q.R?'幾段連唱・':q.a?'幾句連唱・':q.t?QTYPE[q.t].n+'・':'')+QMODE[r.m||q.m].v;return ''}
// 三頁共用的頂列：左邊固定三個分頁（題組首頁｜題目｜成績單，現在在哪頁就亮哪個），中間標題，最右邊 ✕ 結束
function qzNav(cur,title,right){qzXBtn();const last=qzLastAll()[key],hasQ=!!(Q.list&&Q.list.length)||!!(last&&last.ids&&last.ids.length);
  const tb=(id,a,l)=>`<button data-q="${cur===id?'':a}" class="${cur===id?'on':''}"${cur!==id&&id!=='home'&&!hasQ?' disabled':''}>${l}</button>`;
  return `<div class="qz-h"><div class="qz-tabs"><button data-q="songs">🎵 歌單</button>${tb('home','home','🏠 題組首頁')}${tb('q','tabq','✏️ 題目')}${tb('sum','tabs','📋 成績單')}<button data-q="${cur==='sim'?'':'tabsim'}" class="${cur==='sim'?'on':''}">🔁 相似段落</button></div><b class="qz-tt">${title}</b><span class="sp"></span>${right||''}</div>`}
// ✕ 結束 放在最上面那條（時間旁邊），題組每一頁都在同一個位置
function qzXBtn(){const top=document.querySelector('#studio .s-top');if(!top||top.querySelector('.qz-x'))return;const b=document.createElement('button');b.className='qz-x';b.dataset.q='x';b.textContent='✕ 結束題組';top.appendChild(b)}
function qzH2(){const n=Q.list.length,w=3,lo=Math.max(0,Math.min(Q.i-w,n-2*w-1)),hi=Math.min(n,lo+2*w+1);
  return `<div class="qz-h2"><span class="qz-n">第 ${Q.i+1} / ${n} 題</span><div class="qz-dots">${lo?'<span class="qz-more">…</span>':''}${Q.list.slice(lo,hi).map((x,k)=>{const j=lo+k;return `<button data-q="go" data-j="${j}" class="qd ${j===Q.i?'cur ':''}${qzGet(x.id).res||''}">${j+1}</button>`}).join('')}${hi<n?'<span class="qz-more">…</span>':''}</div></div>`}
function qzHead(extra){return qzNav(Q.sum?'sum':'q',qzPaperName(Q.paper),extra)}
// 題組首頁：左邊每份卷（⭐ 答對率），右邊這份卷的 Part（照段落分），每個都可以照順序或隨機
// 首頁：幾個 Part 一起連唱（點第一個 Part、再點最後一個）
function qzMRow(a,b,lt){const id=`R${a}-${b}`,res=lt[id];return `<div class="qz-pr sm qz-drag" data-id="${id}"><i class="qz-grip" aria-label="拖曳排順序">⠿</i><span>Part ${a+1}–${b+1} 連唱<small>${res?'做過':''}</small></span><em>${res==='ok'?'⭐ 準':res==='some'?'△ 低空飛過':res==='bad'?'✗ 不及格':''}</em><button data-q="mbeg" data-id="${id}">開始</button><button data-q="mdel" data-id="${id}" aria-label="刪掉這組">✕</button></div>`}
// 連唱題放在它那一輪的欄位下面；跨輪的放最下面一排
function qzMListCol(c,colOf){const lt=qzLatest(),ms=qzMultis().filter(([a,b])=>colOf(a)===c&&colOf(b)===c);return ms.length?`<div class="qz-msub"><h6>連唱</h6><div class="qz-mlist">${ms.map(([a,b])=>qzMRow(a,b,lt)).join('')}</div></div>`:''}
function qzMultiHtml(colOf){const sc=SCENES[key],ks=sc.steps.map((_,k)=>k).filter(k=>qzLines(k).length),sel=Q.hsel,lt=qzLatest(),ms=qzMultis().filter(([a,b])=>colOf(a)!==colOf(b));
  return `<div class="qz-multi"><h4>幾個 Part 一起連唱<small>${sel!=null?`再點最後一個 Part（從 Part ${sel+1}）`:'點第一個 Part、再點最後一個，就多一題・同一輪的會放到那一輪下面'}</small></h4>
    <div class="qz-grp">${ks.map(k=>`<button data-q="msel" data-n="${k}" class="${sel===k?'on':''}">${k+1}</button>`).join('')}</div>
    ${ms.length?`<h6 class="qz-mx">跨輪連唱</h6><div class="qz-mlist">${ms.map(([a,b])=>qzMRow(a,b,lt)).join('')}</div>`:''}</div>`}
// 連唱題：把一句一句練的時候標的記號和筆記收在一個可以打開的摺疊頁
function qzLineMk(g){const T=qzAll()[key]||{},re=new RegExp('^L'+g+'[ftjh]?$');for(const d of Object.keys(T).sort().reverse()){const D=T[d];for(const id in D)if(re.test(id)){const r=D[id];if((r.mk&&Object.keys(r.mk).length)||(r.pn&&Object.keys(r.pn).length)||r.n)return r}}return null}
function qzFoldHtml(q){const n=qzText(q).filter((_,li)=>qzLineHasMk(q.cat,qzGl(q,li))||(qzLineMk(qzGl(q,li))||{}).n).length;
  return `<div class="qz-lyt">${q.cat==='pitch'?qzExBtn(q):''}<button data-q="fold" class="qz-mkt${Q.fold?' on':''}"${n?'':' disabled'}>📌 記號＋音高${n?`（${n} 句）`:'：還沒有'}・${Q.fold?'顯示':'不顯示'}</button></div>`}
function qzHomeHtml(){const sc=SCENES[key],bank=Q.bank||(Q.bank=qzBank()),last=qzLastAll()[key],hc=Q.hc;
  const rows=Object.keys(QPAPER).filter(k=>k!=='wrong').map(k=>{const l=qzPaperList(k,'all',1);return `<button data-q="hc" data-cat="${k}" class="qz-cr${k===hc?' on':''}"><span>${QPAPER[k].n}</span><small>${qzDoneN(l)?`做過 ${qzDoneN(l)}/${l.length}`:`${l.length} 題`}</small><em>⭐ ${qzPct(l)}%</em></button>`}).join('');
  const all=qzPaperList(hc,'all'),parts=[...new Set(all.map(q=>q.s))].sort((x,y)=>x-y);
  const btns=(part,n,sm)=>n?`<button data-q="begin" data-cat="${hc}" data-part="${part}" data-ord="seq"${sm?' title="照順序"':''}>${sm?'▶':'照順序'}</button><button data-q="begin" data-cat="${hc}" data-part="${part}" data-ord="rand"${sm?' title="隨機"':''}>${sm?'🔀':'隨機'}</button>`:'';
  const wr=!!Q.wo,prow=(part,label,l,sm,fl)=>wr&&sm&&!l.length?'':`<div class="qz-pr${sm?' sm':''}"><span data-q="psum" data-part="${part}" class="qz-psum">${label}<small>${wr?`${l.length} 題要再考`:qzDoneN(l)?(sm?`${qzDoneN(l)}/${l.length}`:`做過 ${qzDoneN(l)}/${l.length}`):`${l.length} 題`}</small>${fl?`<i class="qz-pfl">${esc(fl)}</i>`:''}</span><em data-q="psum" data-part="${part}" class="qz-psum">${wr?'':`⭐ ${qzPct(l)}% `}›</em>${btns(part,l.length,sm)}</div>`;
  return `${qzNav('home','🎯 '+esc(sc.title))}${(()=>{try{const g=JSON.parse(localStorage.getItem('scene-loadlog')||'null');if(!g||g.song!==key||!g.log.length)return '';const sec=parseFloat(g.log[g.log.length-1]);if(!(sec>5))return '';return `<details class="qz-ll"><summary>⏱ 上次打開題組花了 ${Math.round(sec)} 秒（點開看慢在哪，截圖給 Claude）</summary><pre>${esc(g.log.join('\n'))}</pre></details>`}catch(e){return ''}})()}<div class="qz-h2"><span class="qz-n">選上面的卷、下面的 Part 開始考・做過＝有選「這題的結果」・⭐＝選了「準」的比例・點 ⭐ 看那份成績單</span></div>
  <div class="qz-home2"><div class="qz-crs2">${rows}</div>${last&&last.ids&&last.ids.length?`<button class="qz-cont" data-q="cont">繼續測驗<small>${esc(qzPaperName(last))}・第 ${last.i+1} / ${last.ids.length} 題</small></button>`:''}</div>
    <div class="qz-parts">${(()=>{const W=qzPaperList(hc,'all',1).filter(q=>{const r=qzLatest()[qzBase(q.id)];return r==='some'||r==='bad'}),wk=Q.wk||'all',kinds=hc==='pitch'||hc==='all'||hc==='map',KN=hc==='map'?{whole:'猜下一段',line:'🔎 歌詞猜段落'}:QKIND;
        const pool=Q.wo?W:qzPaperList(hc,'all',1);
        return `<div class="qz-wk"><button data-q="wo" data-v="0" class="${Q.wo?'':'on'}">全部題目</button><button data-q="wo" data-v="1" class="wr${Q.wo?' on':''}"${W.length?'':' disabled'}>❌ 只考錯題<small>${W.length}</small></button>${kinds?`<span class="sep"></span>${[['all','全部題型',pool.length],...Object.keys(KN).map(k=>[k,KN[k],pool.filter(q=>qzKind(q)===k).length])].map(([k,n,c])=>`<button data-q="wk" data-k="${k}" class="${k===wk?'on':''}"${c?'':' disabled'}>${n}<small>${c}</small></button>`).join('')}`:''}</div>${Q.wo?'<p class="qz-n">錯題＝最近一次選了「△」或「✗」，之後選到「✓」才會離開</p>':''}`})()}
      ${all.length?prow('all','整份',all)+(()=>{const mu=(hc==='pitch'||hc==='all')&&!Q.wo,colOf=qzColOf();return qzPartCols(parts,p=>prow(p,`<b>${p+1}</b>${esc(sc.steps[p].sec)}`,qzPaperList(hc,p),1,qzLines(p)[0]||''),mu?c=>qzMListCol(c,colOf):null)+(mu?qzMultiHtml(colOf):'')})():`<p class="qz-tip">${Q.wo?'目前沒有錯題 🎉':'這首還沒貼歌詞或還沒逐句對拍，出不了題。'}</p>`}</div>`}
// 題組首頁的 Part：照歌詞「一頁」排版分欄（每一輪一欄），排不出來就一欄
function qzTocPos(){const sc=SCENES[key];try{return typeof tocGrid==='function'&&typeof blocks!=='undefined'&&blocks.length===sc.steps.length?tocGrid():null}catch(e){return null}}
function qzColOf(){const pos=qzTocPos();return p=>pos&&pos[p]?pos[p].c:0}
function qzPartCols(parts,cell,extra){const sc=SCENES[key],colOf=qzColOf();
  const cols=[];parts.forEach(p=>{const c=colOf(p);(cols[c]=cols[c]||[]).push(p)});const cs=cols.filter(Boolean);
  return `<div class="qz-pcols" style="--n:${cs.length};grid-template-columns:repeat(${cs.length},minmax(0,1fr))">${cols.map((l,c)=>l?`<div class="qz-pcol">${sc.rounds&&sc.rounds[c]&&cs.length>1?`<h5>${esc(sc.rounds[c].t)}</h5>`:''}${l.map(cell).join('')}${extra?extra(c):''}</div>`:'').join('')}</div>`}
// 成績單上的題目名稱：標過的字直接在字上亮顏色＋箭頭（跟題目頁一樣），不另外列
function qzLabelMk(q,r){const W=qzMkOf(q),mk=Object.assign({},W.mk);Object.keys(W.kz).forEach(k=>{if(!mk[k])mk[k]='k'});const _x=0,MK=QMARKS[q.cat]||[];if(q.l==null||q.t==='s'||!Object.keys(mk).length)return esc(qzLabel(q));
  return `<span class="qz-lm">${[...(qzText(q)[0]||'')].map((ch,ci)=>{const M=MK.find(x=>x[0]===mk['0:'+ci]);return M?`<b class="${M[0]}">${esc(ch)}<i>${M[1]}</i></b>`:esc(ch)}).join('')}</span>`}
function qzSumHtml(){
  const sc=SCENES[key],pc=Q.paper.cat,C=QCAT[pc]||{sc:['過關','差一點','沒過'],res:null},rows=Q.list.map((q,j)=>({q,j,r:qzGet(q.id)})),cnt=k=>rows.filter(x=>x.r.res===k).length,todo=rows.filter(x=>!x.r.res).length;
  const words=[];rows.forEach(({q,j,r})=>q.t!=='s'&&qzMarksTxt(q,r).forEach(w=>words.push({j,w})));
  const firstBad=rows.find(x=>x.r.res&&x.r.res!=='ok'),nb=rows.filter(x=>x.r.res&&x.r.res!=='ok').length;
  const how={pitch:'只練標起來的字：先慢慢哼，再跟原唱對準那個音，最後放回整句唱。',lyr:'卡住的句子：跟原唱唱 3 遍，再遮起來自己唱。',beat:'進不準的地方：按 🔁 重複那一段，跟著拍子拍手找重音，再錄一次。',map:'想不起來的段落：打開架構表的「回想」，一段一段說出下一段。'}[pc]||'沒過的題目都進了錯題本，回首頁按「❌ 錯題本」再考一次。';
  return `${qzHead()}
  <div class="qz-score"><div><b class="ok">${cnt('ok')}</b><span>${C.sc[0]}</span></div><div><b class="some">${cnt('some')}</b><span>${C.sc[1]}</span></div><div><b class="bad">${cnt('bad')}</b><span>${C.sc[2]}</span></div><div><b>${todo}</b><span>還沒測</span></div>
    <p>${todo?`還有 ${todo} 題沒測。`:''}${firstBad?`今天的功課：第 ${firstBad.j+1} 題開始，${how}`:todo?'':'全部過關 🎉'}${rows.some(x=>x.r.hint)?'<br><small>💡＝這題今天有開提示。改天不開提示再過一次，才算真的會。</small>':''}${nb?`<br><button data-q="redo" class="go">❌ 重考這份錯的 ${nb} 題</button>`:''}</p></div>
  <div class="qz-b sum"><div><h4>每一題</h4><div class="qz-rows">${rows.map(({q,j,r})=>`<button data-q="go" data-j="${j}" class="qz-row"><i class="qd ${r.res||''}">${j+1}</i><span>${qzLabelMk(q,r)}<small>${QCAT[q.cat].n.split(' ')[0]} ${esc(qzTag(q,r))}</small></span><em>${r.res?QCAT[q.cat].res[r.res]:'還沒測'}${r.hint?' 💡':''}</em></button>`).join('')}</div></div>
    <div>${pc!=='beat'&&pc!=='map'&&!words.length?'<p class="qz-tip">還沒有標記的字。聽到不對，就點那個字，它會出現在左邊那題的卡片上。</p>':''}
    ${rows.filter(x=>x.r.n).map(({j,r})=>`<p class="qz-note"><b>${j+1}</b>${esc(r.n)}</p>`).join('')}
    <p class="qz-tip">怎麼練：${how}</p></div></div>`}
function qzChars(q,r,cls){const W=qzMkOf(q),hide=q.cat==='pitch'&&!Q.fold,mk=hide?{}:W.mk,pn=hide?{}:W.pn,kz=hide?{}:W.kz,MK=QMARKS[q.cat]||[],L=qzText(q),PN=q.cat==='pitch'?qzNotes(q):null;let pk=0;
  return L.map((ln,li)=>{const lm=q.t==='s'&&Q.fold?qzLineMk(qzGl(q,li)):null,hasP=[...ln].some((_,ci)=>pn[li+':'+ci]);return `<p data-li="${li}"${hasP?' class="pn"':''}>${L.length>1&&q.cat==='pitch'?`<b class="qz-lno${Q.lsel===li?' on':''}" data-q="lsel" data-li="${li}">${li+1}</b>`:''}${[...ln].map((ch,ci,all)=>{if(/\s/.test(ch))return ' ';const c=mk[li+':'+ci],M=MK.find(x=>x[0]===c);
    const f=q.t==='f'&&ci===all.findIndex(z=>!/\s/.test(z))||q.t==='t'&&ci>=all.length-3?' focus':'';
    const pw0=PN&&qzNorm(ch)?PN.w[pk++]:null,pw=pw0&&pn[li+':'+ci]?pw0:null;
    const z=kz[li+':'+ci];return `<span data-q="mk" data-k="${li}:${ci}"${f?' title="這題的重點（自動標的，不是記號）"':''} class="${c||(z?'k':'')}${z&&c?' kz':''}${f}">${esc(ch)}${M?`<i>${M[1]}</i>`:''}${z?'<i class="kzi">😬</i>':''}${pw?`<em class="qn">${qzNs(pw[1]).map(qzSol).join('<s>→</s>')}</em>`:''}</span>`}).join('')}${lm&&lm.n?`<small class="qz-ln">📝 ${esc(lm.n)}</small>`:''}</p>`}).join('')}
// ---------- 每題自動計時：進到題目就開始算，離開 App 會暫停；5 分鐘到提醒先跳下一題 ----------
const QZ_LIMIT=300;
// 每題計時：每次進來從 0 開始（不累計）；按了播放或錄音才開始算，只是點進來看看不算
setInterval(()=>{if(!Q)return;if(Q.home||Q.sum||!Q.list||!Q.list.length){Q.qt=null;document.getElementById('qz-tover')?.remove();return}
  if(document.hidden)return;const q=Q.list[Q.i];if(!q)return;
  if(!Q.qt||Q.qt.id!==q.id){Q.qt={id:q.id,acc:0,lim:QZ_LIMIT,warned:false,on:false};document.getElementById('qz-tover')?.remove()}
  const t=Q.qt;if(!t.on&&S&&(S.playing||S.recd))t.on=true;if(t.on)t.acc++;
  const el=document.getElementById('qz-timer'),mm=x=>Math.floor(x/60)+':'+String(x%60).padStart(2,'0');
  if(el){el.textContent=t.on?'⏱ '+mm(t.acc)+' / '+mm(t.lim):'⏱ 播放後開始計時';el.classList.toggle('idle',!t.on);el.classList.toggle('over',t.acc>=t.lim)}
  if(t.on&&t.acc>=t.lim&&!t.warned){t.warned=true;t.show=true}
  if(t.show&&!document.getElementById('qz-tover')){const box=document.getElementById('s-quiz');if(!box)return;const d=document.createElement('div');d.id='qz-tover';
    d.innerHTML=`<b>這題已經練 ${Math.round(t.acc/60)} 分鐘了</b><span>耳朵會累、越聽越分不出來。${q.cat==='beat'?'先跳下一題':'先記成沒過、跳下一題'}，它會進錯題本，明天再考。</span><div><button data-q="tskip" class="go">先跳下一題</button><button data-q="tmore">再練 2 分鐘</button></div>`;box.appendChild(d)}
},1000);
function qzRender(){
  const d=document.getElementById('studio');if(!d||!Q||!S)return;let el=document.getElementById('s-quiz');
  if(!el){el=document.createElement('div');el.id='s-quiz';d.querySelector('.s-pic').appendChild(el)}d.classList.add('quiz');
  if(Q.sim){el.innerHTML=qzSimHtml();qzPlanDraw();return}
  if(Q.home){el.innerHTML=qzHomeHtml();qzPlanDraw();return}
  if(Q.sum){el.innerHTML=qzSumHtml();return}
  const sc=SCENES[key],n=Q.list.length,q=Q.list[Q.i],C=QCAT[q.cat],r=qzGet(q.id),m=r.m||q.m,st=sc.steps[q.s],[a,b]=qzRange(q),[ra,rb]=qzRecRange(q),
    on=x=>(S.playing||Q.slow)&&Q.act===x?' on':'',recd=!!S.recd,has=qzHas(ra,rb),A=qzAllLines(),L=getLines(),nm=Object.keys(qzMkOf(q).mk).length;
  const who=`<div class="qz-st qz-who">${Q.who?`<span class="${Q.who==='我'?'me':'ref'}">▶ 正在放：${Q.who}</span>`:`<span>${q.cat==='beat'?'輪流比＝原唱開口、妳開口，聽是不是同一刻':'輪流比＝原唱一句、妳一句；聽到不對的字，在右邊點它'}</span>`}</div>`;
  const cmp=n0=>`<div class="qz-st qz-cmp"><b>${n0}</b><span>比一比</span><div class="qz-seg"><button data-q="alt" class="${on('alt')}" ${has?'':'disabled'}>${on('alt')?'⏹ 停':'輪流比'}</button><button data-q="cmp" data-c="both" class="${on('both')}" ${has?'':'disabled'}>${on('both')?'⏹ 停':'原唱＋我'}</button><button data-q="cmp" data-c="me" class="${on('me')}" ${has?'':'disabled'}>${on('me')?'⏹ 停':'只聽我'}</button><button data-q="cmp" data-c="ref" class="${on('ref')}">${on('ref')?'⏹ 停':'只聽原唱'}</button></div></div>${has&&!recd?qzClRow(q):''}${Q.who?who:''}`;
  // 右下角工具：對齊、框選（只有錄好之後才出現）
  const cutC=qzCut(q),tools=!recd&&(q.cat==='pitch'||q.cat==='beat')?`<div class="qz-tools">
    ${q.t==='s'&&!q.R?qzGrpRow(q):''}
    ${qzToneRow(q)}
    ${(q.l!=null||q.t==='s')&&q.cat==='pitch'&&!cutC?(()=>{const [ra,rb]=qzRCur(q),own=!!(qzRngAll()[key]||{})[qzRk(q)];return `<div class="qz-tr"><span class="qz-tl">${q.t==='s'?'這段範圍':'這題範圍'}</span><span class="qz-tg">開頭</span><button data-q="qrng" data-e="0" data-d="-1">◀</button><button data-q="qrng" data-e="0" data-d="1">▶</button><span class="qz-tg">結尾</span><button data-q="qrng" data-e="1" data-d="-1">◀</button><button data-q="qrng" data-e="1" data-d="1">▶</button><span class="qz-tg">${mmss(ra)}.${Math.floor(ra*10)%10}–${mmss(rb)}.${Math.floor(rb*10)%10}</span>${own?'<button data-q="qrng0" class="qz-sr">還原</button>':''}</div>`})():''}
    ${qzVolRow()}
    <div class="qz-tr"><span class="qz-tl">速度</span><div class="qz-seg qz-spd">${[-.1,-.05].map(d=>`<button data-q="spd" data-d="${d}" ${qzSpeed()+d<.299?'disabled':''}>${d}</button>`).join('')}<b class="qz-sv">${qzSpeed()===1?'原速':qzSpeed().toFixed(2)+'×'}</b>${[.05,.1].map(d=>`<button data-q="spd" data-d="${d}" ${qzSpeed()+d>1.001?'disabled':''}>+${d}</button>`).join('')}</div>${qzSpeed()<1?'<button data-q="spd" data-d="9" class="qz-sr">原速</button>':''}<button data-q="box" class="qz-boxb${Q.boxing?' on':''}">${Q.boxing?'在下面波形上拖一段…':'✂️ 框選幾個字'}</button></div>

    ${cutC?`<div class="qz-tr"><span class="qz-tl">框選範圍</span><span class="qz-tg">開頭</span><button data-q="cutn" data-e="0" data-d="-1">◀</button><button data-q="cutn" data-e="0" data-d="1">▶</button><span class="qz-tg">結尾</span><button data-q="cutn" data-e="1" data-d="-1">◀</button><button data-q="cutn" data-e="1" data-d="1">▶</button><span class="qz-tg">${cutC[0].toFixed(1)}–${cutC[1].toFixed(1)} 秒</span><button data-q="uncut">✕ 取消框選</button></div>`:''}</div>`:'';
  const recB=(n0,t)=>`<div class="qz-st"><b>${n0}</b><button data-q="rec" class="rec${recd?' on':''}">${recd?'⏹ 停止錄音':t}</button>${q.cat==='pitch'&&m!=='solo'&&!recd&&qLane('orig')?'<button data-q="recq" class="rec">🤫 到這句全靜</button>':''}${has&&!recd?'<span>✓ 錄好了</span><button data-q="del" class="qz-del">🗑 刪掉</button>':''}</div>`;
  const qzAdjRow=has&&!recd&&(q.cat==='pitch'||q.cat==='beat')?`<div class="qz-tr qz-adj"><span class="qz-tl">錄音對不齊</span><button data-act="sadj" data-d="-1">◀ 早一點</button><button data-act="sadj" data-d="1">晚一點 ▶</button></div>`:'';
  let title=q.R?`Part ${q.s0+1}–${q.s+1}`:esc(st.sec),tip='',steps='',right='';
  if(q.cat==='pitch'){
    const J=q.t==='j'&&qzAnalyze()&&qzAnalyze().jump[q.l];
    title+=q.l!=null?`<small>・${q.t?QTYPE[q.t].n:'一句'}</small>`:q.t==='s'?`<small>・${q.R?'幾段連唱':q.a?`第 ${q.a}–${q.b} 句連唱`:'整段連唱'}</small>`:'';
    tip=q.t==='j'?(J?`這句有一個大跳：${J.st>0?'往上':'往下'}跳 ${Math.abs(J.st)} 個半音。注意跳的那一下有沒有到位。想只聽跳的那幾個字，用右邊「✂️ 框選幾個字」。`:'這句有一個大跳，注意跳的那一下有沒有到位。'):q.R?'好幾個 Part 從頭連到尾唱一次：段落之間怎麼接、換氣的地方、後面有沒有累到掉音。':q.t?QTYPE[q.t].t:QMODE[m].t;
    steps=m==='mind'?`<div class="qz-st"><b>1</b><button data-q="listen" class="${on('listen')}">${on('listen')?'⏹ 停':q.l!=null?'▶ 先聽原曲這句':'▶ 先聽原曲這段'}</button></div>
      <div class="qz-st"><b>2</b><button data-q="mind" class="go${on('mind')}">${on('mind')?'⏹ 停':'▶ 開始'}（${q.l!=null?'這一句會消音':'整段會消音'}）</button></div>
      <div class="qz-st"><b>3</b><span>消音時在心裡繼續唱；聲音回來那一刻，妳還在音上嗎？對不上的字在右邊點它</span></div>`
     :q.t==='f'&&m!=='solo'?`${recB(1,'⏺ 跟伴奏錄：直接唱第一個字')}${cmp(2)}<div class="qz-st"><b>3</b><button data-q="listen" class="${on('listen')}">${on('listen')?'⏹ 停':'▶ 再聽一次原唱的開頭'}</button></div>`
     :`<div class="qz-st"><b>1</b><button data-q="listen" class="${on('listen')}">${on('listen')?'⏹ 停':q.l!=null?'▶ 先聽原曲這句':'▶ 先聽原曲這段'}</button></div>${recB(2,m==='solo'?'⏺ 錄：到這句全靜，清唱一次':`⏺ 跟伴奏${QMODE[m].v}一次`)}${cmp(3)}`;
    right=`<div class="qz-lyr${q.l!=null?' one':''}${q.t==='s'?' many':''}">${qzFoldHtml(q)}${A.length?(q.t==='s'?`<div class="qz-lp">${qzChars(q,r)}</div>`:qzChars(q,r)):`<p class="qz-tip">（這首還沒貼歌詞，就用提示：${esc(st.cue)}）</p>`}</div>
      <p class="qz-leg qz-brush" title="先選筆、再點字">${QMARKS.pitch.map(([k,i,n])=>`<button data-q="brush" data-b="${k}" class="${k}${qzBrush()===k?' on':''}">${i} ${n}</button>`).join('')}<button data-q="brush" data-b="p" class="p${qzBrush()==='p'?' on':''}">🎵 音高</button><button data-q="brush" data-b="e" class="e${qzBrush()==='e'?' on':''}">⌫ 擦掉</button>${nm?`　・已標 ${nm} 個字`:''}</p>`;
  }else if(q.cat==='exam'){
    const pv=q.l>0?A[q.l-1]:'';title+='<small>・記號筆試</small>';tip='不用唱：憑記憶把這句標過的記號（再高、再低、穩定、轉音、咬字、注意）和音高數字填回去，再對答案。';
    steps=`<div class="qz-st"><b>1</b><button data-q="exam" class="go">✍️ 開始筆試</button></div><div class="qz-st"><b>2</b><span>對完答案會自動記下這題的結果；想改記號就回音準題去改</span></div>`;
    right=`${pv?`<p class="qz-prev">上一句：${esc(pv)}</p>`:''}<div class="qz-lyr one"><p>${esc(A[q.l]||'')}</p></div>`;
    if(Q.exAuto!==q.id){Q.exAuto=q.id;setTimeout(()=>{if(Q&&!Q.home&&!Q.sum&&Q.list[Q.i]===q&&!Q.ex)qzExOpen(q)},150)}
  }else if(q.cat==='lyr'){
    const pv=q.l>0?A[q.l-1]:'',len=[...A[q.l]].filter(c=>!/\s/.test(c)).length;
    title+='<small>・歌詞填空</small>';tip='詞遮起來了。伴奏從上一句開始放，輪到這句時，不看詞唱出來。唱完再對答案，卡住或唱錯的字點起來。';
    steps=`<div class="qz-st qz-1l"><b>1</b><button data-q="lplay" class="go${on('lplay')}">${on('lplay')?'⏹ 停':'▶ 全程伴奏'}</button><button data-q="lplayv" class="${on('lplayv')}">${on('lplayv')?'⏹ 停':'🎤 前句有人聲'}</button><button data-q="lplayq" class="${on('lplayq')}">${on('lplayq')?'⏹ 停':'🤫 到這句全靜'}</button></div>
      ${(()=>{const v=qzSwOff(q.l);return `<div class="qz-tr"><span class="qz-tl">人聲關掉</span><button data-q="qsw" data-d="-1">◀ 早一點</button><span class="qz-tg">${v?(v<0?'早 ':'晚 ')+Math.abs(v).toFixed(1)+' 秒':'自動'}</span><button data-q="qsw" data-d="1">晚一點 ▶</button>${v?'<button data-q="qsw" data-d="0">還原</button>':''}<span class="qz-tg">🎤🤫 那兩顆還聽得到換氣聲，就按早一點（每下 0.1 秒）</span></div>`})()}
      <div class="qz-st"><b>2</b><button data-q="rev" class="${Q.rev?'on':''}">${Q.rev?'🙈 再遮起來':'👀 對答案'}</button><button data-q="listen" class="${on('listen')}">${on('listen')?'⏹ 停':'▶ 聽原唱這句'}</button></div>
      <div class="qz-st"><b>3</b><span>卡住、唱錯的字，在右邊點它</span></div>`;
    const pmN=Object.keys(qzMkOf(q,'pitch').mk).length+Object.keys(qzMkOf(q,'pitch').kz).length;
    right=`${pv?`<p class="qz-prev">上一句：${esc(pv)}</p>`:'<p class="qz-prev">這是第一句</p>'}<div class="qz-lyt">${qzExBtn(q)}<button data-q="lyrpm" class="qz-mkt${Q.lyrPm?' on':''}"${pmN?'':' disabled'}>📌 音準記號${pmN?`（${pmN} 個字）`:'：還沒有'}・${Q.lyrPm?'顯示':'不顯示'}</button></div>${Q.rev&&Q.lyrPm?qzPmView(q):''}<div class="qz-lyr one">${Q.rev||nm?qzChars(q,r):`<p class="qz-blank">${'＿'.repeat(len)}<small>${len} 個字</small></p>`}</div>
      ${Q.rev||nm?`<p class="qz-leg">點字標記：<span class="x">✗ 卡住／唱錯</span> → 取消${nm?`　・已標 ${nm} 個字`:''}</p>`:''}`;
  }else if(q.cat==='beat'){
    const pv=q.l>0?A[q.l-1]:'';title+='<small>・自己進來</small>';tip='伴奏會從這句前幾秒開始放，妳要在對的那一拍自己開口。錄完用「輪流比」聽原唱和妳是不是同一刻開口。';
    steps=`${recB(1,'⏺ 跟伴奏錄：自己準時進來')}${cmp(2)}<div class="qz-st"><b>3</b><button data-q="listen" class="${on('listen')}">${on('listen')?'⏹ 停':'▶ 聽原唱怎麼進'}</button></div>`;
    right=`${pv?`<p class="qz-prev">上一句：${esc(pv)}</p>`:''}<div class="qz-lyr one"><p class="qz-entry"><b>${esc([...A[q.l]][0]||'')}</b>${esc([...A[q.l]].slice(1).join(''))}</p></div><p class="qz-leg">第一個字要準時：慢半拍、搶太早都算沒過。</p>`;
  }else if(q.cat==='map'&&q.w){
    const M=qzMc(q),done=!!M.done,O=qzNcOpts(q),A=qzNcAns(q),line=qzAllLines()[q.l]||'';title='這句在哪一段？';tip='看這句歌詞，選它在第幾段、什麼段落、對應物、感覺字。每一排都可以複選：這句出現在好幾段時，每一段的都要選到。';
    steps=`<div class="qz-st"><b>1</b><span>看右邊這句歌詞，先不要聽</span></div>
      <div class="qz-st"><b>2</b><span>在右邊選：第幾段、段落、對應物、感覺字</span></div>
      <div class="qz-st"><b>3</b>${done?'<button data-q="mcre">↺ 重新作答</button>':'<button data-q="mcchk" class="go">👀 對答案</button>'}<button data-q="listen" class="${on('listen')}">${on('listen')?'⏹ 停':'▶ 聽這句'}</button></div>`;
    const okOf=(k,v)=>k==='part'?A.part.includes(+v):k==='spot'?A.spotAny.has(v):A[k].has(v);
    const row=(k,lab,list,multi,lb)=>list.length?`<div class="mr"><span class="ml">${lab}</span><span class="mo">${list.map(v=>{const pick=multi?M[k].includes(String(v)):M[k]===String(v),right=okOf(k,v);const rs=right;const st=done?(rs?' ok':pick?' bad':''):(pick?' on':'');return `<button data-q="mc" data-k="${k}" data-v="${esc(String(v))}" class="${st}${done&&pick?' pk':''}">${lb?lb(v):esc(String(v))}</button>`}).join('')}</span></div>`:'';
    right=`<div class="qz-lyr one"><p class="qz-ncl">「${esc(line)}」</p></div>
      <div class="qz-mc">${row('part','第幾段<small>可複選</small>',O.part,1,v=>`${v+1}`)}${row('sec','段落<small>可複選</small>',O.sec,1)}${row('spot','對應物<small>可複選</small>',O.spot,1)}${row('word','感覺字<small>可複選</small>',O.word,1)}
      ${done?`<p class="mres ${M.err?M.err>1?'bad':'mid':'ok'}">${M.err?`錯 ${M.err} 排，綠色是正確答案`:'✓ 全對！'}　<small>出現在 ${A.part.map(k=>`第 ${k+1} 段（${esc(sc.steps[k].sec)}・${esc(sc.steps[k].word)}）`).join('、')}</small></p>`:''}</div>`;
  }else{
    const sts=sc.steps,prev=sts.slice(0,q.s);title=`第 ${q.s+1} 段是？`;tip=(q.s?'聽上一段的結尾，':'聽前奏，')+'想下一段是什麼，在右邊四排各選一個（對應物可以選好幾個），再按對答案。';
    const M=qzMc(q),done=!!M.done;
    steps=`<div class="qz-st"><b>1</b><button data-q="mprev" class="go${on('mprev')}">${on('mprev')?'⏹ 停':q.s?'▶ 聽上一段的結尾':'▶ 聽前奏'}</button></div>
      <div class="qz-st"><b>2</b><span>在右邊選：段落、對應物、感覺字、第一句</span></div>
      <div class="qz-st"><b>3</b>${done?'<button data-q="mcre">↺ 重新作答</button>':'<button data-q="mcchk" class="go">👀 對答案</button>'}<button data-q="mplay" class="${on('mplay')}">${on('mplay')?'⏹ 停':'▶ 聽這段開頭'}</button></div>`;
    const O=qzMcOpts(q),ans=qzMcAns(q),row=(k,lab,list,multi)=>list.length?`<div class="mr"><span class="ml">${lab}</span><span class="mo">${list.map(v=>{const pick=multi?M[k].includes(v):M[k]===v,right=multi?ans[k].includes(v):ans[k]===v;const st=done?(right?' ok':pick?' bad':''):(pick?' on':'');return `<button data-q="mc" data-k="${k}" data-v="${esc(v)}" class="${k==='line'?'ln':''}${st}${done&&pick?' pk':''}">${esc(v)}</button>`}).join('')}</span></div>`:'';
    right=`<div class="qz-chain">${prev.slice(-4).map((x,i)=>`<span>${q.s-Math.min(4,prev.length)+i+1}・${esc(x.sec)}</span>`).join('<i>→</i>')}${prev.length?'<i>→</i>':''}<span class="cur">？</span></div>
      <div class="qz-mc">${row('sec','段落',O.sec)}${row('spot','對應物<small>可複選</small>',O.spot,1)}${row('word','感覺字',O.word)}${row('line','第一句',O.line)}
      ${done?`<p class="mres ${M.err?M.err>1?'bad':'mid':'ok'}">${M.err?`錯 ${M.err} 個，綠色是正確答案`:'✓ 全對！'}　<small>${esc(sts[q.s].word)}・${esc(sts[q.s].cue)}</small></p><div class="mly">${qzLines(q.s).map(x=>`<p>${esc(x)}</p>`).join('')}</div>`:''}</div>`;
  }
  el.innerHTML=`<div class="qz-hush">🤫 在心裡繼續唱…</div>${qzHead(q.cat==='pitch'?`<span class="qz-modes">${Object.keys(QMODE).map(k=>`<button data-q="mode" data-m="${k}" class="${k===m?'on':''}">${QMODE[k].n}</button>`).join('')}</span>`:'')}
  <div class="qz-b"><div class="qz-steps">${qzH2()}<div class="qz-t">${Q.paper&&(Q.paper.cat==='all'||Q.paper.cat==='wrong')?`<span class="qz-catb">${C.n}</span>`:''}<span class="qz-sec">${title}</span><span class="qz-time">${mmss(a)}–${mmss(b)}</span><span id="qz-timer" class="qz-timer"></span><p class="qz-tip">${tip}</p></div>${steps}
      <div class="qz-res"><span>這題的結果<small>過關＝${C.pass}</small></span>${Object.keys(C.res).map(k=>`<button data-q="res" data-v="${k}" class="${k}${r.res===k?' on':''}">${C.res[k]}</button>`).join('')}</div>${qzLresRow(q)}
      <div class="qz-nav"><button data-q="go" data-j="${Q.i-1}" ${Q.i?'':'disabled'}>← 上一題</button><input class="qz-in" data-q="note" placeholder="筆記：例如「人海」的海掉下來" value="${esc(r.n||'')}">${Q.i<n-1?`<button data-q="go" data-j="${Q.i+1}" class="go">下一題 →</button>`:'<button data-q="sum" class="go">看成績單 →</button>'}</div>${qzAdjRow}</div>
    <div class="qz-r">${right}${tools}</div></div><div class="qz-tipbar"${Q.tip?'':' hidden'}>${esc(Q.tip||'')}</div>`;
  qzCutLyr(q,qzCut(q));qzFitLyr();qzWatch(el);
  Q.k=-2;
}
app.addEventListener('click',e=>{
  const t=e.target.closest('#studio [data-q]');if(!t||!S)return;const a=t.dataset.q;
  if(a==='open'){Q?qzClose():qzOpen();return}
  if(!Q||a==='note')return;const q=Q.list[Q.i];
  if(a==='x'){qzClose();return}
  if(a==='tabsim'){if(S.recd)return;sStop();Q.sim=true;qzRender();return}
  if(a==='simg'){const g=+t.dataset.g;qzSimStop();Q.simLi=null;Q.simMsg='';Q.simUndo=null;Q.simG=g<0?null:g;Q.sim=true;qzRender();return}
  if(a==='simplay'){const s0=+t.dataset.s,act='sim'+s0;if(Q.act===act&&(S.playing||Q.slow)){qzSimStop();qzRender();return}qzSimStop();qzSimPlay(s0,act);qzRender();return}
  if(a==='simtone'){const tk=qzPartTok(+t.dataset.s),N=qzNotes(qzQ('L'+lineOff(+t.dataset.s)))||{},bt=60/((QNOTES[key]||{}).bpm||75),Ls=[];tk.forEach(c=>{if(!c.n)return;const ns=qzNs(c.n);ns.forEach(n=>Ls.push([n,Math.max(.15,(c.b||.5)*bt/ns.length)]))});qzSimStop();qzTone(Ls,(QNOTES[key]||{}).base||60);qzHint('🎹 '+tk.map(c=>c.ch).join(''));return}
  if(a==='simgo'){qzSimStop();Q.sim=false;qzBegin('pitch','all','seq',['P'+t.dataset.s],0);return}
  if(a==='simalt'){const g=(Q.simGs||[])[Q.simG];if(!g)return;clearTimeout(Q.simT);if(Q.act==='simmix')qzSimStop();qzSeq('simalt',g.filter(x=>Q.simLi==null||qzLines(x.s)[Q.simLi]!=null).map(x=>({ids:qzOrig(),r:qzSimRng(x.s),who:`Part ${x.s+1}`})));return}
  if(a==='simmix'){if(Q.act==='simmix'){qzSimStop();qzRender();return}const g=(Q.simGs||[])[Q.simG];if(!g)return;qzSimMix(g.filter(x=>Q.simLi==null||qzLines(x.s)[Q.simLi]!=null));return}
  if(a==='simcp'){const f=+t.dataset.f,to=+t.dataset.s,{c}=qzW('pitch');Q.simUndo=JSON.stringify({mk:c.mk,pn:c.pn,kz:c.kz});const n=qzSimCopy(f,to);Q.simMsg=n?`把 Part ${f+1} 的 ${n} 個字的記號套到 Part ${to+1}（原本有的不會被蓋掉）`:`Part ${f+1} 沒有可以套的記號`;if(!n)Q.simUndo=null;qzRender();return}
  if(a==='simundo'){if(!Q.simUndo)return;const {A,c}=qzW('pitch'),o=JSON.parse(Q.simUndo);c.mk=o.mk;c.pn=o.pn;c.kz=o.kz;qzLS(QWK,JSON.stringify(A));Q.simUndo=null;Q.simMsg='';Q.bank=null;qzRender();return}
  if(a==='simln'){const li=+t.dataset.li;qzSimStop();Q.simLi=li<0||Q.simLi===li?null:li;qzRender();return}
  if(a==='plan'){qzPlanToggle();return}
  if(a==='home'||a==='tabq'||a==='tabs'){if(Q.sim)qzSimStop();Q.sim=false}
  if(a==='home'){if(S.recd)return;Q.seq=null;sStop();Q.home=true;Q.bank=null;qzRender();return}
  if(a==='hc'){Q.hc=t.dataset.cat;if(Q.hc!=='pitch'&&Q.hc!=='all')Q.wk='all';qzLS('scene-pquiz-hc',Q.hc);qzRender();return}
  if(a==='psum'){const hc=Q.hc||'pitch',part=t.dataset.part,list=qzPaperList(hc,part);if(!list.length)return;Q.paper={cat:hc,part,ord:'seq'};Q.list=list;Q.i=0;Q.home=false;Q.sum=true;Q.act='';sStop();qzRender();return}
  if(a==='begin'){Q.bank=null;qzBegin(t.dataset.cat,t.dataset.part,t.dataset.ord);return}
  if(a==='cont'){const l=qzLastAll()[key];if(l)qzBegin(l.cat,l.part,l.ord,l.ids,l.i);return}
  if(a==='redo'){const ids=Q.list.filter(x=>{const r=qzGet(x.id).res;return r&&r!=='ok'}).map(x=>x.id);if(ids.length)qzBegin('wrong','all','seq',ids,0);return}
  if(a==='lsel'){if(S.recd)return;const li=+t.dataset.li;if(Q.lsel==null){Q.lsel=li;Q.lpick={id:q.id,li};qzRender();qzHint(`從第 ${li+1} 句：再點最後一句的號碼（同一句再點一次＝只練這句）`);return}
    const x=Math.min(Q.lsel,li),y=Math.max(Q.lsel,li);Q.lsel=null;Q.lpick=x===y?{id:q.id,li:x}:null;const A=qzLineSpan(q,x),B=qzLineSpan(q,y);if(!A||!B){qzRender();return}
    sStop();Q.act='';Q.cut=[Math.max(0,A[0]-.15),B[1]];Q.cutQ=q.id;Q.boxing=false;qzCutGo();return}
  if(a==='exam'){qzExOpen(q);return}
  if(a==='lyrpm'){Q.lyrPm=!Q.lyrPm;if(Q.lyrPm&&!Q.rev)qzHint('按「👀 對答案」之後才會顯示');qzRender();return}
  if(a==='wk'){Q.wk=t.dataset.k;qzRender();return}
  if(a==='wo'){Q.wo=t.dataset.v==='1';qzLS('scene-pquiz-wo',Q.wo?'1':'');qzRender();return}
  if(a==='songs'){sStop();location.href='../#songs';return}
  if(a==='fold'){Q.fold=!Q.fold;qzRender();return}
  if(a==='msel'){const k=+t.dataset.n;if(Q.hsel==null){Q.hsel=k;qzRender();return}
    const x=Math.min(Q.hsel,k),y=Math.max(Q.hsel,k);Q.hsel=null;if(x===y){qzHint('至少兩個 Part：點第一個、再點最後一個');qzRender();return}
    qzGrpSave('R',l=>l.some(g=>g[0]===x&&g[1]===y)?l:l.concat([[x,y]]));Q.bank=null;qzRender();qzHint(`多了一題：Part ${x+1}–${y+1} 連唱`);return}
  if(a==='mbeg'){qzBegin('pitch','all','seq',[t.dataset.id],0);return}
  if(a==='mmv'){const nq=qzQ(t.dataset.id);if(!nq)return;const d=+t.dataset.d;qzGrpSave('R',l=>{const i=l.findIndex(g=>g[0]===nq.s0&&g[1]===nq.s),j=i+d;if(i<0||j<0||j>=l.length)return l;const m=l.slice();[m[i],m[j]]=[m[j],m[i]];return m});Q.bank=null;qzRender();return}
  if(a==='mdel'){const nq=qzQ(t.dataset.id);if(!nq)return;qzGrpSave('R',l=>l.filter(g=>!(g[0]===nq.s0&&g[1]===nq.s)));Q.bank=null;qzRender();return}
  if(a==='grp'){if(S.recd)return;const k=+t.dataset.n;if(!Q.gsel){Q.gsel=k;qzRender();return}
    const x=Math.min(Q.gsel,k),y=Math.max(Q.gsel,k),n=qzLines(q.s).length;Q.gsel=0;
    if(x===y){qzHint('一組至少兩句：點第一句、再點最後一句');qzRender();return}
    if(x===1&&y===n){qzGoId('P'+q.s);return}
    qzGrpSave(q.s,l=>l.some(g=>g[0]===x&&g[1]===y)?l:l.concat([[x,y]]));Q.bank=null;qzGoId(`P${q.s}.${x}-${y}`);qzHint(`多了一題：第 ${x}–${y} 句連唱`);return}
  if(a==='grpgo'){if(S.recd)return;Q.gsel=0;qzGoId(t.dataset.id);return}
  if(a==='grpdel'){if(S.recd)return;const nq=qzQ(t.dataset.id);if(!nq||!nq.a)return;qzGrpSave(nq.s,l=>l.filter(g=>!(g[0]===nq.a&&g[1]===nq.b)));Q.bank=null;
    const cur=Q.list[Q.i]&&Q.list[Q.i].id===nq.id,j=Q.list.findIndex(x=>x.id===nq.id);if(j>=0){Q.list.splice(j,1);if(j<Q.i)Q.i--}
    if(cur)qzGoId('P'+nq.s);else{qzSaveLast();qzRender()}return}
  if(a==='tabq'){if(S.recd)return;if(Q.list&&Q.list.length){Q.home=false;Q.sum=false;qzFocus();qzRender()}else{const l=qzLastAll()[key];if(l&&l.ids)qzBegin(l.cat,l.part,l.ord,l.ids,l.i)}return}
  if(a==='tabs'){if(S.recd)return;if(!(Q.list&&Q.list.length)){const l=qzLastAll()[key];if(!(l&&l.ids))return;qzBegin(l.cat,l.part,l.ord,l.ids,l.i)}Q.seq=null;sStop();Q.home=false;Q.sum=true;qzRender();return}
  if(a==='sum'){if(S.recd)return;Q.seq=null;sStop();Q.sum=true;qzRender();return}
  if(a==='back'){Q.sum=false;if(Q.list.length)qzFocus();qzRender();return}
  if(Q.home)return;
  if(a==='go'){const cq=!Q.sum&&Q.list[Q.i],miss=cq&&!qzGet(cq.id).res&&+t.dataset.j>Q.i;qzGo(+t.dataset.j);if(miss)qzHint(`上一題還沒選「這題的結果」，進度和 ⭐ 不會算到它；可以按「← 上一題」回去選`);return}
  if(!q)return;
  if(a==='mode'){if(S.recd)return;sStop();qzSet(q.id,{m:t.dataset.m});Q.act='';qzRender()}
  else if(a==='listen'){const c=qzCut(q);if(c){const run=()=>qzPlay('listen',qzOrig(),c[0]-.05,c[1]+.05);run();if(Q.act)Q.lastRun=run;return}const [x,y]=q.cat==='beat'?qzRange(q):qzRecRange(q);qzPlay('listen',q.cat==='lyr'?[qzRef()]:qzOrig(),q.cat==='beat'?x-2:x-1.5,y+.4)}
  else if(a==='mind')qzMind(q);
  else if(a==='clean'){const k=qzTakeOf(q);if(!k||Q.cleaning)return;Q.cleaning=1;sStop();qzRender();setTimeout(async()=>{let ok=false;try{ok=await qzClean(k)}catch(e){console.log(e)}Q.cleaning=0;if(ok&&!qzUseCl())await qzClSwap(true);qzRender();qzHint(ok?'好了：現在「只聽我」放的是去伴奏版，按「原始錄音」可以切回來比':'這次去不掉，告訴我')},50)}
  else if(a==='clsw'){qzClSwap(t.dataset.v==='1')}
  else if(a==='jp'){qzJp()}
  else if(a==='cmpinst'){try{localStorage.setItem('scene-pquiz-cmpinst',qzCmpInst()?'0':'1')}catch(e){}const fn=Q.lastRun;sStop();Q.act='';Q.seq=null;qzRender();if(fn){fn();Q.lastRun=fn}}
  else if(a==='alt'){qzAlt(q);if(Q.act)Q.lastRun=()=>qzAlt(q)}/* 輪流比一直循環，按「⏹ 停」才停 */
  else if(a==='cmp'){const c=t.dataset.c,run=()=>{const [x,y]=qzCut(q)||(q.cat==='pitch'?qzRecRange(q):qzRange(q)),k=qzCut(q)?.05:.5;qzPlay(c,qzCI(c==='both'?[qzRef(),'me']:c==='ref'?[qzRef()]:['me']),x-k,y+(qzCut(q)?.05:.3))};run();if(qzCut(q)&&Q.act)Q.lastRun=run}
  else if(a==='box'){sStop();Q.seq=null;Q.act='';Q.boxing=!Q.boxing;qzRender();if(Q.boxing)qzHint('在下面的波形上，手指從要重複的第一個字拖到最後一個字')}
  else if(a==='topen'){Q.toneOpen=q.id;qzSet(q.id,{hint:1});qzRender();qzHint('點字聽那個音；對準了就收起來，回去跟原唱比')}
  else if(a==='tclose'){Q.toneOpen=null;Q.toneBad=false;qzSlowStop();Q.act='';qzRender()}
  else if(a==='tmix'){qzMix(q);qzHint('鋼琴音疊在原唱上：哪個字聽起來打架，按「標怪」再點那個字')}
  else if(a==='tbad'){Q.toneBad=!Q.toneBad;qzRender()}
  else if(a==='tone'){const N=qzNotes(q);if(!N)return;const w=+t.dataset.w;let sel=qzToneSel(N).slice();
    if(w===-2){Q.toneSel=null;qzRender();return}
    if(w>=0&&Q.toneBad){const A=qzBadAll(),B=A[key]=A[key]||{},g=N.i0+w;if(B[g])delete B[g];else B[g]=N.w[w][0]+' '+N.w[w][1];qzLS('scene-tonebad',JSON.stringify(A));qzRender();qzHint(B[g]?`「${N.w[w][0]}」標成怪：截圖給 Claude，我再對一次簡譜`:'取消標記');return}
    if(w>=0){sel=sel.includes(w)?sel.filter(x=>x!==w):sel.concat(w).sort((x,y)=>x-y);Q.toneSel={k:N.k,i:sel}}
    const ws=w>=0?[N.w[w]]:(sel.length?sel.map(i=>N.w[i]):N.w),bt=60/(N.bpm||75),Ls=[];
    ws.forEach(([ch,ns,b])=>{const a=qzNs(ns),d=Math.max(w>=0?.35:.15,(b||.5)*bt/a.length);a.forEach(n=>Ls.push([n,Math.min(d,w>=0?1.2:1.6)]))});
    Q.act='';Q.lastRun=null;qzTone(Ls,N.base);qzRender();qzHint(ws.map(x=>x[0]+' '+qzNs(x[1]).map(qzSol).join('→')).join('　'))}
  else if(a==='spd'){const fn=Q.lastRun,v=+t.dataset.d===9?1:Math.max(.3,Math.min(1,Math.round((qzSpeed()+ +t.dataset.d)*100)/100));qzSlowStop();sStop();Q.act='';Q.seq=null;Q.lastRun=null;qzLS('scene-pquiz-speed',String(v));qzRender();qzHint(v<1?`速度 ${v.toFixed(2)} 倍（音高不變）`:'回到原速');if(fn){fn();if(Q.act)Q.lastRun=fn}}
  else if(a==='cutn'){const c=qzCut(q);if(!c)return;const e2=+t.dataset.e,d=+t.dataset.d*.1,n=c.slice();n[e2]=Math.max(0,Math.min(S.dur,n[e2]+d));if(n[1]-n[0]<.15)return;Q.cut=n;sDraw();qzRender()}
  else if(a==='lpx'){Q.lpick=null;Q.lsel=null;qzRender()}
  else if(a==='uncut'){Q.cut=null;Q.lastRun=null;sStop();Q.act='';sDraw();qzRender()}
  else if(a==='rec')qzRec(q);
  else if(a==='recq')qzRec(q,true);
  else if(a==='del'){const [x,y]=qzCut(q)||qzRecRange(q),k=takes.find(t=>t.id===S.selTake)||takes.slice().sort((u,v)=>v.at-u.at).find(k=>k.start<y&&k.end>x);if(!k||!confirm('刪掉這題最新的這次錄音？'))return;sStop();tkUndo.push({t:'del',k});takes=takes.filter(t=>t!==k);if(S.selTake===k.id)S.selTake=null;S.bufs.delete(k.id);saveTakes();qzSet(q.id,{rec:0});sDraw();qzRender();qzHint('刪掉了，按紅色的鍵再錄一次')}
  else if(a==='lplayv'||a==='lplayq'){const was=Q.act===a&&S.playing;qzPlayV(q,was,a)}
  else if(a==='qsw'){const A=qzSwAll(),B=A[key]=A[key]||{},d=+t.dataset.d,v=d?Math.round(((B[q.l]||0)+d*.1)*10)/10:0;if(v)B[q.l]=v;else delete B[q.l];qzLS('scene-qsw',JSON.stringify(A));const la=Q.act==='lplayq'?'lplayq':'lplayv';sStop();Q.act='';qzFocus();qzPlayV(q,false,la);qzHint(v?`人聲提早 ${(-v).toFixed(1)} 秒關掉`.replace('提早 -','晚 '):'回到自動的切換點');return}
  else if(a==='lplay'){const [x,y]=qzLineRange(q.l),pv=getLines()[q.l-1],from=pv!=null&&pv<x&&x-pv<12?pv-.3:x-4;qzPlay('lplay',[qzBack()],from,y+.5)}
  else if(a==='rev'){Q.rev=!Q.rev;qzRender()}
  else if(a==='mc'){const M=qzMc(q);if(M.done)return;const k=t.dataset.k,v=t.dataset.v;if(k==='spot'||k==='part'||(q.w&&(k==='sec'||k==='word'))){M[k]=M[k].includes(v)?M[k].filter(x=>x!==v):M[k].concat(v)}else M[k]=M[k]===v?'':v;qzRender()}
  else if(a==='mcchk'){const M=qzMc(q);if(!M.sec.length&&!M.spot.length&&!M.word.length&&!M.line&&!M.part.length){qzHint('先在右邊選答案');return}qzMcCheck(q);qzRender()}
  else if(a==='mcre'){Q.mc=null;qzSet(q.id,{res:null});qzRender()}
  else if(a==='mprev'){const [x]=secRange(q.s);qzPlay('mprev',qzOrig(),q.s?x-6:0,x+.05)}
  else if(a==='mplay'){const [x,y]=secRange(q.s);qzPlay('mplay',qzOrig(),x-.3,Math.min(y,x+8))}
  else if(a==='brush'){qzLS('scene-qbrush',t.dataset.b);document.querySelectorAll('#s-quiz [data-q=brush]').forEach(b=>b.classList.toggle('on',b.dataset.b===t.dataset.b));return}
  else if(a==='mk'&&q.cat==='pitch'&&(qzBrush()==='p'||qzBrush()==='e')&&(qzBrush()==='p'||qzMkOf(q).pn[t.dataset.k])){const k=t.dataset.k;
    if(qzBrush()==='p'&&!qzNotes(q)){qzHint('這句還沒有簡譜音可以顯示');return}Q.fold=true;
    qzMkPut(q,k,(c,gk)=>{if(qzBrush()==='e'){delete c.pn[gk];delete c.mk[gk];delete c.kz[gk]}else if(c.pn[gk])delete c.pn[gk];else c.pn[gk]=1});if(qzBrush()==='p')qzSet(q.id,{hint:1});qzRender();return}
  else if(a==='mk'&&qzBrush()==='k'&&QMARKS[q.cat]){qzMkPut(q,t.dataset.k,(c,gk)=>{if(c.kz[gk])delete c.kz[gk];else c.kz[gk]=1});Q.fold=true;qzRender();return}
  else if(a==='mk'){const MK=QMARKS[q.cat];if(!MK)return;const mk=qzMkOf(q).mk,k=t.dataset.k,o=['',...MK.map(x=>x[0])],br=MK.length>1?qzBrush():'',nx=br==='e'?'':br?(mk[k]===br?'':br):o[(o.indexOf(mk[k]||'')+1)%o.length];qzMkPut(q,k,(c,gk)=>{if(nx)c.mk[gk]=nx;else delete c.mk[gk];if(br==='e')delete c.kz[gk]});if(br==='e'){qzRender();return}if(q.cat==='pitch'&&!Q.fold){Q.fold=true;qzRender();return}
    const M=MK.find(x=>x[0]===nx);t.className=(nx||'')+(t.classList.contains('focus')?' focus':'');const i=t.querySelector('i');if(i)i.remove();if(M)t.insertAdjacentHTML('beforeend',`<i>${M[1]}</i>`);
    const lg=document.querySelector('#s-quiz .qz-leg');if(lg){const W2=qzMkOf(q),n=new Set([...Object.keys(W2.mk),...Object.keys(W2.kz)]).size;lg.lastChild.nodeType===3&&/已標/.test(lg.lastChild.textContent)&&lg.lastChild.remove();if(n)lg.insertAdjacentText('beforeend',`　・已標 ${n} 個字`)}}
  else if(a==='tskip'){document.getElementById('qz-tover')?.remove();if(S.recd)return;const C=QCAT[q.cat]||{};if(Q.qt)Q.qt.show=false;const bad=q.cat==='beat'?null:'bad';if(bad&&!qzGet(q.id).res)qzSet(q.id,{res:bad});if(Q.i<Q.list.length-1)qzGo(Q.i+1);else{Q.sum=true;sStop();qzRender()}return}
  else if(a==='tmore'){document.getElementById('qz-tover')?.remove();if(Q.qt){Q.qt.lim=Q.qt.acc+120;Q.qt.warned=false;Q.qt.show=false}return}
  else if(a==='qrng'){const A=qzRngAll(),B=A[key]=A[key]||{},rk=qzRk(q),r=(B[rk]||(q.t==='f'?qzRecRange(q):qzRAuto(q))).slice(),e=+t.dataset.e;r[e]=Math.round((r[e]+ +t.dataset.d*.2)*100)/100;if(r[1]-r[0]<.5)return;B[rk]=r;qzLS('scene-qrng',JSON.stringify(A));qzSlowStop();sStop();Q.act='';qzFocus();qzRender();qzHint(`範圍改成 ${r[0].toFixed(1)}–${r[1].toFixed(1)} 秒（每按一下 0.2 秒），先聽原曲、錄音、比一比都會照這個`);return}
  else if(a==='qrng0'){const A=qzRngAll();if(A[key])delete A[key][qzRk(q)];qzLS('scene-qrng',JSON.stringify(A));qzFocus();qzRender();return}
  else if(a==='lres'){const P=Q.lpick;if(!P||P.id!==q.id)return;const g=qzGl(q,P.li),cur=qzLatest()['L'+g]||null,v=cur===t.dataset.v?null:t.dataset.v;qzLresSet(g,v);qzRender();qzHint(`第 ${P.li+1} 句的單句結果${v?'改成 '+QCAT.pitch.res[v]:'清掉了'}（單句那題和「只考錯題」都會跟著變）`)}
  else if(a==='res'){const v=t.dataset.v;qzSet(q.id,{res:qzGet(q.id).res===v?null:v});qzRender()}
},true);
app.addEventListener('input',e=>{const t=e.target;if(Q&&t.dataset.act==='svol'&&t.closest('.qz-vl')){const i=t.parentNode.querySelector('i');if(i)i.textContent=Math.round(t.value*100)+'%'}});
app.addEventListener('input',e=>{const t=e.target;if(!Q||t.dataset.q!=='note'||!Q.list[Q.i])return;qzSet(Q.list[Q.i].id,{n:t.value})});
(()=>{const s=document.createElement('style');s.textContent=`
#studio.quiz{grid-template-rows:auto minmax(0,1fr) auto minmax(76px,14vh) 0 0}#qz-tdel{position:fixed;right:20px;z-index:60;padding:6px 12px;border-radius:999px;border:1px solid rgba(255,138,128,.6);background:rgba(40,20,18,.92);color:#ffb3ab;font-size:14px}#qz-tdel[hidden]{display:none}#qz-undo{display:inline-flex;align-items:center;gap:6px;position:fixed;right:20px;z-index:60;padding:6px 12px;border-radius:999px;border:1px solid rgba(242,194,123,.6);background:rgba(40,30,18,.92);color:#f2c27b;font-size:14px}#qz-undo[hidden]{display:none}#studio.quiz>.s-take,#studio.quiz>.s-bot{display:none}#studio.quiz .s-lane:not(.me):not([data-l=vocal]){display:none}#studio.quiz .s-pic{margin-bottom:12px}
.qz-tw{align-items:flex-start}.qz-chips{display:flex;flex-wrap:wrap;gap:5px;flex:1}.qz-nt.bad{background:rgba(232,90,80,.35)!important;border-color:#e8806f!important}.qz-nt.on{background:rgba(242,194,123,.25)!important;border-color:#e8c27a!important}.qz-nt{display:inline-flex;flex-direction:column;align-items:center;line-height:1.1;padding:4px 10px!important}.qz-nt b{font-size:16px}.qz-nt small{font-size:14px;opacity:.85;font-weight:600}.qz-psum{cursor:pointer}.qz-psum:hover{color:#f2c27b}.qz-rw{display:flex;flex-wrap:wrap;gap:5px;margin-top:5px}.qz-rw b{font-weight:500;font-size:16px;padding:1px 7px;border-radius:7px;background:rgba(255,255,255,.06)}.qz-rw b i{font-style:normal;font-size:12px;margin-left:2px}.qz-rw .u{background:rgba(232,128,111,.38)}.qz-rw .d{background:rgba(120,165,255,.38)}.qz-rw .w{background:rgba(242,194,123,.38)}.qz-lm b{position:relative;font-weight:inherit;padding:0 2px;border-radius:5px}.qz-lm b i{position:absolute;top:-.85em;right:-.15em;font-style:normal;font-size:12px}.qz-lm .u{background:rgba(232,128,111,.38)}.qz-lm .d{background:rgba(120,165,255,.38)}.qz-lm .w{background:rgba(242,194,123,.38)}.qz-sv{display:inline-flex;align-items:center;justify-content:center;min-width:58px;padding:0 6px;font-size:14px;color:var(--gold,#e8c27a);border-left:1px solid var(--line);border-right:1px solid var(--line)}.qz-sr{margin-left:6px;padding:6px 10px;font-size:12px}.qz-seg{display:inline-flex;border:1px solid var(--line);border-radius:999px;overflow:hidden}.qz-seg button{border:0!important;border-radius:0!important;padding:7px 12px;font-size:13px;background:transparent}.qz-seg button+button{border-left:1px solid var(--line)!important}#s-quiz .qz-seg button.on{background:var(--glow);color:#1a130c;font-weight:600}.qz-tools{margin-top:10px;border:1px solid var(--line);border-radius:12px;padding:8px 12px;background:rgba(255,255,255,.03);display:grid;gap:6px}.qz-tr{display:flex;align-items:center;gap:6px;flex-wrap:wrap}#s-quiz .qz-tr button{padding:3px 10px;font-size:12px;min-height:0;line-height:1.5}.qz-tl{width:84px;font-size:13px;color:var(--muted);flex:none}.qz-tg{font-size:12px;color:var(--muted)}.qz-th{margin:0;font-size:12px;color:var(--muted)}#s-quiz .qz-tools button.on{background:rgba(120,200,255,.2);border-color:rgba(120,200,255,.8);color:#bfe3ff}.qz-tipbar{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(19vh + 24px);z-index:5;max-width:90vw;background:var(--glow);color:#1a130c;border-radius:99px;padding:8px 18px;font-size:14px;font-weight:600;box-shadow:0 6px 20px rgba(0,0,0,.5)}.qz-tipbar[hidden]{display:none}.qz-adj span{font-size:12px!important}#studio .qz-adj button{padding:4px 10px;font-size:12px}
#studio.quiz .s-lane:not(.me){flex:0 0 32px!important}#studio.quiz .s-lyr{display:none}#studio.quiz .s-pic::before{display:none}
#studio .qz-open{margin-left:auto}#studio.quiz .qz-open{background:rgba(242,194,123,.22);border-color:var(--glow);color:var(--glow)}
#qz-tover{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:30;width:min(440px,90%);background:#2a231a;border:1px solid #e8c27a;border-radius:16px;padding:18px 20px;box-shadow:0 12px 40px rgba(0,0,0,.6);display:flex;flex-direction:column;gap:10px}#qz-tover b{font-size:18px;color:#f2c27b}#qz-tover span{font-size:14px;line-height:1.6;opacity:.9}#qz-tover div{display:flex;gap:8px;justify-content:flex-end}.qz-timer{font-size:13px;opacity:.75;margin-left:8px;font-variant-numeric:tabular-nums}.qz-tabs{display:flex;border:1px solid rgba(255,255,255,.16);border-radius:999px;overflow:hidden;flex:none}.qz-tabs button{border:0!important;border-radius:0!important;background:transparent;padding:7px 13px;margin:0!important;font-size:14px}.qz-tabs button+button{border-left:1px solid rgba(255,255,255,.16)!important}.qz-tabs button.on{background:rgba(232,194,122,.22);color:#f5c451;font-weight:600}.qz-tabs button:disabled{opacity:.35}.qz-tt{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.qz-grp button{min-width:34px}.qz-grp button.on{background:#f5c451!important;color:#1a1408!important}.qz-grp button.in{background:rgba(232,194,122,.3)!important;border-color:#e8c27a!important}.qz-gc{display:inline-flex;border:1px solid rgba(255,255,255,.18);border-radius:999px;overflow:hidden}.qz-gc button{border:0!important;border-radius:0!important;margin:0!important}.qz-gc.cur,.qz-grp button.cur{background:rgba(232,194,122,.25)}
#studio #s-quiz{gap:6px;padding-bottom:8px}.qz-t{row-gap:2px}.qz-t .qz-tip{flex-basis:100%;font-size:12.5px;line-height:1.45}.qz-sec{font-size:19px}
.qz-lyr.one p{font-size:26px;line-height:1.35;padding:4px 8px}.qz-res{margin-top:10px;padding-top:8px}.qz-nav{margin-top:10px}
.qz-steps>.qz-in{margin-top:12px}.qz-adj{margin-top:8px}.qz-tools{margin-top:6px;padding:6px 10px;gap:4px}#studio .qz-tools button{padding:4px 10px;font-size:13px}
#studio .qz-nt{padding:2px 7px!important}.qz-nt b{font-size:15px}.qz-nt small{font-size:12px}.qz-leg{margin:4px 0}#studio .qz-brush button{padding:4px 8px}
.qz-tl{width:68px!important}.qz-boxb{margin-left:auto!important}.qz-h{margin-bottom:0}
.qz-tact{display:inline-flex;gap:5px;align-items:center;flex-wrap:wrap}.qz-chips{align-items:center}
.qz-st{margin:0 0 7px}.qz-adj .qz-tl{width:auto!important;margin-right:4px}.qz-res{margin-top:6px}.qz-res>span{margin-bottom:2px}
.qz-nav{gap:8px;align-items:center}.qz-nav .qz-in{flex:1;min-width:0;padding:7px 9px;font-size:13px}.qz-nav button{flex:none}
.qz-lyr{padding:4px 10px}.qz-lyr.one p{font-size:25px}.qz-tools{gap:3px}#studio .qz-tools button{padding:3px 10px}.qz-t .qz-tip{margin-top:-2px}
#studio.quiz{padding-bottom:calc(env(safe-area-inset-bottom,0px) + 12px)}
.qz-multi{margin-top:12px;padding-top:10px;border-top:1px dashed var(--line)}.qz-multi h4 small{font-weight:400;font-size:12px;color:var(--muted);margin-left:8px}.qz-multi .qz-grp{display:flex;flex-wrap:wrap;gap:5px;margin:6px 0}
.qz-lyr.many{overflow:auto}.qz-lyr.many p{font-size:16px;line-height:1.5;margin:0}
.qz-lyr{position:relative}#studio .qz-mkt{position:absolute;top:6px;right:8px;font-size:12px;padding:3px 10px;background:rgba(0,0,0,.35);border:1px solid rgba(232,194,122,.4);z-index:2}#studio .qz-mkt.on{background:rgba(232,194,122,.25);color:#f5c451}.qz-lyr span.gh{outline:1.5px dashed rgba(255,255,255,.45);outline-offset:-1px}.qz-ln{font-size:12px;color:var(--muted);margin-left:10px;letter-spacing:0}.qz-lyr.many .qz-mkt{position:sticky;float:right;top:0}.qz-r.fo .qz-lyr{max-height:66px;overflow:auto}.qz-r.fo .qz-lyr p{font-size:15px;line-height:1.45}#studio .qz-fold>button{width:100%;text-align:left;background:rgba(232,194,122,.1);border:1px solid rgba(232,194,122,.35);padding:5px 10px;font-size:13px}.qz-fl{max-height:min(120px,18vh);overflow:auto;margin-top:4px;padding:4px 8px;border:1px solid var(--line);border-radius:10px;background:rgba(0,0,0,.25)}.qz-fr{display:flex;align-items:baseline;gap:8px;padding:3px 0;font-size:16px;flex-wrap:wrap}.qz-fr>b{color:var(--muted);font-size:12px;width:16px}.qz-fr small{color:var(--muted);font-size:12px}.qz-fold0{margin:4px 0 0;font-size:12px;color:var(--muted)}
.qz-lres{margin-top:4px}.qz-lres>span{color:#78c8ff}.qz-lpx{padding:2px 8px!important;opacity:.7}.qz-lno{display:inline-block;min-width:20px;margin-right:8px;padding:0 5px;border-radius:6px;font-size:12px;font-weight:600;color:var(--muted);border:1px solid var(--line);text-align:center;cursor:pointer;vertical-align:middle;letter-spacing:0;line-height:1.6}.qz-lno.on{background:#78c8ff;color:#06202e;border-color:#78c8ff}.qz-lyr p.incut{background:rgba(120,200,255,.14);box-shadow:inset 3px 0 0 rgba(120,200,255,.9);border-radius:6px}
.qz-lyt{position:sticky;top:-4px;z-index:2;display:flex;justify-content:flex-end;gap:6px;margin:0 -6px 2px;padding:2px 0;background:linear-gradient(rgba(26,22,17,.97),rgba(26,22,17,.85))}#studio .qz-lyt .qz-mkt{position:static}
.qz-lyr p.pn{line-height:2.2!important}#studio .qz-lyr.many p,#studio .qz-lyr.many p.pn{line-height:1.75!important;padding-top:0;padding-bottom:0;white-space:nowrap;overflow:visible}#studio .qz-lyr.many .qz-ln{display:inline-block;max-width:45%;overflow:hidden;text-overflow:ellipsis;vertical-align:bottom}#studio .qz-lyr.many .qn{top:calc(100% - 4px);font-size:10px}#studio .qz-lyr.many .qz-lno{line-height:1.3;font-size:11px;padding:0 4px;min-width:18px}.qz-lyr.many .qz-lp p{font-size:var(--lf,17px)}.qz-lyr.two .qz-lp{column-count:2;column-gap:18px}.qz-lyr.two .qz-lp p{break-inside:avoid;white-space:nowrap;letter-spacing:.06em;font-size:16px}.qz-lyr.many p{font-size:17px}.qz-lyr span{position:relative}.qz-lyr .qn{position:absolute;left:50%;transform:translateX(-50%);top:calc(100% - 1px);font-style:normal;font-size:11px;line-height:1;color:#9fd0ff;white-space:nowrap;letter-spacing:0;pointer-events:none}.qz-lyr .qn s{text-decoration:none;opacity:.6;font-size:9px}
.qz-steps>.qz-t{margin-bottom:8px}.qz-b{grid-template-columns:minmax(300px,.8fr) minmax(0,1.2fr)}.qz-r{min-width:0}
@media (min-width:821px){
  #studio .qz-b{grid-template-columns:minmax(300px,.8fr) minmax(0,1.2fr);align-items:stretch;flex:1 1 auto;min-height:0}
  #studio .qz-steps{display:flex;flex-direction:column;min-height:0}#studio .qz-steps>.qz-nav{margin-top:auto;padding-top:10px}
  #studio .qz-r{display:flex;flex-direction:column;min-height:0}#studio .qz-r>.qz-lyr{flex:1 1 auto;min-height:90px;display:flex;flex-direction:column;justify-content:center}
  #studio .qz-r>.qz-lyr.many{min-height:120px;justify-content:flex-start;overflow:auto}#studio .qz-r>.qz-lyr.many .qz-lp{margin:0;padding-bottom:9px}#studio .qz-lyr.many{position:relative}#studio .qz-lyr.many .qz-lyt{position:absolute;top:6px;right:8px;margin:0;padding:0;background:none}
  #studio .qz-r>.qz-tools{flex:none}
}
#studio .qz-x{margin-left:10px;font-size:13px;padding:5px 12px}.qz-steps>.qz-h2{margin-bottom:6px}.qz-t .qz-timer{margin-left:4px}
.qz-ll{font-size:12px;color:#e8a06f;margin:2px 0}.qz-ll pre{font:12px/1.5 ui-monospace,monospace;color:var(--muted);white-space:pre-wrap;margin:4px 0}
.qz-timer.idle{opacity:.45;font-size:12px}.qz-timer.over{color:#e8806f;opacity:1;font-weight:600}
#s-quiz{position:absolute;inset:0;background:rgba(18,15,11,.95);overflow:auto;padding:12px 18px 16px;display:flex;flex-direction:column;gap:8px;-webkit-user-select:none;user-select:none}
#s-quiz .sp{flex:1}
.qz-h{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.qz-h>b{color:var(--glow);font-size:15px}.qz-n{color:var(--muted);font-size:13px}
.qz-dots{display:flex;gap:4px;flex-wrap:wrap;flex:1}
#studio .qd{width:28px;height:28px;padding:0;font-size:12px;border-radius:50%;display:inline-grid;place-items:center;font-style:normal;flex:none;border:1px solid var(--line)}
#studio .qd.cur{border:2px solid var(--glow);color:var(--glow)}
#studio .qd.ok{background:#7fc28a;border-color:#7fc28a;color:#10200f}#studio .qd.some{background:#f2c27b;border-color:#f2c27b;color:#2a1c08}#studio .qd.bad{background:#e8806f;border-color:#e8806f;color:#2a0d06}
.qz-t{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.qz-sec{font-size:22px;font-weight:700}.qz-time{color:var(--muted);font-size:12px;font-variant-numeric:tabular-nums}
.qz-modes{display:flex;gap:6px;margin-left:auto}.qz-kind{display:flex;gap:4px}#studio .qz-kind button{padding:5px 10px;font-size:12px}.qz-sec small{font-size:13px;color:var(--muted);font-weight:400}
.qz-lyr.one p{font-size:30px;line-height:1.5;padding:6px 8px}.qz-who span.ref{color:#8cc8ff}.qz-who span.me{color:#ff8a80;font-weight:600}.qz-who span{font-size:13px}
.qz-tip{margin:0;color:var(--muted);font-size:13px;line-height:1.5}
.qz-b{display:grid;grid-template-columns:minmax(250px,.8fr) 1.2fr;gap:20px;align-items:start}
.qz-st{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:0 0 10px}.qz-st>b{width:22px;height:22px;border-radius:50%;background:rgba(242,194,123,.18);color:var(--glow);display:grid;place-items:center;font-size:12px;flex:none}.qz-st span{font-size:13px;color:var(--muted)}
#studio .qz-st button.rec{border-color:#e05a4e;color:#ffb3ab}#studio .qz-st button.rec.on{background:#e05a4e;color:#fff}
#studio #s-quiz button.go{background:var(--glow);border-color:var(--glow);color:#1a130c;font-weight:600}
#studio #s-quiz button.go.on{background:rgba(242,194,123,.22);color:var(--glow)}
#studio #s-quiz button:disabled{opacity:.35}
.qz-lyr{border:1px solid var(--line);border-radius:12px;padding:8px 12px;background:rgba(255,255,255,.03)}
.qz-lyr p{margin:0;padding:1px 6px;font-size:21px;line-height:1.6;letter-spacing:.05em;border-radius:8px}.qz-lyr p.on{background:rgba(242,194,123,.14)}
.qz-lyr span,.qz-leg span{position:relative;padding:1px 2px;border-radius:5px;cursor:pointer}
.qz-lyr span.u,.qz-leg .u,.qz-words .u{background:rgba(232,128,111,.38)}.qz-lyr span.d,.qz-leg .d,.qz-words .d{background:rgba(120,165,255,.38)}.qz-lyr span.w,.qz-leg .w,.qz-words .w{background:rgba(242,194,123,.38)}.qz-lyr span.r,.qz-lm .r,.qz-rw .r,.qz-leg .r,.qz-words .r{background:rgba(176,140,240,.4)}.qz-lyr span.a,.qz-lm .a,.qz-rw .a,.qz-leg .a,.qz-words .a{background:rgba(110,200,150,.38)}.qz-lyr span.k,.qz-lm .k,.qz-rw .k,.qz-leg .k,.qz-words .k{background:rgba(240,140,190,.38)}
.qz-brush{display:flex;flex-wrap:wrap;align-items:center;gap:5px}.qz-brush button{font-size:13px;padding:5px 7px;border-radius:999px;border:1.5px solid transparent!important;margin:0!important;color:var(--ink)}.qz-brush button.d{background:rgba(120,165,255,.38)!important}.qz-brush button.u{background:rgba(232,128,111,.38)!important}.qz-brush button.w{background:rgba(242,194,123,.38)!important}.qz-brush button.r{background:rgba(176,140,240,.4)!important}.qz-brush button.a{background:rgba(110,200,150,.38)!important}.qz-brush button.k{background:rgba(240,140,190,.38)!important}.qz-brush button.p{background:rgba(159,208,255,.25)!important}.qz-brush button.e{background:rgba(255,255,255,.08)!important}.qz-brush button.on{border-color:#f5c451!important;box-shadow:0 0 0 2px rgba(245,196,81,.35);font-weight:600}
.qz-lyr span i{position:absolute;top:-11px;right:-5px;font-style:normal;font-size:12px;font-weight:700;color:#fff;text-shadow:0 1px 3px #000}
.qz-leg{margin:6px 0;font-size:12px;color:var(--muted)}.qz-leg span{cursor:default}
.qz-in{width:100%;box-sizing:border-box;background:rgba(255,255,255,.05);border:1px solid var(--line);border-radius:10px;color:var(--ink);font:inherit;font-size:14px;padding:8px 10px;-webkit-user-select:text;user-select:text}
.qz-res{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:16px;padding-top:12px;border-top:1px solid var(--line)}.qz-res>span{flex-basis:100%}.qz-res>span{font-size:13px;display:flex;gap:8px;align-items:baseline}.qz-res small{color:var(--muted);font-size:11px}
#studio .qz-res button.ok.on{background:#7fc28a;border-color:#7fc28a;color:#10200f}#studio .qz-res button.some.on{background:#f2c27b;border-color:#f2c27b;color:#2a1c08}#studio .qz-res button.bad.on{background:#e8806f;border-color:#e8806f;color:#2a0d06}
.qz-nav{display:flex;justify-content:space-between;margin-top:12px}
.qz-hush{display:none}
#s-quiz.hush .qz-hush{display:block;position:absolute;left:14px;right:14px;top:10px;z-index:2;box-shadow:0 6px 24px rgba(0,0,0,.5);text-align:center;font-size:22px;font-weight:700;color:#1a130c;background:var(--glow);border-radius:12px;padding:10px;margin-bottom:4px}
.qz-score{display:flex;gap:10px;align-items:center;flex-wrap:wrap}.qz-score>div{border:1px solid var(--line);border-radius:12px;padding:6px 14px;text-align:center;min-width:64px}.qz-score b{display:block;font-size:24px}.qz-score span{font-size:12px;color:var(--muted)}
.qz-score b.ok{color:#7fc28a}.qz-score b.some{color:#f2c27b}.qz-score b.bad{color:#e8806f}.qz-score p{margin:0;font-size:14px;flex:1;min-width:200px}
.qz-b.sum h4{margin:6px 0;font-size:13px;color:var(--muted);font-weight:500}
.qz-rows{display:flex;flex-direction:column;gap:4px}#studio .qz-row{display:flex;align-items:center;gap:10px;border-radius:10px;text-align:left;padding:6px 10px}.qz-row span{flex:1;font-size:14px}.qz-row small{color:var(--muted);margin-left:8px;font-size:12px}.qz-row em{font-style:normal;font-size:13px;color:var(--muted)}
.qz-words{display:flex;flex-wrap:wrap;gap:6px}#studio .qz-words button{border-radius:10px;font-size:20px;padding:4px 10px;display:flex;align-items:baseline;gap:3px}.qz-words i{font-style:normal;font-size:13px;font-weight:700}.qz-words small{font-size:11px;color:var(--ink);opacity:.7;margin-left:4px}
.qz-note{margin:6px 0 0;font-size:14px}.qz-note b{color:var(--glow);margin-right:8px}
.qz-cats{display:flex;gap:4px;flex-wrap:wrap}#studio .qz-cats button{padding:6px 12px}
.qz-h2{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.qz-bar{width:80px;height:6px;border-radius:3px;background:rgba(255,255,255,.1);overflow:hidden}.qz-bar i{display:block;height:100%;background:var(--glow)}.qz-more{color:var(--muted)}
.qz-h>b{font-size:15px}.qz-catb{border:1px solid var(--glow);color:var(--glow);border-radius:99px;padding:2px 10px;font-size:13px}
.qz-home{display:grid;grid-template-columns:minmax(240px,.8fr) 1.4fr;gap:18px;align-items:start}
.qz-crs{display:flex;flex-direction:column;border:1px solid var(--line);border-radius:14px;overflow:hidden}
#studio .qz-cr{display:flex;align-items:center;gap:8px;border-radius:0;border:0;border-bottom:1px solid var(--line);background:transparent;padding:12px 14px;text-align:left;font-size:16px}
#studio .qz-cr:last-child{border-bottom:0}#studio .qz-cr span{flex:1}#studio .qz-cr small{color:var(--muted);font-size:12px}#studio .qz-cr em{font-style:normal;color:#f2c27b;font-size:14px;min-width:64px;text-align:right}
#studio .qz-cr.on{background:rgba(242,194,123,.16)}#studio .qz-cr.wr span{color:#ffb3ab}
#studio .qz-cont{width:100%;margin-top:12px;border-radius:14px;padding:14px;background:var(--glow);border-color:var(--glow);color:#1a130c;font-size:18px;font-weight:700;display:flex;flex-direction:column;gap:2px;align-items:center}.qz-cont small{font-size:12px;font-weight:400}
.qz-parts h4{margin:4px 0 8px;font-size:14px;color:var(--glow);font-weight:600}
.qz-pr{display:flex;align-items:center;gap:8px;padding:9px 4px;border-bottom:1px solid var(--line)}.qz-pr span{flex:1;font-size:15px}.qz-pr small{color:var(--muted);font-size:12px;margin-left:8px}.qz-pr em{font-style:normal;color:#f2c27b;font-size:14px;min-width:64px}
#studio .qz-pr button{padding:5px 12px;font-size:13px}
.qz-pg{display:grid;grid-template-columns:1fr 1fr;column-gap:14px}.qz-pr.sm{gap:5px;padding:6px 2px}.qz-pr.sm span{font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.qz-pr.sm span b{display:inline-block;min-width:20px;color:var(--glow);font-weight:700;margin-right:4px}.qz-pr.sm small{margin-left:5px}.qz-pr.sm em{font-size:12px;white-space:nowrap}#studio .qz-pr.sm button{padding:4px 8px;font-size:12px}#studio .qz-pr button.mv{padding:4px 7px;font-size:11px}
@media (max-width:700px){.qz-pg{grid-template-columns:1fr}}
.qz-home2{display:flex;align-items:stretch;gap:10px;margin-bottom:8px}.qz-crs2{flex:1;display:flex;border:1px solid var(--line);border-radius:12px;overflow:hidden}
#studio .qz-crs2 .qz-cr{flex:1;flex-direction:column;align-items:center;justify-content:center;gap:1px;padding:7px 4px;border-bottom:0;border-right:1px solid var(--line);font-size:15px;text-align:center}#studio .qz-crs2 .qz-cr:last-child{border-right:0}#studio .qz-crs2 .qz-cr span{flex:0}#studio .qz-crs2 .qz-cr em{min-width:0;text-align:center;font-size:12px}#studio .qz-crs2 .qz-cr small{font-size:11px}
#studio .qz-home2 .qz-cont{width:auto;margin:0;padding:8px 18px;font-size:16px}
.qz-msub{margin-top:6px;padding-top:4px;border-top:1px dashed var(--line)}.qz-msub h6,.qz-mx{margin:4px 0 2px;font-size:12px;font-weight:600;color:#f2c27b;letter-spacing:.05em}.qz-grip{font-style:normal;font-size:18px;color:var(--muted);padding:2px 8px;cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none}.qz-drag.dragging{background:rgba(242,194,123,.14);border-radius:8px;position:relative;z-index:3;box-shadow:0 6px 18px rgba(0,0,0,.45)}
.qz-wk{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:2px 0 8px}.qz-wk .sep{width:1px;height:20px;background:var(--line);margin:0 4px}#studio .qz-wk button.wr.on{background:rgba(232,128,111,.22);border-color:#e8806f;color:#ffb3ab}.qz-parts .qz-n{margin:-2px 0 6px;font-size:12px;color:var(--muted)}#studio .qz-wk button{padding:5px 12px;font-size:13px;border-radius:999px}#studio .qz-wk button.on{background:rgba(242,194,123,.2);border-color:#f2c27b;color:#f2c27b}.qz-wk small{margin-left:5px;color:var(--muted);font-size:11px}
.qz-lyr span i.kzi{top:auto;bottom:-9px;right:auto;left:-6px;font-size:11px;text-shadow:none}.qz-lyr span.kz{box-shadow:inset 0 -3px 0 rgba(240,140,190,.75)}
.qz-cl{gap:8px}.qz-cl>span{color:var(--muted);font-size:13px}#s-quiz .qz-clre{font-size:12px;padding:4px 10px}
.qz-jp{position:fixed;inset:0;z-index:200;background:rgba(10,8,6,.96);display:flex;flex-direction:column}.qz-jpbar{display:flex;gap:8px;align-items:center;padding:calc(env(safe-area-inset-top,0px) + 10px) 14px 10px;color:#f2c27b}.qz-jpbar b{flex:1;font-size:16px}.qz-jpbar button{background:rgba(255,255,255,.12);color:#fff;border:0;border-radius:999px;padding:7px 14px;font-size:15px}.qz-jpsc{flex:1;overflow:auto;-webkit-overflow-scrolling:touch;background:#fff}.qz-jpsc img{display:block;max-width:none}#s-quiz .qz-jpb{margin-left:auto}
.qz-vols{align-items:flex-start}.qz-vg{display:flex;flex-wrap:wrap;gap:4px 14px;flex:1}.qz-vl{display:flex;align-items:center;gap:6px;font-size:13px;color:var(--muted);white-space:nowrap}.qz-vl span{min-width:4.6em}.qz-vl input{width:110px;accent-color:#f2c27b}.qz-vl i{font-style:normal;font-size:12px;min-width:36px;color:var(--text,#eee)}#s-quiz .qz-ci{flex:none;font-size:12px;padding:4px 10px}#s-quiz .qz-ci.on{background:#f2c27b;color:#2a1c08;border-color:#f2c27b}
.qz-rv{display:flex;align-items:center;gap:4px;font-size:12px;color:var(--muted);margin-left:auto;padding-left:6px;white-space:nowrap;flex:none}.qz-rv input{width:72px;accent-color:#f2c27b}
#qz-ex{position:fixed;inset:0;z-index:400;background:rgba(10,8,6,.72);display:flex;align-items:center;justify-content:center}
#qz-ex .xbox{width:min(860px,94%);background:#221c15;border:1px solid #e8c27a;border-radius:18px;padding:16px 20px;box-shadow:0 14px 50px rgba(0,0,0,.6);display:flex;flex-direction:column;gap:12px}
#qz-ex button{font:inherit;font-size:14px;color:var(--ink,#f4ead9);background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.16);border-radius:999px;padding:7px 16px;cursor:pointer}#qz-ex button.on{border-color:#f5c451}
#qz-ex .xh{display:flex;align-items:center;gap:10px}#qz-ex .xh b{font-size:18px;color:var(--glow)}#qz-ex .xh span{flex:1;font-size:12px;color:var(--muted)}
#qz-ex .xl{display:flex;flex-wrap:wrap;justify-content:center;gap:4px 2px;padding:26px 6px 30px;font-size:34px;letter-spacing:.06em}
#qz-ex .xc{position:relative;padding:2px 4px;border-radius:7px;cursor:pointer}#qz-ex .xc i{position:absolute;top:-14px;right:-4px;font-style:normal;font-size:13px;font-weight:700;color:#fff;text-shadow:0 1px 3px #000}#qz-ex .xc i.kzi{top:auto;bottom:-10px;left:-6px;right:auto;font-size:12px}
#qz-ex .xc.u{background:rgba(232,128,111,.38)}#qz-ex .xc.d{background:rgba(120,165,255,.38)}#qz-ex .xc.w{background:rgba(242,194,123,.38)}#qz-ex .xc.r{background:rgba(176,140,240,.4)}#qz-ex .xc.a{background:rgba(110,200,150,.38)}#qz-ex .xc.k{background:rgba(240,140,190,.38)}#qz-ex .xc.kz{box-shadow:inset 0 -3px 0 rgba(240,140,190,.75)}
#qz-ex .xc.xhn{box-shadow:inset 0 -3px 0 #f2c27b;background:rgba(242,194,123,.14)}#qz-ex .xlv{display:inline-flex;gap:4px;margin-left:10px}#qz-ex .xlv button{white-space:nowrap;padding:3px 10px;border-radius:999px;border:1px solid var(--line);background:none;color:var(--muted);font-size:12px}#qz-ex .xlv button.on{background:#f2c27b;color:#2a1c06;border-color:#f2c27b}#qz-ex .xc.xo{outline:2px solid #7fd08a}#qz-ex .xc.xm{outline:2px dashed #f2c27b}#qz-ex .xc.xw{outline:2px solid #e8806f}
#qz-ex .xa{position:absolute;top:-30px;left:50%;transform:translateX(-50%);font-size:12px;color:#ffd58a;white-space:nowrap;font-weight:600}
#s-quiz .qz-1l{flex-wrap:nowrap}#s-quiz .qz-1l button{white-space:nowrap;padding-left:12px;padding-right:12px}#qz-ex .xs{position:absolute;top:100%;left:50%;transform:translateX(-50%);font-style:normal;font-size:13px;line-height:1.2;color:#9fd0ff;opacity:.85;white-space:nowrap;pointer-events:none}#qz-ex .xs s{text-decoration:none;opacity:.6}#qz-ex .xsee{white-space:nowrap;padding:3px 10px;border-radius:999px;border:1px solid var(--line);background:none;color:var(--muted);font-size:12px;margin-right:6px}#qz-ex .xsee.on{border-color:#9fd0ff;color:#9fd0ff}#qz-ex .xp{position:absolute;top:100%;left:50%;transform:translateX(-50%);font-style:normal;font-size:14px;line-height:1.2;color:#9fd0ff;border-bottom:1.5px solid #9fd0ff;min-width:22px;text-align:center;white-space:nowrap;padding:0 2px}#qz-ex .xp.on{background:rgba(159,208,255,.2);border-radius:4px}#qz-ex .xp s{text-decoration:none;opacity:.6}#qz-ex .xp u{display:block;text-decoration:none;color:#ffd58a;font-size:12px}
#qz-ex .xk{display:flex;flex-wrap:wrap;gap:6px;justify-content:center}#qz-ex .xk button{min-width:44px;padding:8px 10px;font-size:16px;border-radius:10px}
#qz-ex .xr{margin:0;text-align:center;font-size:14px;color:var(--muted)}#qz-ex .xr.ok{color:#7fd08a;font-size:18px;font-weight:700}#qz-ex .xr.mid{color:#f2c27b;font-weight:600}#qz-ex .xr.bad{color:#ffb3ab;font-weight:600}
#qz-ex .xn{display:flex;justify-content:flex-end;gap:8px}#qz-ex .xn .go{background:var(--glow);color:#1a130c;border-color:var(--glow);font-weight:700}
#qz-ex .xb{justify-content:center}#studio .qz-lyr.one{position:relative}#studio .qz-lyr.one>.qz-lyt{position:absolute;top:6px;right:8px;margin:0;padding:0;background:none}.qz-exb{margin-right:6px}
.qz-pcols{display:grid;gap:14px;align-items:start}.qz-pcol h5{margin:6px 0 2px;font-size:12px;color:var(--muted);font-weight:600;letter-spacing:.1em}
.qz-pcol .qz-pr.sm{gap:4px}
@media (max-width:820px){.qz-home2{flex-direction:column}.qz-crs2{flex-wrap:wrap}.qz-pcols{grid-template-columns:1fr!important}}

.qz-prev{margin:0 0 6px;color:var(--muted);font-size:14px}
.qz-blank{font-size:30px;letter-spacing:.12em;color:rgba(255,255,255,.35)}.qz-blank small{white-space:nowrap;font-size:12px;letter-spacing:0;margin-left:10px;color:var(--muted)}
.qz-entry b{color:var(--glow);font-size:1.25em;border-bottom:3px solid var(--glow)}
.qz-chain{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-bottom:8px;font-size:13px;color:var(--muted)}.qz-chain span{border:1px solid var(--line);border-radius:99px;padding:3px 10px}.qz-chain span.cur{border-color:var(--glow);color:var(--glow);font-weight:700}.qz-chain i{font-style:normal}
.qz-mc .mr{display:flex;gap:10px;align-items:flex-start;margin:0 0 12px}.qz-mc .ml{flex:0 0 74px;font-size:13px;color:var(--muted);padding-top:8px;line-height:1.2}.qz-mc .ml small{display:block;font-size:11px;opacity:.75}.qz-mc .mo{display:flex;flex-wrap:wrap;gap:6px}#s-quiz .qz-mc .mo button{padding:6px 14px;border-radius:999px;border:1px solid var(--line);background:rgba(0,0,0,.25);color:var(--text,#eee);font-size:15px}#s-quiz .qz-mc .mo button.ln{border-radius:10px;font-size:16px;text-align:left}#s-quiz .qz-mc .mo button.on{background:#f2c27b;color:#2a1c06;border-color:#f2c27b}#s-quiz .qz-mc .mo button.ok{background:rgba(110,200,150,.35);border-color:#6ec896}#s-quiz .qz-mc .mo button.bad{background:rgba(232,111,111,.3);border-color:#e86f6f;text-decoration:line-through}#s-quiz .qz-mc .mo button.ok.pk{box-shadow:0 0 0 2px #6ec896}.qz-ncl{font-size:30px!important;color:var(--glow);letter-spacing:2px}.qz-pfl{display:inline;font-style:normal;font-size:12px;color:var(--muted);margin-left:6px;font-weight:400}#s-quiz .qz-pr.sm span.qz-psum{display:block;white-space:nowrap!important;overflow:hidden;text-overflow:ellipsis;min-width:0}#s-quiz .qz-pr.sm span.qz-psum small{display:inline}#s-quiz .qz-pcols{grid-template-columns:repeat(var(--n),minmax(0,1fr))!important}#s-quiz .qz-pcol{min-width:0}#s-quiz .qz-pr.sm button{padding:4px 9px}#s-quiz .qz-pr.sm em{min-width:0}.qz-mc .mly{margin-top:10px;padding:10px 14px;border-left:3px solid #f2c27b;background:rgba(0,0,0,.25);border-radius:8px}.qz-mc .mly p{margin:2px 0;font-size:18px;line-height:1.5}.qz-mc .mres{margin-top:6px;font-size:15px}.qz-mc .mres.ok{color:#6ec896}.qz-mc .mres.mid{color:#f2c27b}.qz-mc .mres.bad{color:#e86f6f}.qz-mc .mres small{color:var(--muted);margin-left:6px}.qz-ans b{color:var(--glow);font-size:30px;margin-right:12px}.qz-ans small{font-size:14px;color:var(--muted)}
.qz-lyr span.focus{box-shadow:inset 0 -3px 0 var(--glow)}
.qz-lyr span.x,.qz-leg .x,.qz-words .x{background:rgba(232,128,111,.38)}
@media (max-width:820px){.qz-home{grid-template-columns:1fr}.qz-b{grid-template-columns:1fr;gap:10px}.qz-modes{margin-left:0}.qz-lyr p{font-size:19px}#s-quiz{padding:10px 12px}.qz-dots{order:5;flex-basis:100%}.qz-r{order:-1}.qz-blank{font-size:20px;letter-spacing:.06em}.qz-lyr.one p{font-size:24px}.qz-ans b{font-size:24px}.qz-lyr p{font-size:18px;line-height:1.5}}
`;document.head.appendChild(s)})();

// 連唱組合：按住 ⠿ 上下拖曳排順序
document.addEventListener('pointerdown',e=>{const g=e.target.closest&&e.target.closest('#s-quiz .qz-grip');if(!g)return;e.preventDefault();
  const row=g.closest('.qz-drag'),list=row.parentNode;row.classList.add('dragging');
  const mv=ev=>{const y=ev.clientY;for(const r of [...list.children]){if(r===row)continue;const b=r.getBoundingClientRect();if(y>b.top&&y<b.bottom){list.insertBefore(row,y<b.top+b.height/2?r:r.nextSibling);break}}};
  const up=()=>{document.removeEventListener('pointermove',mv);document.removeEventListener('pointerup',up);document.removeEventListener('pointercancel',up);row.classList.remove('dragging');
    const ids=[...list.children].map(r=>r.dataset.id);qzGrpSave('R',l=>ids.map(id=>{const m=/^R(\d+)-(\d+)$/.exec(id);return m?l.find(x=>x[0]===+m[1]&&x[1]===+m[2]):null}).filter(Boolean).concat(l.filter(x=>!ids.includes(`R${x[0]}-${x[1]}`))));Q.bank=null;qzRender()};
  document.addEventListener('pointermove',mv);document.addEventListener('pointerup',up);document.addEventListener('pointercancel',up)},{passive:false});

// ---------- 🗺 架構題：選擇題（段落／對應物／感覺字／第一句） ----------
function qzMcAns(q){const sc=SCENES[key],st=sc.steps[q.s],sp=sc.spots||{};return {sec:st.sec,spot:[].concat(st.spot||[]).map(k=>(sp[k]||{}).name).filter(Boolean),word:st.word||'',line:qzLines(q.s)[0]||''}}
// 選項每次進這題都重新洗牌（同一題作答中不會跳），免得從順序反推答案
const qzShf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function qzMcOpts(q){const M=qzMc(q);if(M.opts)return M.opts;const sc=SCENES[key],sts=sc.steps,u=a=>[...new Set(a.filter(Boolean))],A=qzMcAns(q);
  const fl=qzShf(u(sts.map((_,i)=>qzLines(i)[0])).filter(x=>x!==A.line)).slice(0,3);
  return M.opts={sec:qzShf(u(sts.map(x=>x.sec))),spot:qzShf(u(Object.values(sc.spots||{}).map(x=>x.name))),word:qzShf(u(sts.map(x=>x.word))),line:qzShf([A.line,...fl].filter(Boolean))}}
// 🔎 歌詞猜段落：同一句出現在好幾段（第一輪、第二輪的副歌），第幾段要全部選到；段落／對應物／感覺字符合其中任何一段就算對
const qzNcParts=g=>{const t=qzNorm(qzAllLines()[g]||'');return SCENES[key].steps.map((_,k)=>k).filter(k=>qzLines(k).some(x=>qzNorm(x)===t))};
function qzNcOk(g){const A=qzAllLines(),t=qzNorm(A[g]||'');if(t.length<3)return false;for(let i=0;i<g;i++)if(qzNorm(A[i])===t)return false;return true}
function qzNcAns(q){const sc=SCENES[key],sp=sc.spots||{},P=qzNcParts(q.l);const spots=P.map(k=>[].concat(sc.steps[k].spot||[]).map(x=>(sp[x]||{}).name).filter(Boolean));
  return {part:P,sec:new Set(P.map(k=>sc.steps[k].sec)),word:new Set(P.map(k=>sc.steps[k].word)),spots,spotAny:new Set(spots.flat())}}
const qzNcSpotOk=(q,M)=>{const A=qzNcAns(q),m=[...M.spot].sort().join();return A.spots.some(st=>[...st].sort().join()===m)};
function qzNcOpts(q){const M=qzMc(q);if(M.opts)return M.opts;const sc=SCENES[key],sts=sc.steps,u=a=>[...new Set(a.filter(Boolean))];
  return M.opts={part:sts.map((_,k)=>k).filter(k=>qzLines(k).length),sec:qzShf(u(sts.map(x=>x.sec))),spot:qzShf(u(Object.values(sc.spots||{}).map(x=>x.name))),word:qzShf(u(sts.map(x=>x.word)))}}
function qzMc(q){if(!Q.mc||Q.mc.id!==q.id)Q.mc={id:q.id,sec:q.w?[]:'',spot:[],word:q.w?[]:'',line:'',part:[],done:false,err:0};return Q.mc}
function qzMcCheck(q){if(q.w){const M=qzMc(q),A=qzNcAns(q);let e=0;const eq=(a,b)=>[...a].sort().join()===[...b].sort().join();if([...M.part].map(Number).sort((x,y)=>x-y).join()!==A.part.join())e++;if(!eq(M.sec,A.sec))e++;if(A.spotAny.size&&!eq(M.spot,A.spotAny))e++;if(A.word.size&&!eq(M.word,A.word))e++;M.done=true;M.err=e;qzSet(q.id,{res:e?e>1?'bad':'some':'ok'});return}
  const M=qzMc(q),A=qzMcAns(q),O=qzMcOpts(q);let e=0;if(O.sec.length&&M.sec!==A.sec)e++;if(O.spot.length&&[...M.spot].sort().join()!==[...A.spot].sort().join())e++;if(O.word.length&&M.word!==A.word)e++;if(O.line.length&&M.line!==A.line)e++;M.done=true;M.err=e;qzSet(q.id,{res:e?e>1?'bad':'some':'ok'})}
// 🎤 前一句有人聲帶：人聲在哪裡關掉，她可以自己往前往後調（存 scene-qsw {song:{行:秒}}，負的＝早一點）
const qzSwAll=()=>{try{return JSON.parse(qzLS('scene-qsw')||'{}')||{}}catch(e){return {}}};
const qzSwOff=l=>+((qzSwAll()[key]||{})[l]||0);
function qzPlayV(q,was,a='lplayv'){const [x,y]=qzLineRange(q.l),pv=getLines()[q.l-1],from=pv!=null&&pv<x&&x-pv<12?pv-.3:x-4;Q.swAt=null;qzPlay(a,qzOrig(),from,y+.5);if(!was)Q.swAt=Math.max(from+.3,qzSwPt(q))}
// 換軌點＝這句真的開始唱的地方（qzOnset）＋她調的早晚；下面波形的亮色範圍也從這裡開始
function qzSwPt(q){const x=qzLineRange(q.l)[0];return Math.min(x,qzOnset(x))+qzSwOff(q.l)}
// ---------- ✍️ 記號筆試（試用版）：不用唱，憑記憶標出自己做過的記號、填出音高，再對答案 ----------
function qzExData(q){const W=qzMkOf(q,q.cat==='lyr'?'pitch':null),L=qzText(q),PN=q.cat==='pitch'||q.cat==='exam'||q.cat==='lyr'?qzNotes(q):null,pw={},pa={};let pk=0;
  L.forEach((ln,li)=>[...ln].forEach((ch,ci)=>{if(/\s/.test(ch))return;const p=PN&&qzNorm(ch)?PN.w[pk++]:null;if(p)pa[li+':'+ci]=p[1];if(p&&W.pn[li+':'+ci]&&qzExLv()==='pitch')pw[li+':'+ci]=p[1]}));
  const lines=L.map((ln,li)=>li).filter(li=>[...L[li]].some((_,ci)=>{const k=li+':'+ci;return W.mk[k]||W.kz[k]||pw[k]}));return {W,L,pw,pa,lines}}
function qzExBtn(q){const n=qzExData(q).lines.length;return `<button data-q="exam" class="qz-mkt qz-exb"${n?'':' disabled'}>✍️ 記號筆試${n?`（${n} 句）`:''}</button>`}
function qzExOpen(q){const D=qzExData(q);if(!D.lines.length){qzHint('這題還沒有標記號或音高');return}sStop();
  Q.ex={q,D,i:0,br:'d',sel:null,ans:{},done:false,err:{}};qzExDraw()}
function qzExClose(){Q.ex=null;document.getElementById('qz-ex')?.remove();if(Q&&!Q.home&&!Q.sum)qzRender()}
const qzExKey=(li,ci)=>li+':'+ci;
const qzExSee=()=>qzLS('scene-qexsee')!=='0';
const qzExLv=()=>{const v=qzLS('scene-qexlv');return v==='pitch'?'pitch':v==='hard'||v==='mid'?'mid':'easy'};
// 下一題：考卷裡下一個有記號可考的題目
function qzExNext(){if(!Q.list)return -1;for(let j=Q.i+1;j<Q.list.length;j++){const q=Q.list[j];if(q&&(q.cat==='exam'||q.cat==='pitch'||q.cat==='lyr')&&qzExData(q).lines.length)return j}return -1}
function qzExDraw(){const E=Q.ex;if(!E)return;let el=document.getElementById('qz-ex');if(!el){el=document.createElement('div');el.id='qz-ex';document.body.appendChild(el);el.addEventListener('click',qzExClick)}
  const {D,i}=E,li=D.lines[i],ln=[...D.L[li]],A=E.ans[li]=E.ans[li]||{mk:{},kz:{},pn:{}},MK=QMARKS.pitch;let err=0;
  const chars=ln.map((ch,ci)=>{if(/\s/.test(ch))return '<span class="sp"> </span>';const k=qzExKey(li,ci),em=D.W.mk[k]||'',ez=!!D.W.kz[k],ep=D.pw[k],am=A.mk[ci]||'',az=!!A.kz[ci],ap=A.pn[ci];
    let st='',tip='';
    if(E.done){const okM=em===am,okZ=ez===az,okP=(ap||'')===(ep||'');const bad=!okM||!okZ||!okP;if(bad)err++;
      const miss=(em&&!am)||(ez&&!az)||(ep&&!ap),wrong=(am&&am!==em)||(az&&!ez)||(ap&&ap!==ep);st=!(em||ez||ep||am||az||ap)?'':bad?(wrong?' xw':' xm'):' xo';
      if(bad){const M=MK.find(x=>x[0]===em);tip=`<b class="xa">${M?M[1]:''}${ez?'😬':''}${!M&&!ez&&!ep?'不用標':''}</b>`}}
    const hn=!E.done&&qzExLv()==='easy'&&(em||ez)?' xhn':'';const M=MK.find(x=>x[0]===am);const see=!ep&&D.pa[k]&&qzExSee()?`<em class="xs">${qzNs(D.pa[k]).map(qzSol).join('<s>→</s>')}</em>`:'';const blank=ep?`<em class="xp${E.sel===ci?' on':''}" data-x="pn" data-ci="${ci}">${ap?qzNs(ap).map(qzSol).join('<s>→</s>'):'＿'}${E.done&&ap!==ep?`<u>${qzNs(ep).map(qzSol).join('→')}</u>`:''}</em>`:'';
    return `<span class="xc ${am||(az?'k':'')}${az&&am?' kz':''}${st}${hn}" data-x="ch" data-ci="${ci}">${esc(ch)}${M?`<i>${M[1]}</i>`:''}${az?'<i class="kzi">😬</i>':''}${tip}${blank}${see}</span>`}).join('');
  const brushes=MK.map(([k,ic,n])=>`<button data-x="br" data-b="${k}" class="${k}${E.br===k?' on':''}">${ic} ${n}</button>`).join('')+`<button data-x="br" data-b="e" class="e${E.br==='e'?' on':''}">⌫ 擦掉</button>`;
  const pad=E.sel!=null&&!E.done?`<div class="xk">${[1,2,3,4,5,6,7].map(n=>`<button data-x="kd" data-v="${n}">${n}</button>`).join('')}<button data-x="ko" data-v="'">高音 ̇</button><button data-x="ko" data-v=".">低音 ̣</button><button data-x="kf">♭</button><button data-x="kn">＋下一個音</button><button data-x="kb">⌫</button><button data-x="kx">好</button></div>`:'';
  E.lastErr=err;const res=E.done?(err===0?'<p class="xr ok">✓ 全對！</p>':`<p class="xr ${err<=2?'mid':'bad'}">${err<=2?'△':'✗'} 錯 ${err} 個字　綠＝對、黃＝漏掉、紅＝標錯，小字是正確答案</p>`):`<p class="xr">${qzExLv()==='easy'?'黃底線的字要標記號，':''}先選筆、再點字${qzExLv()==='pitch'?'；有「＿」的字要填音高（點它會跳出數字鍵）':''}</p>`;
  el.innerHTML=`<div class="xbox"><div class="xh"><b>✍️ 記號筆試</b><span>第 ${i+1} / ${D.lines.length} 句</span><span class="xlv">${[['easy','初階・提示字'],['mid','中階'],['pitch','高階＋音高']].map(([k,n])=>`<button data-x="lv" data-v="${k}" class="${qzExLv()===k?'on':''}">${n}</button>`).join('')}</span>${Object.keys(D.pa).length?`<button data-x="see" class="xsee${qzExSee()?' on':''}">🎵 音高${qzExSee()?'・顯示':'・不顯示'}</button>`:''}<button data-x="close">✕ 關閉</button></div>
    <div class="xl">${chars}</div>${E.done?'':`<div class="xb qz-brush">${brushes}</div>`}${pad}${res}
    <div class="xn">${E.done?`<button data-x="again">再考一次這句</button>${i<D.lines.length-1?'<button data-x="next" class="go">下一句 →</button>':(qzExNext()>=0?'<button data-x="close">回題目頁</button><button data-x="nextq" class="go">下一題 →</button>':'<button data-x="close" class="go">考完了</button>')}`:'<button data-x="check" class="go">對答案</button>'}</div></div>`}
function qzExClick(e){const t=e.target.closest('[data-x]');const E=Q&&Q.ex;if(!t||!E)return;const x=t.dataset.x,li=E.D.lines[E.i],A=E.ans[li];
  if(x==='close'){qzExClose();return}
  if(x==='see'){qzLS('scene-qexsee',qzExSee()?'0':'1');qzExDraw();return}
  if(x==='lv'){qzLS('scene-qexlv',t.dataset.v);const q=E.q;if(!qzExData(q).lines.length){qzExClose();qzRender();qzHint('這題在這個難度沒有要考的（只有音高）');return}qzExOpen(q);qzRender();return}
  if(x==='nextq'){const j=qzExNext();if(j<0)return;qzExClose();qzGo(j);const q=Q.list[Q.i];if(q&&q.cat!=='exam')setTimeout(()=>qzExOpen(Q.list[Q.i]),60);return}
  if(x==='br'){E.br=t.dataset.b;qzExDraw();return}
  if(x==='pn'){if(E.done)return;E.sel=+t.dataset.ci;qzExDraw();return}
  if(x==='ch'){if(E.done)return;const ci=+t.dataset.ci;if(E.br==='e'){delete A.mk[ci];delete A.kz[ci];delete A.pn[ci]}else if(E.br==='k'){if(A.kz[ci])delete A.kz[ci];else A.kz[ci]=1}else{if(A.mk[ci]===E.br)delete A.mk[ci];else A.mk[ci]=E.br}qzExDraw();return}
  const ci=E.sel,cur=ci!=null?(A.pn[ci]||''):'';
  if(x==='kd'&&ci!=null){const v=t.dataset.v;if(!cur||cur.endsWith('-'))A.pn[ci]=cur+v;else{const a=cur.split('-');a[a.length-1]=v;A.pn[ci]=a.join('-')}qzExDraw();return}
  if(x==='kf'&&ci!=null&&cur&&!cur.endsWith('-')){const a=cur.split('-'),l=a[a.length-1];a[a.length-1]=l.startsWith('b')?l.slice(1):'b'+l;A.pn[ci]=a.join('-');qzExDraw();return}
  if(x==='ko'&&ci!=null&&cur){const a=cur.split('-'),l=a[a.length-1].replace(/[.']$/,'');a[a.length-1]=a[a.length-1].endsWith(t.dataset.v)?l:l+t.dataset.v;A.pn[ci]=a.join('-');qzExDraw();return}
  if(x==='kn'&&ci!=null&&cur&&!cur.endsWith('-')){A.pn[ci]=cur+'-';qzExDraw();return}
  if(x==='kb'&&ci!=null){const v=cur.replace(/-$/,'').split('-');v.pop();if(v.length)A.pn[ci]=v.join('-');else delete A.pn[ci];qzExDraw();return}
  if(x==='kx'){if(ci!=null&&A.pn[ci])A.pn[ci]=A.pn[ci].replace(/-$/,'');E.sel=null;qzExDraw();return}
  if(x==='check'){Object.keys(A.pn).forEach(k=>{A.pn[k]=A.pn[k].replace(/-$/,'')});E.sel=null;E.done=true;qzExDraw();const n=E.lastErr||0,g=qzGl(E.q,li);qzSet('X'+g,{res:n===0?'ok':n<=2?'some':'bad'});return}
  if(x==='again'){E.ans[li]={mk:{},kz:{},pn:{}};E.done=false;E.sel=null;qzExDraw();return}
  if(x==='next'){E.i++;E.done=false;E.sel=null;qzExDraw();return}}

// ---------- 連唱頁：點句號選一句，直接改它的「單句」結果（和單句題同步） ----------
function qzLresRow(q){const P=Q.lpick;if(q.cat!=='pitch'||!P||P.id!==q.id||qzText(q).length<2)return '';const g=qzGl(q,P.li),cur=qzLatest()['L'+g],R=QCAT.pitch.res;
  return `<div class="qz-res qz-lres"><span>第 ${P.li+1} 句（單句）<small>點了就同步到那句的單句題</small></span>${Object.keys(R).map(k=>`<button data-q="lres" data-v="${k}" class="${k}${cur===k?' on':''}">${R[k]}</button>`).join('')}<button data-q="lpx" class="qz-lpx" title="不選這句">✕</button></div>`}
function qzLresSet(g,v){const A=qzAll(),T=A[key]=A[key]||{},D=T[qzDay()]=T[qzDay()]||{},re=new RegExp('^L'+g+'[ftjh]?$');
  const bq=(Q.bank||(Q.bank=qzBank())).find(x=>x.cat==='pitch'&&x.l===g&&/^L/.test(x.id)),ids=new Set(Object.keys(D).filter(k=>re.test(k)));if(bq)ids.add(bq.id);if(!ids.size)ids.add('L'+g);
  ids.forEach(id=>{D[id]=Object.assign(D[id]||{},{res:v})});try{localStorage.setItem(QZK,JSON.stringify(A))}catch(e){}}

// ---------- 🔁 相似段落：用簡譜比，旋律一樣/很像的 Part 放一起，不一樣的音標出來 ----------
const QSIMNOTE={houlai:[
  ['副歌前半 vs 後半（開場、7、9、10 都有）','前半「後來」從 3 起、後半「後來」低三度從 1 起；前半「學會了」3 4 3 上去又下來，後半「眼淚中」3 4 5 一路往上；前半結尾「人海」懸在 7̣，後半「不再」落回 1。口訣：前半懸著、後半落地。'],
  ['第 10 段的尾巴','「永遠不會再重來」的「會 → 再」是 5̣ 跳 5，一整個八度，整首最大的跳。「有一個男孩」1 直接跳 4，「愛著那個女孩」一級一級走回 1。'],
  ['導歌（6、8）','「你都如何」的「都 → 如」6̣ 跳 4 是最難的一下；「不寂寞」停在 2，下一句副歌從 3 開始，就是 6→7、8→9 的接口。']]};
function qzPartTok(s0){const L=qzLines(s0),o=[];L.forEach((_,i)=>{const g=lineOff(s0)+i,q=qzQ('L'+g);if(!q)return;const N=qzNotes(q);const T=[...(qzAllLines()[g]||'')];let k=0;
  T.forEach((ch,ci)=>{if(/\s/.test(ch)||!qzNorm(ch))return;const w=N&&N.w[k++];o.push({li:i,ci,ch,n:w?w[1]:null,b:w?w[2]:.5})})});return o}
function qzLcsMap(a,b){const m=a.length,n=b.length,d=Array.from({length:m+1},()=>new Uint16Array(n+1));for(let i=1;i<=m;i++)for(let j=1;j<=n;j++)d[i][j]=a[i-1]===b[j-1]?d[i-1][j-1]+1:Math.max(d[i-1][j],d[i][j-1]);
  const ma=new Array(m).fill(false),mb=new Array(n).fill(false);let i=m,j=n;while(i&&j){if(a[i-1]===b[j-1]){ma[i-1]=mb[j-1]=true;i--;j--}else if(d[i-1][j]>=d[i][j-1])i--;else j--}return {k:d[m][n],ma,mb}}
function qzSimGroups(){const sc=SCENES[key],P=sc.steps.map((_,s0)=>({s:s0,t:qzLines(s0).length?qzPartTok(s0):[]})).filter(x=>x.t.length&&x.t.every(c=>c.n)),par=P.map((_,i)=>i),f=i=>par[i]===i?i:(par[i]=f(par[i]));
  const sim={};for(let i=0;i<P.length;i++)for(let j=i+1;j<P.length;j++){const a=P[i].t.map(c=>c.n),b=P[j].t.map(c=>c.n),{k}=qzLcsMap(a,b),r1=k/Math.max(a.length,b.length),r2=k/Math.min(a.length,b.length);
    if(r1>=.8||(r2>=.9&&Math.min(a.length,b.length)>=8)){par[f(j)]=f(i);sim[i+'-'+j]=r1}}
  const G={};P.forEach((x,i)=>{(G[f(i)]=G[f(i)]||[]).push(x)});return Object.values(G).filter(g=>g.length>1)}
function qzSimName(g){const sc=SCENES[key],c={};g.forEach(x=>{const n=sc.steps[x.s].sec;if(n!=='開場')c[n]=(c[n]||0)+1});const n=Object.keys(c).sort((x,y)=>c[y]-c[x])[0]||sc.steps[g[0].s].sec;return n.replace(/^最後/,'')}
function qzSimHtml(){const sc=SCENES[key];let G=[];try{G=Q.simGs=qzSimGroups()}catch(e){G=Q.simGs=[]}const cur=Q.simG!=null&&G[Q.simG]?Q.simG:null;
  const grp=(g,gi,full)=>{const ref=g[0].t.map(c=>c.n);const cols=g.map(x=>{const {ma,mb}=qzLcsMap(ref,x.t.map(c=>c.n)),ok=x===g[0]?ma.map(()=>true):mb,allok=ok.every(Boolean),same=allok&&x.t.length===ref.length;
      const lines=[];x.t.forEach((c,i)=>{(lines[c.li]=lines[c.li]||[]).push(`<span class="sc${ok[i]?'':' df'}"><b>${esc(c.ch)}</b><i>${qzNs(c.n).map(qzSol).join('')}</i></span>`)});
      const pa=`sim${x.s}`,pt=`simt${x.s}`,on=v=>Q.act===v&&(S.playing||Q.slow)?' on':'';
      const mkn=qzSimMkN(x.s),cp=full&&x!==g[0]?`<button data-q="simcp" data-f="${g[0].s}" data-s="${x.s}">📋 套用 Part ${g[0].s+1} 的記號</button>`:'';
      const tools=full?`<div class="qz-stl"><button data-q="simplay" data-s="${x.s}" class="${on(pa)}">${on(pa)?'⏹ 停':Q.simLi!=null&&qzLines(x.s)[Q.simLi]!=null?`▶ 第 ${Q.simLi+1} 句`:'▶ 原曲'}</button><button data-q="simtone" data-s="${x.s}">🎹 鋼琴</button><button data-q="simgo" data-s="${x.s}" class="go">✏️ 練這段</button>${cp}<span class="mkn">記號 ${mkn} 個</span></div>`:'';
      return `<div class="qz-scol"><h5><b>${x.s+1}</b> ${esc(sc.steps[x.s].sec)}<small>${x===g[0]?'基準':same?'旋律一樣':allok?(x.t.length<ref.length?'旋律一樣（是基準的一部分）':'旋律一樣，另外多了一段'):'紅字＝跟基準不一樣'}</small></h5>${tools}${lines.map((l,li)=>l?`<p${full?` data-q="simln" data-li="${li}" class="sl${Q.simLi===li?' on':''}"`:''}>${l.join('')}</p>`:'').join('')}</div>`}).join('');
    return `<div class="qz-sg"><h4>${full?'':`<button data-q="simg" data-g="${gi}" class="qz-sgo">${esc(qzSimName(g))}組 ›</button>`}Part ${g.map(x=>x.s+1).join('、')}${full?`<button data-q="simalt" class="qz-salt${Q.act==='simalt'?' on':''}">${Q.act==='simalt'?`⏹ 停${Q.who?'・正在放 '+Q.who:''}`:'🔁 輪流聽'}</button><button data-q="simmix" class="qz-salt${Q.act==='simmix'?' on':''}">${Q.act==='simmix'?'⏹ 停':'🎧 疊在一起聽'}</button>${Q.simMsg?`<span class="qz-smsg">✓ ${esc(Q.simMsg)}${Q.simUndo?' <button data-q="simundo">↩ 復原</button>':''}</span>`:''}<span class="qz-ssel">${Q.simLi!=null?`只聽第 ${Q.simLi+1} 句 <button data-q="simln" data-li="-1">✕ 整段</button>`:'點某一句＝只比那一句'}</span>`:''}</h4><div class="qz-scols" style="grid-template-columns:repeat(${g.length},minmax(0,1fr))">${cols}</div></div>`};
  const tabs=`<div class="qz-stabs"><button data-q="simg" data-g="-1" class="${cur==null?'on':''}">差異總表</button>${G.map((g,i)=>`<button data-q="simg" data-g="${i}" class="${cur===i?'on':''}">${esc(qzSimName(g))}組<small>${g.map(x=>x.s+1).join('·')}</small></button>`).join('')}</div>`;
  return `${qzNav('sim','🔁 '+esc(sc.title))}<div class="qz-sim">${G.length?tabs:''}<p class="qz-n">${cur==null?'用簡譜自動找旋律一樣或很像的 Part；紅字＝音跟第一段不一樣。點上面的分頁可以聽、彈鋼琴音、直接練。':'每段都可以 ▶ 聽原曲、🎹 聽鋼琴音、✏️ 直接進去練（錄音、比一比都在裡面）。紅字＝跟第一段不一樣的音。'}</p>
    ${G.length?(cur==null?G.map((g,i)=>grp(g,i,false)).join(''):grp(G[cur],cur,true)):'<p class="qz-tip">這首還沒有簡譜，或找不到相似的段落。</p>'}</div>`}
function qzSimStop(){clearTimeout(Q.simT);Q.simT=null;qzSlowStop();sStop();Q.act=''}
function qzSimRng(s0){const li=Q.simLi;if(li!=null&&qzLines(s0)[li]!=null)return qzLineRange(lineOff(s0)+li);return qzWholeRange(s0)}
async function qzSimMix(g){qzSimStop();await sWake();const c=S.ctx,id=qzRef(),T=c.currentTime+.08,srcs=[];let len=0;
  for(const x of g){const [a,b]=qzSimRng(x.s),sg=qzSeg(id,Math.max(0,a-.1),b+.2);if(!sg||!sg.x.length)continue;const bf=c.createBuffer(1,sg.x.length,sg.sr);bf.copyToChannel(sg.x,0);
    const src=c.createBufferSource(),gn=c.createGain();const l0=S.lanes.find(z=>z.id===id);gn.gain.value=.8*(l0&&l0.vol!=null?l0.vol:1)*laneNorm(l0)/Math.sqrt(g.length);src.buffer=bf;src.connect(gn);gn.connect(qzMaster(c));src.start(T);srcs.push(src);len=Math.max(len,bf.duration)}
  if(!srcs.length)return;Q.act='simmix';Q.slow={srcs,t:setTimeout(()=>{if(!Q||!Q.slow||Q.slow.srcs!==srcs)return;Q.slow=null;Q.act='';qzRender()},len*1000+200)};qzRender()}
function qzSimPlay(s0,act){const [x,y]=qzSimRng(s0);qzPlay(act,qzOrig(),Math.max(0,x-.3),y+.3);Q.act=act;return (y-x+.6)/Math.max(.3,qzSpeed())}
// ---------- 📝 練習順序小紙條：浮動、可打勾 ----------
const QPLANK='scene-qplan';
const qzPlanAll=()=>{try{return JSON.parse(qzLS(QPLANK)||'{}')||{}}catch(e){return {}}};
const qzPlanOpen=()=>qzLS(QPLANK+'-open')==='1';
const QPCAT={pitch:'🎯 音準',lyr:'📝 歌詞',beat:'🥁 進拍',map:'🗺 架構'};
function qzPlanCat(){let c=Q&&Q.planCat||(Q&&(Q.home||Q.sim)?Q.hc:Q&&Q.paper&&Q.paper.cat)||'pitch';return QPCAT[c]?c:'pitch'}
const qzPlanKey=()=>{const c=qzPlanCat();return c==='pitch'?key:key+'|'+c};
function qzPlanDefault(){const sc=SCENES[key],ks=sc.steps.map((_,k)=>k).filter(k=>qzLines(k).length);const pos=qzTocPos(),colOf=p=>pos&&pos[p]?pos[p].c:0,cat=qzPlanCat();
  if(cat==='map')return ['整首架構（照順序）','整首架構（隨機）','歌詞猜段落（隨機）'];
  if(cat!=='pitch'){const cols={};ks.forEach(k=>{(cols[colOf(k)]=cols[colOf(k)]||[]).push(k)});const o=[];Object.values(cols).forEach(l=>l.forEach(k=>o.push(`Part ${k+1}`)));return o}
  if(key==='houlai')return ['Part 1 開場','Part 2','Part 3','Part 2–3 連唱','Part 4','Part 5','Part 6','Part 4–6 連唱','Part 7','Part 2–7 連唱','比較：開場、7、9、10（看 🔁 相似段落）','比較：6、8','Part 8–10 連唱','串接：Part 1–2 連唱'];
  const cols={};ks.forEach(k=>{(cols[colOf(k)]=cols[colOf(k)]||[]).push(k)});const o=[];Object.values(cols).forEach(l=>{l.forEach(k=>o.push(`Part ${k+1}`));if(l.length>1)o.push(`Part ${l[0]+1}–${l[l.length-1]+1} 連唱`)});o.push('比較相似段落（看 🔁 相似段落）');return o}
function qzPlanGet(){const A=qzPlanAll(),P=A[qzPlanKey()]||{};const o={items:P.items||qzPlanDefault(),rounds:P.rounds||[{done:P.done||{}}],cur:P.cur||0};if(o.cur>=o.rounds.length)o.cur=o.rounds.length-1;return o}
function qzPlanSave(P){const A=qzPlanAll();A[qzPlanKey()]={items:P.items,rounds:P.rounds,cur:P.cur};qzLS(QPLANK,JSON.stringify(A))}
function qzPlanToggle(){qzLS(QPLANK+'-open',qzPlanOpen()?'0':'1');Q.planEd=false;qzPlanDraw()}
const QPRE=/Part\s*(\d+)(?:\s*[–\-~]\s*(\d+))?/;
function qzPlanDraw(){let el=document.getElementById('qz-plan');if(!Q){el&&el.remove();return}
  if(!el){el=document.createElement('div');el.id='qz-plan';document.body.appendChild(el);el.addEventListener('click',qzPlanClick)}
  const op=qzPlanOpen();el.classList.toggle('open',op);if(!op){const P=qzPlanGet(),D=P.rounds[P.cur].done,n=P.items.filter(x=>D[x]).length;el.innerHTML=`<button data-p="x" class="ptab"><i>📝</i><b>練<br>習<br>單</b><small>${n}/${P.items.length}</small></button>`;return}
  const P=qzPlanGet(),R=P.rounds,c=P.cur,D=R[c].done,n=P.items.filter(x=>D[x]).length,last=c===R.length-1,all=n===P.items.length;
  const tabs=R.map((_,i)=>`<button data-p="rd" data-i="${i}" class="rd${i===c?' on':''}">${i+1}</button>`).join('');
  el.innerHTML=`<div class="ph"><b>📝 練習單</b><span class="sp"></span><button data-p="ed">${Q.planEd?'完成':'✏️ 改'}</button><button data-p="x" title="收起來">收起 》</button></div>
    <div class="pcat">${Object.keys(QPCAT).map(k=>`<button data-p="cat" data-c="${k}" class="${qzPlanCat()===k?'on':''}">${QPCAT[k]}</button>`).join('')}</div>
    <div class="prd"><span>回合</span>${tabs}<small>${n}/${P.items.length}</small></div>
    <p class="pr">每天：錯題 5 分 → 新進度 20 分 → 筆試 2 分${last?'':'・這是第 '+(c+1)+' 回合的紀錄'}</p>
    ${Q.planEd?`<textarea>${esc(P.items.join('\n'))}</textarea><p class="pr">一行一項；寫「Part 2」或「Part 2–3 連唱」會出現 ▶ 直接開始</p><button data-p="def" class="pl">回到預設</button>`:
    `<ol class="pl-list">${P.items.map((x,i)=>{const m=QPRE.exec(x),dots=R.length>1?`<em class="pd">${R.map((r,j)=>`<i class="${r.done[x]?'y':''}${j===c?' c':''}"></i>`).join('')}</em>`:'';
      return `<li class="${D[x]?'ok':''}" data-i="${i}"><i class="pg" aria-label="拖曳排順序">⠿</i><button data-p="ck" data-i="${i}" class="ck">${D[x]?'✓':''}</button><span>${esc(x)}${D[x]?`<small>${D[x].slice(5).replace('-','/')}</small>`:''}</span>${dots}${/相似/.test(x)?`<button data-p="sim" class="go">🔁</button>`:m||/架構/.test(x)?`<button data-p="go" data-i="${i}" class="go">▶</button>`:''}</li>`}).join('')}</ol>
    ${last?`<button data-p="new" class="pl${all?' nx':''}">${all?`🎉 這回合完成！開始第 ${R.length+1} 回合`:`＋ 開始第 ${R.length+1} 回合`}</button>`:''}${n&&last?'<button data-p="clr" class="pl">清掉這回合的勾</button>':''}`}`}
function qzPlanClick(e){const t=e.target.closest('[data-p]');if(!t||!Q)return;const a=t.dataset.p,P=qzPlanGet(),D=P.rounds[P.cur].done;
  if(a==='x'){qzPlanToggle();return}
  if(a==='ed'){if(Q.planEd){const v=document.querySelector('#qz-plan textarea').value.split('\n').map(x=>x.trim()).filter(Boolean);P.items=v.length?v:qzPlanDefault();qzPlanSave(P)}Q.planEd=!Q.planEd;qzPlanDraw();return}
  if(a==='def'){P.items=qzPlanDefault();qzPlanSave(P);Q.planEd=false;qzPlanDraw();return}
  if(a==='cat'){Q.planCat=t.dataset.c;Q.planEd=false;qzPlanDraw();return}
  if(a==='rd'){P.cur=+t.dataset.i;qzPlanSave(P);qzPlanDraw();return}
  if(a==='new'){P.rounds.push({done:{},start:qzDay()});P.cur=P.rounds.length-1;qzPlanSave(P);qzPlanDraw();qzHint(`第 ${P.cur+1} 回合開始：勾勾重來，成績和錯題都還在`);return}
  if(a==='clr'){P.rounds[P.cur].done={};qzPlanSave(P);qzPlanDraw();return}
  if(a==='ck'){const x=P.items[+t.dataset.i];if(D[x])delete D[x];else D[x]=qzDay();qzPlanSave(P);qzPlanDraw();return}
  if(a==='sim'){if(S.recd)return;sStop();Q.sim=true;Q.home=false;qzRender();return}
  if(a==='go'){if(S.recd)return;const it=P.items[+t.dataset.i],m=QPRE.exec(it);if(!m&&/架構|猜段落/.test(it)){Q.sim=false;sStop();Q.wo=false;Q.wk=/猜段落/.test(it)?'line':'whole';qzBegin('map','all',/隨機/.test(it)?'rand':'seq');return}if(!m)return;const x=+m[1]-1,y=m[2]!=null?+m[2]-1:null;Q.sim=false;sStop();
    if(y==null||y===x||qzPlanCat()!=='pitch'){if(!qzLines(x).length){qzHint('這個 Part 沒有歌詞');return}qzBegin(qzPlanCat(),x,'seq');return}
    const a0=Math.min(x,y),b0=Math.max(x,y);qzGrpSave('R',l=>l.some(g=>g[0]===a0&&g[1]===b0)?l:l.concat([[a0,b0]]));Q.bank=null;qzBegin('pitch','all','seq',[`R${a0}-${b0}`],0)}}
// 小紙條的項目：按住 ⠿ 上下拖曳
document.addEventListener('pointerdown',e=>{const g=e.target.closest&&e.target.closest('#qz-plan .pg');if(!g)return;e.preventDefault();e.stopPropagation();
  const row=g.closest('li'),list=row.parentNode;row.classList.add('dragging');
  const mv=ev=>{const y=ev.clientY;for(const r of [...list.children]){if(r===row)continue;const b=r.getBoundingClientRect();if(y>b.top&&y<b.bottom){list.insertBefore(row,y<b.top+b.height/2?r:r.nextSibling);break}}};
  const up=()=>{document.removeEventListener('pointermove',mv);document.removeEventListener('pointerup',up);document.removeEventListener('pointercancel',up);row.classList.remove('dragging');
    const P=qzPlanGet(),old=P.items;P.items=[...list.children].map(r=>old[+r.dataset.i]);qzPlanSave(P);qzPlanDraw()};
  document.addEventListener('pointermove',mv);document.addEventListener('pointerup',up);document.addEventListener('pointercancel',up)},{passive:false,capture:true});
function qzPlanDrag(el){el.addEventListener('pointerdown',e=>{if(!e.target.closest('.ph')||e.target.closest('button'))return;const r=el.getBoundingClientRect(),dx=e.clientX-r.left,dy=e.clientY-r.top;
  const mv=ev=>{el.style.left=Math.max(0,Math.min(innerWidth-60,ev.clientX-dx))+'px';el.style.top=Math.max(0,Math.min(innerHeight-40,ev.clientY-dy))+'px';el.style.right='auto'};
  const up=()=>{document.removeEventListener('pointermove',mv);document.removeEventListener('pointerup',up);qzLS(QPLANK+'-pos',JSON.stringify([el.style.left,el.style.top]))};
  document.addEventListener('pointermove',mv);document.addEventListener('pointerup',up)});
  try{const p=JSON.parse(qzLS(QPLANK+'-pos')||'null');if(p){el.style.left=p[0];el.style.top=p[1];el.style.right='auto'}}catch(e){}}
(()=>{const s=document.createElement('style');s.textContent=`
#qz-plan{position:fixed;right:0;top:120px;z-index:60;font-size:14px;color:#3a2e1c}
#qz-plan.open{width:280px;max-height:calc(100vh - 140px);overflow:auto;background:#fdf6e3;border-radius:10px 0 0 10px;box-shadow:-6px 8px 28px rgba(0,0,0,.45);padding:8px 10px 10px}
#qz-plan .ptab{writing-mode:vertical-rl;background:#fdf6e3!important;color:#3a2e1c;border:none!important;border-radius:10px 0 0 10px!important;padding:12px 6px!important;font-size:14px!important;font-weight:600;letter-spacing:.15em;box-shadow:-3px 4px 14px rgba(0,0,0,.4)}#qz-plan .ptab{writing-mode:horizontal-tb!important;display:flex;flex-direction:column;align-items:center;gap:4px;width:40px}#qz-plan .ptab i{font-style:normal;font-size:16px}#qz-plan .ptab b{font-size:15px;line-height:1.25}#qz-plan .ptab small{font-weight:400;color:#8a7650;letter-spacing:0;font-size:11px}
#qz-plan .ph{position:sticky;top:-8px;background:#fdf6e3;z-index:1;padding-top:4px;display:flex;align-items:center;gap:6px;padding-bottom:4px;border-bottom:1px dashed #c9b78f}#qz-plan .ph small{color:#8a7650}#qz-plan .sp{flex:1}
#qz-plan button{background:none;border:1px solid #c9b78f;border-radius:6px;color:#3a2e1c;padding:2px 7px;font-size:12px}
#qz-plan .pr{margin:5px 0;font-size:12px;color:#8a7650}#qz-plan ol{list-style:none;margin:0;padding:0}
#qz-plan li{display:flex;align-items:center;gap:7px;padding:4px 0;border-bottom:1px solid #eadfc4}#qz-plan li span{flex:1;line-height:1.3}#qz-plan li small{margin-left:6px;color:#8a7650;font-size:11px}
#qz-plan li.ok span{text-decoration:line-through;color:#9c8b69}#qz-plan .ck{width:22px;height:22px;padding:0;border:2px solid #8a7650;border-radius:5px;font-weight:700;color:#2f7d3a}#qz-plan li.ok .ck{background:#d9eccf;border-color:#2f7d3a}
#qz-plan .pg{font-style:normal;color:#b3a27c;cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none;padding:0 2px;font-size:16px}#qz-plan li.dragging{background:#f3e6c4}#qz-plan .pcat{display:flex;gap:3px;margin-top:6px}#qz-plan .pcat button{flex:1;padding:3px 0;font-size:12px}#qz-plan .pcat button.on{background:#3a2e1c;color:#fdf6e3;border-color:#3a2e1c}#qz-plan .prd{display:flex;align-items:center;gap:4px;margin-top:6px;font-size:12px;color:#8a7650}#qz-plan .prd small{margin-left:auto}#qz-plan .rd{width:24px;height:24px;padding:0;border-radius:50%}#qz-plan .rd.on{background:#3a2e1c;color:#fdf6e3;border-color:#3a2e1c}#qz-plan .pd{display:inline-flex;gap:2px}#qz-plan .pd i{width:7px;height:7px;border-radius:50%;border:1px solid #b3a27c}#qz-plan .pd i.y{background:#2f7d3a;border-color:#2f7d3a}#qz-plan .pd i.c{outline:1px solid #3a2e1c;outline-offset:1px}#qz-plan .pl.nx{background:#2f7d3a;color:#fff;border-color:#2f7d3a}#qz-plan .go{border-color:#d99a2b;color:#a3650c}#qz-plan textarea{width:100%;height:240px;font-size:14px;border:1px solid #c9b78f;border-radius:6px;background:#fffaf0;color:#3a2e1c;padding:6px}#qz-plan .pl{margin-top:6px}
.qz-planb.on{background:#fdf6e3!important;color:#3a2e1c!important}
.qz-sim{overflow:auto;max-height:calc(100% - 50px);padding-right:4px}.qz-snotes{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:8px 0}.qz-snote{background:rgba(242,194,123,.1);border:1px solid rgba(242,194,123,.35);border-radius:10px;padding:8px 10px;font-size:13px;line-height:1.5}.qz-snote b{display:block;color:#f2c27b;margin-bottom:2px}
.qz-stabs{display:flex;gap:6px;flex-wrap:wrap;margin:4px 0 6px}.qz-stabs button{border:1px solid var(--line);background:none;color:var(--text,#eee);border-radius:999px;padding:5px 14px;font-size:14px}.qz-stabs button small{margin-left:6px;color:var(--muted);font-size:11px}.qz-stabs button.on{background:#f2c27b;color:#2a1c06;border-color:#f2c27b}.qz-stabs button.on small{color:inherit;opacity:.75}.qz-sgo{margin-right:8px;border:1px solid #f2c27b;background:none;color:#f2c27b;border-radius:8px;padding:2px 10px;font-size:13px}.qz-salt{margin-left:12px;border:1px solid var(--line);background:none;color:var(--text,#eee);border-radius:8px;padding:3px 10px;font-size:13px;font-weight:400}.qz-salt.on{background:#e8806f;color:#fff}.qz-scol p.sl{cursor:pointer;border-radius:6px;padding:1px 3px;margin-left:-3px}.qz-scol p.sl.on{background:rgba(120,200,255,.18);box-shadow:inset 3px 0 0 #78c8ff}.qz-ssel{margin-left:12px;font-size:13px;font-weight:400;color:var(--muted)}.qz-ssel button{border:1px solid var(--line);background:none;color:var(--text,#eee);border-radius:8px;padding:2px 8px;font-size:12px;margin-left:4px}.qz-smsg{margin-left:12px;font-size:13px;font-weight:400;color:#7fd08a}.qz-smsg button{border:1px solid var(--line);background:none;color:var(--text,#eee);border-radius:8px;padding:2px 8px;font-size:12px}.qz-stl .mkn{margin-left:auto;align-self:center;font-size:11px;color:var(--muted)}.qz-stl{display:flex;flex-wrap:wrap;gap:4px;margin:2px 0 6px}.qz-stl button{border:1px solid var(--line);background:none;color:var(--text,#eee);border-radius:8px;padding:3px 8px;font-size:12px}.qz-stl button.on{background:#e8806f;color:#fff}.qz-stl button.go{border-color:#f2c27b;color:#f2c27b}.qz-sg{margin:10px 0 14px}.qz-sg h4{margin:0 0 6px;color:#f2c27b;font-size:15px}.qz-scols{display:grid;gap:10px}.qz-scol{background:rgba(255,255,255,.04);border:1px solid var(--line);border-radius:10px;padding:6px 8px}
.qz-scol h5{margin:0 0 4px;font-size:14px}.qz-scol h5 b{color:#f2c27b;margin-right:4px}.qz-scol h5 small{margin-left:6px;font-weight:400;color:var(--muted);font-size:11px}.qz-scol p{margin:0 0 4px;display:flex;flex-wrap:wrap;gap:1px 2px}
.qz-scol .sc{display:inline-flex;flex-direction:column;align-items:center;min-width:16px}.qz-scol .sc b{font-size:15px;font-weight:500}.qz-scol .sc i{font-style:normal;font-size:10px;color:var(--muted);white-space:nowrap}.qz-scol .sc.df b,.qz-scol .sc.df i{color:#ff8a78}.qz-scol .sc.df i{font-weight:700}
`;document.head.appendChild(s)})();

// 相似段落：把一段的記號照歌詞逐字對到另一段（歌詞一樣、分句不一樣也對得上）
function qzSimChars(s0){const o=[],off=lineOff(s0),A=qzAllLines();qzLines(s0).forEach((_,i)=>{const g=off+i;[...(A[g]||'')].forEach((ch,ci)=>{if(/\s/.test(ch)||!qzNorm(ch))return;o.push({k:g+':'+ci,ch:qzNorm(ch)})})});return o}
function qzSimMkN(s0){const {c}=qzW('pitch');return qzSimChars(s0).filter(x=>c.mk[x.k]||c.pn[x.k]||c.kz[x.k]).length}
function qzSimCopy(f,to){const a=qzSimChars(f),b=qzSimChars(to),{ma}=qzLcsMap(a.map(x=>x.ch),b.map(x=>x.ch));const {A,c}=qzW('pitch');
  // 依序把對到的字配對
  const m=a.length,n=b.length,d=Array.from({length:m+1},()=>new Uint16Array(n+1));for(let i=1;i<=m;i++)for(let j=1;j<=n;j++)d[i][j]=a[i-1].ch===b[j-1].ch?d[i-1][j-1]+1:Math.max(d[i-1][j],d[i][j-1]);
  let i=m,j=n,cnt=0;while(i&&j){if(a[i-1].ch===b[j-1].ch){const s=a[i-1].k,t=b[j-1].k;let hit=0;if(c.mk[s]&&!c.mk[t]){c.mk[t]=c.mk[s];hit=1}if(c.pn[s]&&!c.pn[t]){c.pn[t]=1;hit=1}if(c.kz[s]&&!c.kz[t]){c.kz[t]=1;hit=1}cnt+=hit;i--;j--}else if(d[i-1][j]>=d[i][j-1])i--;else j--}
  qzLS(QWK,JSON.stringify(A));Q.bank=null;return cnt}


// 歌詞題：對答案後，把音準那層的記號另外顯示一行（只看，不在這裡改）
function qzPmView(q){const W=qzMkOf(q,'pitch'),M=QMARKS.pitch,ln=[...qzText(q)[0]||''];const C={d:'#ff6b5e',u:'#5b9bff',w:'#f2c27b',r:'#b08cf0',a:'#7fd08a'};
  return `<p class="qz-pmv"><small>音準記號</small>${ln.map((ch,ci)=>{if(/\s/.test(ch))return ' ';const k='0:'+ci,m=W.mk[k],z=W.kz[k];if(!m&&!z)return `<span>${esc(ch)}</span>`;const ic=(M.find(x=>x[0]===m)||[])[1]||'';
    return `<span class="pm" style="--qc:${C[m]||'#e88fb4'}">${esc(ch)}<i>${ic}${z?'😬':''}</i></span>`}).join('')}</p>`}
(()=>{const s=document.createElement('style');s.textContent=`.qz-pmv{margin:6px 0 2px;font-size:26px;letter-spacing:.12em;color:#e9dfcc}.qz-pmv small{display:block;font-size:11px;letter-spacing:0;color:var(--muted);margin-bottom:10px}.qz-pmv .pm{position:relative;display:inline-block;box-shadow:inset 0 -3px 0 var(--qc)}.qz-pmv .pm i{position:absolute;left:50%;top:-14px;transform:translateX(-50%);font-style:normal;font-size:13px;color:var(--qc);letter-spacing:0;white-space:nowrap}`;document.head.appendChild(s)})();
