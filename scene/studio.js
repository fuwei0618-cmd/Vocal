const lsGet=k=>{try{return localStorage.getItem(k)}catch(e){return null}},lsSet=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
/* ---------- 錄音室：像 Cubasis 一樣，原曲／伴奏／人聲／我的聲音一條一條排開 ---------- */
// 所有聲音都用同一個 Web Audio 引擎排好時間一起播；錄音用 iPad 內建錄音器，錄完靠錄進去的喇叭聲對齊
// 手勢見下面「手勢」那段
const LATKEY='scene-lat-v1',STKEY='scene-studio-v1';
let S=null;
// 復原：拖錯位置、刪錯錄音都可以退回（存在這次打開的頁面裡）
const tkUndo=[];
const sGet=()=>{try{return +localStorage.getItem(LATKEY)||0}catch(e){return 0}};
function stPrefs(){let o={};try{o=JSON.parse(localStorage.getItem(STKEY)||'{}')||{}}catch(e){}return Object.assign({mute:{},vol:{},h:{}},o)}
function stSave(){if(!S)return;const o={mute:{},vol:{},h:{}};S.lanes.forEach(l=>{o.mute[l.id]=l.mute;o.vol[l.id]=l.vol;o.h[l.id]=l.h});try{localStorage.setItem(STKEY,JSON.stringify(o))}catch(e){}}
const LANE_NAME={orig:'原曲',inst:'伴奏',vocal:'原唱人聲',me:'我的聲音'};
async function openStudio(){
  if(typeof qzLog==='function')qzLog('打開錄音室');
  if(!au){hint('先在右上「⋯」放原曲或伴奏');hintT=setTimeout(()=>hint(''),2500);return}
  const wasPl=!au.paused;if(!wasPl)au.pause();closeMenu();if(rec)finishRec();
  const pf=stPrefs(),ids=[];
  if(have.orig)ids.push('orig');if(have.inst)ids.push('inst');if(hasVocal)ids.push('vocal');ids.push('me');
  const lanes=ids.map(id=>({id,name:LANE_NAME[id],buf:null,peaks:null,solo:false,
    mute:pf.mute[id]!=null?pf.mute[id]:(id==='me'?false:id==='vocal'?true:id!==track),
    vol:pf.vol[id]!=null?pf.vol[id]:1,h:pf.h[id]||(id==='me'?0:58)}));
  const [a,b]=secRange(cur),hasT=getTimes().length>1;
  const lp=hasT&&loopSec>=0,sel0=lp?loopRange():hasT?[a,b]:null;
  S={ctx:audioCtx(),lanes,dur:au.duration||0,sel:sel0,view:null,pos:hasT?Math.max(0,sel0[0]-2):au.currentTime,
     playing:false,srcs:[],gains:{},T:0,from:0,loop:lp,recd:null,selTake:null,bufs:new Map(),raf:0};
  const d=document.createElement('div');d.id='studio';d.innerHTML=`
    <div class="s-top"><button data-act="sx">← 歌詞</button><b>${esc(SCENES[key].title)}</b><span class="s-time" id="s-time">0:00</span></div>
    <div class="s-pic" style="background-image:url('${SCENES[key].img}')"><div class="s-lyr" id="s-lyr"></div></div>
    <div class="s-ruler" id="s-ruler"></div>
    <div class="s-lanes" id="s-lanes">${lanes.map(l=>`
      <div class="s-lane${l.id==='me'?' me':''}" data-l="${l.id}"><div class="s-h"><b>${l.name}</b><div class="s-ms"><button data-act="smute" data-l="${l.id}" aria-label="靜音">M</button><button data-act="ssolo" data-l="${l.id}" aria-label="只聽這條">S</button></div><input type="range" min="0" max="${l.id==='me'?3:1.5}" step=".05" value="${l.vol}" data-act="svol" data-l="${l.id}"></div><canvas data-l="${l.id}"></canvas></div>`).join('')}
      <div class="s-ph" id="s-ph"></div><div class="s-rb" id="s-rb" hidden></div>
    </div>
    <div class="s-take" id="s-take" hidden></div>
    <div class="s-bot">
      <div class="s-l"><button data-act="spic" id="s-picb">🖼 大畫面</button><button data-act="szoom" id="s-zoom">整首</button><button data-act="sloop" id="s-loop" class="on">🔁 重複</button><span class="s-key"><button data-act="skey" data-d="-1" aria-label="降半音">−</button><b id="s-keyv">${keyTxt(getKey())}</b><button data-act="skey" data-d="1" aria-label="升半音">＋</button></span></div>
      <div class="s-c"><button data-act="shome" aria-label="回到開頭">⏮</button><button data-act="srec0" class="s-rec0" aria-label="從頭錄">⏺ 從頭錄</button><button data-act="splay" class="s-pp" id="s-pp">▶</button><button data-act="srec" class="s-rec" id="s-rec" aria-label="錄音"><i></i></button></div>
      <div class="s-r"><button data-act="shq" id="s-hq" aria-label="錄音模式">🎙 原音</button><button data-act="simp" aria-label="匯入別的 App 錄的音檔">📥 匯入錄音</button><span class="s-tip" id="s-tip">點波形或歌詞選從哪裡開始錄</span></div>
    </div>
    <div class="s-msg" id="s-msg">載入中…</div>`;
  app.appendChild(d);document.body.classList.add('studio');
  sView0();sLayout();sHqBtn();
  try{
    await sLoadLanes();
    // 外面正在播：錄音室接著同一個時間點播下去，外面的播放器在同一刻停（不會斷）
    if(wasPl&&!au.paused&&S){const p=au.currentTime+.08;S.pos=p;sPlay(p);au.handoff(S.T)}else if(!au.paused)au.pause();
  }catch(e){sMsg('這首的音檔讀不出來');return}
  // 錄過的 take 在背景慢慢解開（新的先），不擋住畫面
  (async()=>{for(const k of takes.slice().reverse()){if(!S)return;await takeBuf(k);if(S)sDraw()}if(window.qzRender&&typeof Q!=='undefined'&&Q)try{qzRender()}catch(e){}})();
  if(!S.view)sView0();sMsg('');sLayout();addEventListener('resize',sLayout);
}
async function sLoadLanes(){
  // 播放器已經解開的（原曲、伴奏）先放上去，畫面馬上能用；人聲等其他軌在背景慢慢解
  const slow=[];
  for(const l of S.lanes){if(l.id==='me')continue;const buf=au&&au.bufs&&au.bufs[l.id];
    if(buf){l.buf=buf;l.peaks=peaksOf(buf);S.dur=Math.max(S.dur,buf.duration)}else slow.push(l)}
  sDraw();
  const S0=S,bg=(async()=>{for(const l of slow){
    const f=l.id==='inst'?await getFile(key+'|inst')||await getFile(key):await getFile(key+'|'+l.id);if(!f||S!==S0)continue;
    let buf;try{buf=await decodeHead(await playable(key+'|'+l.id,f,sMsg))}catch(e){continue}if(S!==S0)return;qzLog('（背景）'+(TRACK[l.id]||l.id)+'讀好了');
    if(l.id!==track&&buf.numberOfChannels>1)buf=toMono(buf);
    l.buf=buf;l.peaks=peaksOf(buf);S.dur=Math.max(S.dur,buf.duration);sDraw();
    if(typeof qzLaneReady==='function')try{qzLaneReady(l.id)}catch(e){}}})();
  if(!slow.some(l=>l.id==='inst'||l.id==='orig'))return;await bg   // 原曲／伴奏還沒解開的（很少見）才等
}
// 錄音室裡換 Key：停下來、每一軌重新變調，外面的播放器也換成新的 Key
async function sReloadKey(){
  if(!S||S.recd)return;const was=S.playing,p=sNow();sStop();
  try{if(au)await loadAudio(track,au.currentTime,false);await sLoadLanes()}catch(e){sMsg('變調失敗');return}
  if(!S)return;sMsg('');sHint(`現在是 ${keyTxt(getKey())}`);if(was)sPlay(p);
}
// 重複範圍跟外面同步：錄音室🔁開著＋有選範圍＝外面也重複同樣幾段
function sSyncLoop(){loopA=loopB=null;if(S.sel&&S.loop){loopSec=secAt(S.sel[0]+.05);loopEnd=Math.max(loopSec,secAt(S.sel[1]-.3))}else loopSec=loopEnd=-1}
function sHqBtn(){const b=document.getElementById('s-hq');if(!b)return;const raw=lsGet('scene-recmode-v1')!=='ec';b.classList.toggle('on',raw);b.textContent=raw?'🎙 原音':'📞 通話模式'}
function toMono(b){const o=S.ctx.createBuffer(1,b.length,b.sampleRate),d=o.getChannelData(0),c0=b.getChannelData(0),c1=b.getChannelData(1);for(let i=0;i<b.length;i++)d[i]=(c0[i]+c1[i])/2;return o}
function closeStudio(){
  if(!S)return;if(S.recd)sRecStop(true);
  let p,hand=false;
  if(S.playing&&au&&!S.recd){  // 錄音室正在播：回到外面接著播，同一刻交棒
    const T=S.ctx.currentTime+.08;p=sNow()+.08;au.playAt(p,T);hand=true;
    S.srcs.forEach(s=>{try{s.stop(T)}catch(e){}});const gs=Object.values(S.gains);setTimeout(()=>gs.forEach(g=>{try{g.disconnect()}catch(e){}}),500);
    S.srcs=[];S.gains={};S.playing=false;cancelAnimationFrame(S.raf);S.raf=0;S.pos=p}
  else sStop();
  stSave();p=S.pos;removeEventListener('resize',sLayout);
  const d=document.getElementById('studio');if(d)d.remove();document.body.classList.remove('studio','studio-big');S=null;
  if(au){if(!hand)au.currentTime=p;show(secAt(p+.05))}drawPlayer();
}
// 大畫面：軌道收成一條細的，情境圖撐滿；錄音時自動切過去，錄完回來
function sBig(){const d=document.getElementById('studio');if(!d)return;const on=!!(S.big||(S.recd&&!S.noBig));S.bigOn=on;d.classList.toggle('big',on);document.body.classList.toggle('studio-big',on);if(on){const p=sNow();show(secAt(p+.05),false);lightLine()}const b=document.getElementById('s-picb');if(b){b.classList.toggle('on',on);b.textContent=on?'🎚 軌道':'🖼 大畫面'}setTimeout(sLayout,320)}
// 錄音室裡的提示放在右下那行（原本的提示框會被錄音室蓋住，看起來像沒反應）
let sHintT=0;function sHint(t){const e=document.getElementById('s-tip');if(!e)return;clearTimeout(sHintT);e.textContent=t;e.classList.add('say');
  sHintT=setTimeout(()=>{e.classList.remove('say');e.textContent='點波形或歌詞選從哪裡開始錄'},5000)}
function sMsg(t){const e=document.getElementById('s-msg');if(e){e.textContent=t;e.hidden=!t}}
function peaksOf(buf){
  const hop=Math.round(buf.sampleRate*.02),n=Math.ceil(buf.length/hop),p=new Float32Array(n),ch=[];
  for(let c=0;c<Math.min(2,buf.numberOfChannels);c++)ch.push(buf.getChannelData(c));
  for(let i=0;i<n;i++){let m=0;const a=i*hop,b=Math.min(buf.length,a+hop);for(const d of ch)for(let j=a;j<b;j+=4){const v=d[j]<0?-d[j]:d[j];if(v>m)m=v}p[i]=m}
  return p;
}
async function takeBuf(k){if(S.bufs.has(k.id))return S.bufs.get(k.id);let b=null;try{b=await decodeHead(k.cblob&&typeof qzUseCl==='function'&&typeof Q!=='undefined'&&Q&&qzUseCl()?k.cblob:k.blob)}catch(e){}const v=b?{buf:b,peaks:peaksOf(b)}:null;S.bufs.set(k.id,v);return v}
// 看到的時間範圍
function sView0(){if(S.sel){const [a,b]=S.sel,pad=Math.max(2,(b-a)*.08);S.view=[Math.max(0,a-pad),Math.min(S.dur||b+pad,b+pad)]}else S.view=[0,S.dur||60]}
function sX(t,w){const [v0,v1]=S.view;return (t-v0)/(v1-v0)*w}
function sT(x,w){const [v0,v1]=S.view;return v0+x/w*(v1-v0)}
function cvs(){return [...document.querySelectorAll('#studio canvas')].filter(c=>c.offsetParent)}
function sLayout(){
  if(!S)return;
  // 軌道高度：歌的軌用記住的高度，我的聲音填滿剩下的
  document.querySelectorAll('#studio .s-lane').forEach(el=>{const l=S.lanes.find(x=>x.id===el.dataset.l);el.style.flex=l.id==='me'?'1 1 0':`0 0 ${l.h}px`});
  cvs().forEach(c=>{const r=c.getBoundingClientRect(),dpr=devicePixelRatio||1;c.width=Math.max(1,r.width*dpr);c.height=Math.max(1,r.height*dpr)});
  sDraw();
}
// 每個時間點用最新的那次錄音；kd＝這次錄音要往前後挪多少（自動對齊＋手動微調）
const kd=k=>(k.adj||0)-sGet();
function sCover(){
  const out=[],ks=takes.slice().sort((x,y)=>y.at-x.at),taken=[];
  for(const k of ks){if(S.bufs.get(k.id)===null)continue;const d=kd(k),A=k.start+d,B=k.end+d;let segs=[[A,B]];
    for(const [a,b] of taken)segs=segs.flatMap(([x,y])=>b<=x||a>=y?[[x,y]]:[...(a>x?[[x,a]]:[]),...(b<y?[[b,y]]:[])]);
    segs.forEach(([x,y])=>{if(y-x>.02)out.push({k,a:x,b:y,o:A-(k.lead||0)})});taken.push([A,B]);}
  return out;
}
const audible=l=>{const anySolo=S.lanes.some(x=>x.solo);return anySolo?l.solo:!l.mute};
function sDraw(){
  if(!S)return;
  const t=getTimes(),ru=document.getElementById('s-ruler'),c0=cvs()[0];if(!ru||!c0)return;const W=c0.clientWidth,[v0,v1]=S.view;
  ru.style.marginLeft=(c0.getBoundingClientRect().left-ru.parentNode.getBoundingClientRect().left)+'px';
  ru.innerHTML=t.length>1?SCENES[key].steps.map((st,i)=>{const a=t[i]!=null?t[i]:0,b=t[i+1]!=null?t[i+1]:S.dur;if(b<v0||a>v1)return '';const x=Math.max(0,sX(a,W)),x2=Math.min(W,sX(b,W));
    const on=S.sel&&Math.abs(S.sel[0]-a)<.01;return `<button data-act="ssec" data-i="${i}" class="${on?'on':''}" style="left:${x}px;width:${Math.max(0,x2-x-2)}px">${esc(st.sec)}</button>`}).join(''):'<span class="s-nosec">還沒對拍，沒有段落可選；直接點波形決定從哪裡開始</span>';
  const wave=(g,w,h,pk,t0,a,b,col)=>{const y0=h/2;g.fillStyle=col;
    const xa=Math.max(0,Math.floor(sX(a,w))),xb=Math.min(w,Math.ceil(sX(b,w)));
    for(let x=xa;x<xb;x++){const ta=sT(x,w)-t0,tb=sT(x+1,w)-t0;let m=0;for(let i=Math.max(0,Math.floor(ta/.02));i<=Math.min(pk.length-1,Math.floor(tb/.02));i++)if(pk[i]>m)m=pk[i];
      const hh=Math.max(1,Math.min(1,m*1.6)*h*.46);g.fillRect(x,y0-hh,1,hh*2)}};
  cvs().forEach(c=>{const l=S.lanes.find(x=>x.id===c.dataset.l),g=c.getContext('2d'),w=c.width,h=c.height;g.clearRect(0,0,w,h);
    if(S.sel){g.fillStyle='rgba(242,194,123,.10)';const x=sX(S.sel[0],w),x2=sX(S.sel[1],w);g.fillRect(x,0,x2-x,h)}
    const on=audible(l);
    if(l.id!=='me'){if(l.peaks)wave(g,w,h,l.peaks,0,0,S.dur,on?(l.id==='vocal'?'rgba(140,200,255,.8)':'rgba(242,194,123,.75)'):'rgba(255,255,255,.16)');return}
    sCover().forEach(({k,a,b,o})=>{const v=S.bufs.get(k.id),x=sX(a,w),x2=sX(b,w);
      g.fillStyle=S.selTake===k.id?'rgba(255,138,128,.3)':'rgba(255,138,128,.12)';g.fillRect(x,2,x2-x,h-4);
      if(v)wave(g,w,h,v.peaks,o,a,b,on?'#ff8a80':'rgba(255,255,255,.18)')});
    if(!takes.length&&!S.recd){const dpr=devicePixelRatio||1;g.fillStyle='rgba(255,255,255,.35)';g.font=`${13*dpr}px sans-serif`;g.fillText('按下面紅色的鍵開始錄',12*dpr,h/2+5*dpr)}});
  const z=document.getElementById('s-zoom');z.textContent=S.view[0]>0.5||S.view[1]<S.dur-.5?'整首':'放大這段';z.disabled=!S.sel&&!(S.view[0]>0.5||S.view[1]<S.dur-.5);
  document.getElementById('s-loop').classList.toggle('on',S.loop);
  document.querySelectorAll('#studio [data-act=smute]').forEach(b=>b.classList.toggle('on',S.lanes.find(x=>x.id===b.dataset.l).mute));
  document.querySelectorAll('#studio [data-act=ssolo]').forEach(b=>b.classList.toggle('on',S.lanes.find(x=>x.id===b.dataset.l).solo));
  sHead();sTake();
}
function sNow(){return S.playing?S.from+(S.ctx.currentTime-S.T):S.pos}
function sHead(){
  if(!S)return;const p=sNow(),c=cvs()[0];if(!c)return;
  const x=c.offsetLeft+sX(p,c.clientWidth),ph=document.getElementById('s-ph');ph.style.transform=`translateX(${x}px)`;ph.style.display=x<c.offsetLeft-1||x>c.offsetLeft+c.clientWidth+1?'none':'';
  const tm=document.getElementById('s-time');if(tm)tm.textContent=`${mmss(p)} / ${mmss(S.dur)}`;
  // 錄音中：紅色區塊跟著長，不重畫波形（省力，錄音才不會被拖累）
  const rb=document.getElementById('s-rb');if(S.recd&&S.recd.from!=null){const me=document.querySelector('#studio canvas[data-l=me]'),a=Math.max(S.recd.keep,S.view[0]);
    rb.hidden=false;rb.style.left=(me.offsetLeft+sX(a,me.clientWidth))+'px';rb.style.top=me.offsetTop+'px';rb.style.height=me.clientHeight+'px';rb.style.width=Math.max(0,sX(p,me.clientWidth)-sX(a,me.clientWidth))+'px'}else rb.hidden=true;
  if(S.bigOn&&getTimes().length>1){const k=secAt(p+.05);if(k!==cur)show(k);lightLine()}
  const ly=document.getElementById('s-lyr');if(ly&&blocks){const s=secAt(p+.05),L=getLines(),off=lineOff(s);let k=-1;L.forEach((x,j)=>{if(x!=null&&p>=x-.3)k=j});
    const html=`<small>${esc(SCENES[key].steps[s].sec)}</small>`+(blocks[s]||[]).map((l,j)=>`<p class="${off+j===k?'on':off+j<k?'past':''}">${esc(l)}</p>`).join('');
    if(ly.dataset.h!==html){ly.innerHTML=html;ly.dataset.h=html}}
}
function sTake(){
  const e=document.getElementById('s-take');if(!e)return;const k=takes.find(x=>x.id===S.selTake);
  if(!k){e.hidden=true;return}e.hidden=false;
  const full=k.start<2&&k.end>S.dur*.85,adj=k.adj||0;
  e.innerHTML=`<span>這次錄音 ${mmss(k.start)}–${mmss(k.end)}${adj?`・已挪 ${adj>0?'晚':'早'} ${Math.abs(adj).toFixed(2)} 秒`:''}</span><button data-act="sauto">自動對齊</button><button data-act="sadj" data-d="-1">早一點</button><button data-act="sadj" data-d="1">晚一點</button><a class="btn" data-act="tdl" download="${esc(SCENES[key].title)}-${mmss(k.start).replace(':','')}.${/webm/.test(k.blob.type)?'webm':/wav/.test(k.blob.type)?'wav':'m4a'}" href="${URL.createObjectURL(k.blob)}">存到檔案</a>${full?'<button data-act="talign">用這次對歌詞拍</button>':''}<button data-act="sdel">🗑 刪掉</button><button data-act="sdesel">✕</button>`;
}
// 每首歌的音檔大小聲不一樣（流行歌的母帶特別大聲）。原音模式沒有消回音，喇叭的音樂會被錄進去，
// 所以錄音時把太大聲的音檔壓到同一個音量（只會變小、不會變大）
function laneRms(b){if(b._rms)return b._rms;const d=b.getChannelData(0),st=Math.max(1,Math.floor(d.length/200000));let sum=0,n=0;for(let i=0;i<d.length;i+=st){sum+=d[i]*d[i];n++}return b._rms=Math.sqrt(sum/Math.max(1,n))||1e-4}
const REC_RMS=.1;
// 測驗時各音軌響度對齊：原唱人聲、伴奏、原曲本身大小聲不同，切換模式時聽起來忽大忽小 → 都對齊到原曲（只算有聲音的地方）
function laneLoud(b){if(b._loud)return b._loud;const d=b.getChannelData(0),d1=b.numberOfChannels>1?b.getChannelData(1):d,st=Math.max(1,Math.floor(d.length/300000));let sum=0,n=0;
  for(let i=0;i<d.length;i+=st){const x=(d[i]+d1[i])/2;if(Math.abs(x)>.01){sum+=x*x;n++}}return b._loud=n>50?Math.sqrt(sum/n):laneRms(b)}
// 測驗時「我的聲音」也對齊到原曲響度（哼唱錄起來常常很小聲），最多放大 8 倍，後面接限幅器防爆音
function meNorm(){const r=S.lanes.find(z=>z.id==='orig'&&z.buf)||S.lanes.find(z=>z.id==='inst'&&z.buf);if(!r)return 1;let m=0;sCover().forEach(c=>{const v=S.bufs.get(c.k.id);if(v&&v.buf)m=Math.max(m,laneLoud(v.buf))});return m?Math.max(1,Math.min(8,laneLoud(r.buf)/m)):1}
// 測驗聽回放時整體放大（跟「跟伴奏唱」錄音時聽到的大小差不多），後面接壓縮器防爆音；每個 AudioContext 共用一組
function qzMaster(c){if(c._qzm)return c._qzm;const cp=c.createDynamicsCompressor();cp.threshold.value=-10;cp.knee.value=6;cp.ratio.value=12;cp.attack.value=.003;cp.release.value=.2;cp.connect(c.destination);const g=c.createGain();g.gain.value=2.5;g.connect(cp);return c._qzm=g}
function meOut(c,dest){if(typeof Q==='undefined'||!Q)return dest;const cp=c.createDynamicsCompressor();cp.threshold.value=-6;cp.knee.value=4;cp.ratio.value=20;cp.attack.value=.002;cp.release.value=.15;cp.connect(dest);return cp}
function laneNorm(l){if(typeof Q==='undefined'||!Q||!l||(l.id==='me'?false:!l.buf))return 1;if(l.id==='me')return meNorm();const r=S.lanes.find(z=>z.id==='orig'&&z.buf)||S.lanes.find(z=>z.id==='inst'&&z.buf);if(!r)return 1;const k=Math.max(.4,Math.min(3,laneLoud(r.buf)/laneLoud(l.buf)));const v=S.lanes.find(z=>z.id==='vocal'&&z.buf&&!z.mute);/* 原曲＋人聲軌一起放：原曲壓小、人聲放前面 */if(r.id==='orig'&&!r.mute&&v&&l.id==='orig')return k*.55;if(l.id==='vocal'&&r.id==='orig'&&!r.mute)return k*1.1;return k}
function sGains(){S.lanes.forEach(l=>{const g=S.gains[l.id];if(!g)return;let v=audible(l)?l.vol*laneNorm(l):0;if(v&&S.recd&&S.recd.raw&&!(typeof Q!=='undefined'&&Q)&&l.id!=='me'&&l.buf)v*=Math.min(1,REC_RMS/laneRms(l.buf));g.gain.value=v})}
// 切去別的 App（例如 IG 放音樂）再回來，iPad 的聲音引擎會卡住：先叫醒，叫不醒就換一個新的
async function sWake(){if(ctxStale&&!S.playing&&!S.recd){S.ctx=audioCtx()}let c=S.ctx;if(c.state==='running')return;
  try{await Promise.race([c.resume(),new Promise(r=>setTimeout(r,400))])}catch(e){}
  if(S.ctx.state!=='running'){try{const old=actx;actx=null;S.ctx=audioCtx();if(old&&old!==S.ctx&&old.close)old.close()}catch(e){}
    try{await Promise.race([S.ctx.resume(),new Promise(r=>setTimeout(r,400))])}catch(e){}}}
function sPlay(from,again){
  if(!again&&(ctxStale||S.ctx.state!=='running')){sWake().then(()=>{if(S)sPlay(from,1)});return}
  sStop();const c=S.ctx;if(c.state!=='running')c.resume();
  const T=c.currentTime+.08;S.T=T;S.from=from;S.playing=true;S.srcs=[];S.gains={};
  // 錄音時 iPad 會把喇叭壓小聲：錄音時整體放大 3 倍，再用壓縮器防爆音
  const inQ=typeof Q!=='undefined'&&Q;let out=c.destination;/* 題組：錄音時跟平常聽的時候走同一條、同樣大聲（她說前後音量不一樣） */if(inQ&&(!S.recd||S.recd.raw))out=qzMaster(c);if(S.recd&&!S.recd.raw){const cp=c.createDynamicsCompressor();cp.threshold.value=-10;cp.knee.value=6;cp.ratio.value=12;cp.attack.value=.003;cp.release.value=.2;
    const mg=c.createGain();mg.gain.value=3;mg.connect(cp);cp.connect(c.destination);out=mg;S.gains._m=mg;S.gains._c=cp}
  S.lanes.forEach(l=>{const g=c.createGain();g.connect(l.id==='me'?meOut(c,out):out);S.gains[l.id]=g;
    if(l.id!=='me'){if(l.buf&&from<l.buf.duration){const s=c.createBufferSource();s.buffer=l.buf;s.connect(g);s.start(T,from);S.srcs.push(s)}return}
    if(S.recd)return;  // 錄音時不放舊的錄音
    sCover().forEach(({k,a,b,o})=>{const v=S.bufs.get(k.id);if(!v||b<=from)return;const st=Math.max(a,from),off=st-o;if(off<0||off>=v.buf.duration)return;
      const s=c.createBufferSource();s.buffer=v.buf;s.connect(g);s.start(T+(st-from),off,b-st);S.srcs.push(s)})});
  sGains();document.getElementById('s-pp').textContent='❚❚';sLoop();
}
function sStop(){if(!S)return;if(S.playing)S.pos=Math.min(S.dur,sNow());S.srcs.forEach(s=>{try{s.stop()}catch(e){}});S.srcs=[];Object.values(S.gains).forEach(g=>{try{g.disconnect()}catch(e){}});S.gains={};S.playing=false;cancelAnimationFrame(S.raf);S.raf=0;const pp=document.getElementById('s-pp');if(pp)pp.textContent='▶';sHead()}
function sLoop(){
  S.raf=requestAnimationFrame(()=>{if(!S||!S.playing)return;const p=sNow();
    if(S.recd){if((S.recd.until&&p>=S.recd.until)||p>=S.dur){sRecStop();return}
      const tp=document.getElementById('s-tip');if(tp){const kb=S.recd.chunks.reduce((a,b)=>a+b.size,0)/1024|0;tp.textContent=S.recd.bad()?'⚠️ 麥克風被關掉了':`● 錄音中 ${mmss(Math.max(0,p-S.recd.p0))}　已收到 ${kb} KB`}}
    // 從範圍裡唱到範圍尾巴才繞回去；播放中剛選的範圍若在後面，就照常唱到那裡（音樂不中斷）
    else if(S.sel&&S.loop&&p>=S.sel[1]&&S.lastP!=null&&S.lastP<S.sel[1]&&S.lastP>=S.sel[0]-1.5){S.lastP=null;sPlay(Math.max(0,S.sel[0]-1));return}
    else if(S.stopAt&&p>=S.stopAt){S.stopAt=0;sStop();S.pos=S.sel?S.sel[0]:p;sHead();window.qzTick&&qzTick(-1);return}
    else if(p>=S.dur){sStop();S.pos=S.sel?S.sel[0]:0;sHead();window.qzTick&&qzTick(-1);return}
    S.lastP=p;sHead();window.qzTick&&qzTick(p);sLoop()});
}
// 錄音
// v112：iPad 網頁錄音一定會經過通話處理（音質差、忽大忽小），改用別的 App（GarageBand、Cubasis、語音備忘錄）錄好再匯入。
// 匯入的音檔從播放頭的位置開始放（播放頭在 0:00＝跟歌的開頭對齊），之後一樣可以拖、早一點／晚一點
function sImport(){
  if(S.recd)return;const inp=document.createElement('input');inp.type='file';inp.accept='audio/*,.m4a,.wav,.mp3,.aif,.aiff,.caf';
  inp.onchange=async()=>{const f=inp.files&&inp.files[0];if(!f)return;sStop();sMsg('讀取錄音…');
    let all;try{all=await decodeHead(f)}catch(e){sMsg('');alert('這個檔案讀不出來。GarageBand 請用「分享 → 歌曲 → 高品質」存成 m4a 或 wav 再匯入');return}
    sMsg('');const b=all.numberOfChannels>1?toMono(all):all,sr=b.sampleRate,d=b.getChannelData(0);
    const buf=S.ctx.createBuffer(1,d.length,sr);buf.copyToChannel(new Float32Array(d),0);
    const st=r2(S.pos<.5?0:S.pos);
    const take={id:Date.now(),blob:f.size<60e6?f:toWav(buf),start:st,lead:0,track,end:r2(st+buf.duration),at:Date.now(),heard:[track],adj:0,imp:1};
    takes.push(take);S.bufs.set(take.id,{buf,peaks:peaksOf(buf)});await saveTakes();
    S.selTake=take.id;sDraw();sTake();
    sHint(st?`匯入好了，從 ${mmss(st)} 開始放。對不準就按住波形左右拖`:'匯入好了，從歌的開頭對齊。對不準就按住波形左右拖，或按「早一點／晚一點」')};
  inp.click();
}
const ADJ_MAX=1.5;
function adjKey(){return lsGet('scene-recmode-v1')==='ec'?'scene-recadj-v1':'scene-recadj-raw-v1'}
async function sRecStart(){
  if(S.recd)return sRecStop();sStop();
  const m=mix();let st;
  // 她的 iPad 不開消除回音就錄成靜音（v43、v44、v47 都是），只能用 iPad 預設的錄音設定。
  // 之前關掉「自動音量」會讓大聲唱的地方爆掉（破音），所以全部用預設
  // 🎧 高音質：戴耳機時不需要消除回音，關掉 iPad 的通話處理（消回音、降噪、自動音量），聲音比較原汁原味
  // 如果這台 iPad 這樣會錄成靜音，錄完會自動切回一般模式
  // v111：她說一般模式聲音忽大忽小、音質差＝iPad 的「自動音量」跟「降噪」在搞鬼；一般模式只留消回音，其餘關掉
  // v115：她 iPad 測出來：原音模式（通話處理全關）其實有錄到，只是小 50 dB；用 Web Audio 直接收 PCM，再自己放大＝她說「起雞皮疙瘩」的音質。預設用原音，按鈕可切回通話模式
  const raw=lsGet('scene-recmode-v1')!=='ec',hq=raw,ec=!raw;
  // 背景播放把 iPad 的聲音模式設成「只播放」，那個模式不能用麥克風；錄音前要換成「播放＋錄音」
  try{if(navigator.audioSession)navigator.audioSession.type='play-and-record'}catch(e){}
  try{st=await navigator.mediaDevices.getUserMedia({audio:raw?{echoCancellation:false,noiseSuppression:false,autoGainControl:false,channelCount:1}:lsGet('scene-recplain-v1')==='1'?true:{echoCancellation:true,noiseSuppression:false,autoGainControl:false,channelCount:1}})}
  catch(e){alert('沒辦法用麥克風：到「設定 → Safari → 麥克風」允許，或重新打開再按一次');return}
  await sWake();const c=S.ctx;
  // 從播放頭開始錄（前面多播 2 秒預備）；播放頭在選的段落裡，唱到段尾自動停
  const p0=S.pos,keep=Math.max(0,p0-.3),from=Math.max(0,p0-(S.pre||2)),until=S.sel&&S.loop&&p0<S.sel[1]-.5?Math.min(S.dur,S.sel[1]+.5):0;
  // 用 iPad 自己的錄音器（MediaRecorder）錄，Web Audio 直接收麥克風在 iPad 上會收到一片靜音
  const type=['audio/mp4','audio/webm;codecs=opus','audio/webm'].find(t=>window.MediaRecorder&&MediaRecorder.isTypeSupported&&MediaRecorder.isTypeSupported(t))||'';
  const mr=raw?null:new MediaRecorder(st,Object.assign({audioBitsPerSecond:256000},type?{mimeType:type}:{}));
  const r={raw,pcm:[],ec,st,mr,type,chunks:[],t0:null,until,keep,from,p0,heard:S.lanes.filter(l=>l.id!=='me'&&l.buf&&audible(l)).map(l=>l.id)};S.recd=r;
  if(mr)mr.ondataavailable=e=>{if(e.data&&e.data.size)r.chunks.push(e.data)};
  const tr0=st.getAudioTracks()[0];r.bad=()=>!tr0||tr0.readyState==='ended'||tr0.muted;
  if(raw){const ms=c.createMediaStreamSource(st),sp=c.createScriptProcessor(4096,1,1),z=c.createGain();z.gain.value=0;
    sp.onaudioprocess=e=>{if(r.t0==null)r.t0=c.currentTime-4096/c.sampleRate;r.pcm.push(new Float32Array(e.inputBuffer.getChannelData(0)))};
    ms.connect(sp);sp.connect(z);z.connect(c.destination);r.sp=sp;r.ms=ms;r.z=z;r.sr=c.sampleRate;
    await new Promise(ok=>{const t=setInterval(()=>{if(r.t0!=null){clearInterval(t);ok()}},20);setTimeout(()=>{clearInterval(t);ok()},1500)})}
  else await new Promise(ok=>{mr.onstart=()=>{r.t0=c.currentTime;ok()};mr.start(1000);setTimeout(ok,1500)});
  if(r.t0==null)r.t0=c.currentTime;
  document.getElementById('s-rec').classList.add('on');document.getElementById('studio').classList.add('recording');sBig();
  sPlay(from);
}
async function sRecStop(cancel){
  const r=S&&S.recd;if(!r)return;S.recd=null;sStop();
  if(r.raw){try{r.ms.disconnect();r.sp.disconnect();r.z.disconnect()}catch(e){}}
  else{const done=new Promise(ok=>{r.mr.onstop=ok;setTimeout(ok,3000)});try{r.mr.stop()}catch(e){}await done}r.st.getTracks().forEach(t=>t.stop());
  document.getElementById('s-rec').classList.remove('on');document.getElementById('studio').classList.remove('recording');sBig();
  const T=S.T,c0=S.ctx;
  // 麥克風關掉後 iPad 又換回一般音訊設定，再換一個新的引擎
  try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}
  try{const old=actx;actx=null;S.ctx=audioCtx();old&&old.close&&old.close()}catch(e){}
  const tp=document.getElementById('s-tip');if(tp)tp.textContent='點波形或歌詞選從哪裡開始錄';
  if(cancel){sDraw();return}
  if(!r.raw&&!r.chunks.length){alert('iPad 的錄音器沒有給任何資料：請關掉 Vocal 重新打開再錄一次；如果還是一樣，告訴我');sDraw();return}
  sMsg('整理錄音…');
  let all;if(r.raw){let n=0;r.pcm.forEach(a=>n+=a.length);if(!n){sMsg('');alert('這次沒收到聲音，再錄一次試試');sDraw();return}
    const d=new Float32Array(n);let o=0;r.pcm.forEach(a=>{d.set(a,o);o+=a.length});r.pcm=null;
    // 原音很小聲：自己放大到最大聲的地方剛好不爆（最多放大 60 dB）
    let pk=0;for(let i=0;i<n;i++){const v=Math.abs(d[i]);if(v>pk)pk=v}const g=pk>0?Math.min(1000,.89/pk):1;for(let i=0;i<n;i++)d[i]*=g;
    all=S.ctx.createBuffer(1,n,r.sr);all.copyToChannel(d,0)}
  else try{all=await decodeHead(new Blob(r.chunks,{type:r.mr.mimeType||r.type||'audio/mp4'}))}catch(e){sMsg('');alert('這次錄音讀不出來，再錄一次試試');sDraw();return}
  sMsg('');
  // 錄音器開始的那一刻＝歌的第幾秒（之後再用錄進去的喇叭聲精準對齊）
  const sr=all.sampleRate,lat=Math.min(.5,(c0.outputLatency||0)+(c0.baseLatency||0)),start0=r.from+(r.t0-T)-lat,d0=all.getChannelData(0);
  let pk=0;for(let i=0;i<d0.length;i+=64){const v=Math.abs(d0[i]);if(v>pk)pk=v}
  if(pk<.002&&!r.raw){if(!r.ec){lsSet('scene-hq-v1','0');sHqBtn();alert('高音質模式在這台 iPad 錄不到聲音，已經切回一般模式，再錄一次就好');sDraw();return}
    if(lsGet('scene-recplain-v1')!=='1'){lsSet('scene-recplain-v1','1');alert('這台 iPad 用新的錄音設定錄不到聲音，已經換回原本的設定，再錄一次就好');sDraw();return}
    alert('錄到的是靜音：請到 iPad「設定 → Safari → 麥克風」確認是「允許」，再錄一次');sDraw();return}
  // 高音質沒有自動音量：太大聲會爆，提醒她
  if(!r.raw){let clip=0;for(let i=0;i<d0.length;i+=4)if(Math.abs(d0[i])>.98)clip++;if(clip>50)setTimeout(()=>sHint('有幾個地方太大聲爆掉了，麥克風離遠一點再錄'),300)}
  const cut=Math.max(0,Math.round((r.keep-start0)*sr)),data=new Float32Array(d0.subarray(cut));if(data.length<sr*.5){sDraw();return}
  const buf=S.ctx.createBuffer(1,data.length,sr);buf.copyToChannel(data,0);
  const take={id:Date.now(),blob:toWav(buf),start:r2(start0+cut/sr),lead:0,track,end:r2(start0+(cut+data.length)/sr),at:Date.now(),heard:r.heard,adj:0};
  takes.push(take);S.bufs.set(take.id,{buf,peaks:peaksOf(buf)});
  // 自動對不出來，就用她上次手動挪好的量
  // 她說自動對齊不準、先手動：新錄音不自動挪，直接套她上次手動拖好的量
  // 只套「對齊」那種小量（1.5 秒內）；拖很遠是在搬位置，不算對齊
  let lag=null;if(lsGet(adjKey())){const v=+lsGet(adjKey())||0;if(v&&Math.abs(v)<=ADJ_MAX){take.adj=v;lag=v}}await saveTakes();
  S.pos=Math.max(0,r.p0-1);S.selTake=take.id;sDraw();sTake();
  sHint(lag!=null?`錄好了，已經照你上次拖的量挪好。按 ▶ 聽聽看`:'錄好了。按住你的波形左右拖就能對齊，之後的錄音會照這個量');
}
// 自動對齊：
// 1. 錄音裡會有一點喇叭放出來的歌，跟原本的歌比對，找出差幾毫秒（最準）
// 2. 對不出來（戴耳機）就拿你的聲音跟原唱比開口的節奏
function sAutoAdj(k){
  const v=S.bufs.get(k.id);if(!v)return null;
  const env=(buf,t0,t1,dt,lvl)=>{const sr=buf.sampleRate,hop=Math.max(1,Math.round(sr*dt)),a=Math.max(0,Math.round(t0*sr)),n=Math.max(0,Math.floor((Math.min(buf.length,Math.round(t1*sr))-a)/hop)),e=new Float32Array(n),C=[];
    for(let c=0;c<Math.min(2,buf.numberOfChannels);c++)C.push(buf.getChannelData(c));
    for(let f=0;f<n;f++){let s=0;const b=a+f*hop;for(let i=b;i<b+hop;i++){let x=0;for(const d of C)x+=d[i];s+=x*x}e[f]=Math.log(1e-9+s/hop)}
    // lvl：比「哪裡有在唱」（音量起伏），不比開口瞬間；她跟著唱時這個最穩
    if(lvl){let mx=-Infinity;for(const x of e)if(x>mx)mx=x;for(let f=0;f<n;f++)e[f]=Math.max(e[f],mx-7)}
    const o=new Float32Array(n);if(lvl)o.set(e);else for(let f=1;f<n;f++)o[f]=Math.max(0,e[f]-e[f-1]);let m=0;for(const x of o)m+=x;m/=n||1;let q=0;for(let f=0;f<n;f++){o[f]-=m;q+=o[f]*o[f]}q=Math.sqrt(q/(n||1))||1;for(let f=0;f<n;f++)o[f]/=q;return o};
  const lagOf=(ref,dt,R,lvl,Z)=>{if(lvl)return lagLvl(ref,dt,R);const A=k.start,B=k.end,x=env(v.buf,0,v.buf.duration,dt,lvl),a0=Math.max(0,A-R),y=env(ref,a0,B+R,dt,lvl),base=Math.round((A-a0)/dt);
    let best=0,bv=-Infinity,sum=0,s2=0,cnt=0;
    for(let L=-Math.round(R/dt);L<=Math.round(R/dt);L++){let s=0,n=0;for(let i=0;i<x.length;i+=2){const j=i+base+L;if(j<0||j>=y.length)continue;s+=x[i]*y[j];n++}if(!n)continue;s/=n;sum+=s;s2+=s*s;cnt++;if(s>bv){bv=s;best=L}}
    if(!cnt)return null;const mu=sum/cnt,sd=Math.sqrt(Math.max(1e-9,s2/cnt-mu*mu));return (bv-mu)/sd>(Z||8)?best*dt:null};
  // 比「哪裡有在唱」：音量起伏的相關係數（0～1），最像的那個位置夠像（>0.25）就用
  const lagLvl=(ref,dt,R)=>{const A=k.start,B=k.end,x=env(v.buf,0,v.buf.duration,dt,true),a0=Math.max(0,A-R),y=env(ref,a0,B+R,dt,true),base=Math.round((A-a0)/dt),M=Math.round(R/dt);
    let best=0,bv=-2;const cs=new Map();for(let L=-M;L<=M;L++){let sxy=0,sx=0,sy=0,sxx=0,syy=0,n=0;
      for(let i=0;i<x.length;i++){const j=i+base+L;if(j<0||j>=y.length)continue;const a=x[i],b=y[j];sxy+=a*b;sx+=a;sy+=b;sxx+=a*a;syy+=b*b;n++}
      if(n<x.length*.6)continue;const c=(sxy-sx*sy/n)/Math.sqrt(Math.max(1e-9,(sxx-sx*sx/n)*(syy-sy*sy/n)));cs.set(L,c);if(c>bv){bv=c;best=L}}
    // 第二像的位置（離最佳 0.3 秒以外）不能差不多像，不然是節奏重複造成的假對齊
    let b2=-2;cs.forEach((c,L)=>{if(Math.abs(L-best)*dt>.3&&c>b2)b2=c});
    S.lastCorr=[bv,b2];return bv>.25&&bv-b2>.06&&Math.abs(best)<M?best*dt:null};
  // 1. 錄音當下有在播的那幾軌混在一起
  const heard=(k.heard||[k.track]).map(id=>S.lanes.find(l=>l.id===id&&l.buf)).filter(Boolean);
  // iPad 一定要開消除回音才錄得到，喇叭聲幾乎被消掉，這步多半對不出來；改成非常有把握才用
  if(heard.length&&false){const b0=heard[0].buf,sr=b0.sampleRate,a=Math.max(0,Math.floor((k.start-1)*sr)),b=Math.min(b0.length,Math.ceil((k.end+1)*sr)),mixd=S.ctx.createBuffer(1,Math.max(1,b-a),sr),d=mixd.getChannelData(0);
    // 只取錄音前後那一段來混（整首太大）
    heard.forEach(l=>{const c=l.buf.getChannelData(0),c1=l.buf.numberOfChannels>1?l.buf.getChannelData(1):c,g=l.vol;for(let i=a;i<b&&i<l.buf.length;i++)d[i-a]+=(c[i]+c1[i])/2*g});
    const shift=a/sr,kk={start:k.start-shift,end:k.end-shift},save=k.start;
    const lg=(()=>{const o=k.start,oe=k.end;k.start=kk.start;k.end=kk.end;try{return lagOf(mixd,.005,.9)}finally{k.start=o;k.end=oe}})();
    if(lg!=null){k.adj=r2(lg);return k.adj}}
  // 2. 跟原唱比
  const ref=S.lanes.find(l=>l.id==='vocal'&&l.buf)||S.lanes.find(l=>l.id==='orig'&&l.buf);if(!ref)return null;
  // 先比「哪裡有在唱」（±1.5 秒），對不出來再比開口
  const lg=lagOf(ref.buf,.02,1.5,true)??lagOf(ref.buf,.01,.8);if(lg==null)return null;k.adj=r2(lg);return k.adj;
}
// 給情境頁用：錄音室在「大畫面」時，情境頁的換段、逐句亮跟著錄音室的時間走
function studioClock(){return S&&S.bigOn?sNow():null}
// 手勢
const pts=new Map();let g0=null;
function laneAt(y){return [...document.querySelectorAll('#studio .s-lane')].find(el=>{const r=el.getBoundingClientRect();return y>=r.top&&y<=r.bottom})}
// 手勢（照手機看照片的習慣）：
// 一指左右滑＝捲動（放手會順勢滑一下）；兩指捏＝放大縮小，兩指一起移也能捲；點一下＝從那裡播
// 挪錄音：先點一下那次錄音選起來（變亮），再按住它左右拖。沒選起來的錄音不會被拖到
let fling=0;
const sClampView=(a,sp)=>{sp=Math.max(2,Math.min(S.dur,sp));a=Math.max(0,Math.min(S.dur-sp,a));S.view=[a,a+sp]};
// iPad 從螢幕底邊往上滑（切換 App）時，手指會先碰到音軌：最底下一條不接觸控
addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'&&e.target.closest&&e.target.closest('#studio canvas')&&e.clientY>innerHeight-36)e.stopImmediatePropagation()},true);
app.addEventListener('pointerdown',e=>{if(!S||!e.target.closest('#studio canvas'))return;e.preventDefault();try{e.target.setPointerCapture(e.pointerId)}catch(_){}
  cancelAnimationFrame(fling);
  pts.set(e.pointerId,{x:e.clientX,y:e.clientY});
  const c=cvs()[0],w=c.clientWidth,left=c.getBoundingClientRect().left;
  if(pts.size===1){g0={mode:'tap',x:e.clientX,y:e.clientY,view:S.view.slice(),w,target:e.target,lx:e.clientX,lt:performance.now(),v:0};
    if(e.target.dataset.l==='me'&&!S.recd&&S.selTake){const r=e.target.getBoundingClientRect(),x=sT(e.clientX-r.left,r.width),hit=sCover().find(({a,b})=>x>=a&&x<=b);
      if(hit&&hit.k.id===S.selTake)g0.take={k:hit.k,adj0:hit.k.adj||0}}}
  else if(pts.size===2){const [p,q]=[...pts.values()],cx=(p.x+q.x)/2,[v0,v1]=S.view;
    g0={mode:'pinch',d:Math.hypot(p.x-q.x,p.y-q.y)||1,sp:v1-v0,tm:v0+(cx-left)/w*(v1-v0),w}}
});
app.addEventListener('pointermove',e=>{if(!S||!pts.has(e.pointerId)||!g0)return;pts.set(e.pointerId,{x:e.clientX,y:e.clientY});
  const c=cvs()[0],left=c.getBoundingClientRect().left;
  if(g0.mode==='tap'&&Math.abs(e.clientX-g0.x)>8)g0.mode=g0.take?'move':'pan';
  if(g0.mode==='move'){const [v0,v1]=g0.view,k=g0.take.k;k.adj=r2(g0.take.adj0+(e.clientX-g0.x)/g0.w*(v1-v0));sDraw();sTake();return}
  if(g0.mode==='pan'){const [v0,v1]=g0.view,sp=v1-v0;sClampView(v0-(e.clientX-g0.x)/g0.w*sp,sp);
    const now=performance.now(),dt=now-g0.lt;if(dt>0){g0.v=.8*((e.clientX-g0.lx)/dt)+.2*g0.v;g0.lx=e.clientX;g0.lt=now}sDraw()}
  else if(g0.mode==='pinch'&&pts.size>=2){const [p,q]=[...pts.values()],d=Math.hypot(p.x-q.x,p.y-q.y)||1,cx=(p.x+q.x)/2;
    const nsp=Math.max(2,Math.min(S.dur,g0.sp*g0.d/d));sClampView(g0.tm-(cx-left)/g0.w*nsp,nsp);sDraw()}
});
['pointerup','pointercancel'].forEach(t=>app.addEventListener(t,e=>{if(!S||!pts.has(e.pointerId))return;pts.delete(e.pointerId);
  if(g0&&g0.mode==='tap'&&t==='pointerup'&&!S.recd){const c=g0.target,r=c.getBoundingClientRect(),x=Math.max(0,Math.min(S.dur,sT(e.clientX-r.left,r.width)));
    if(c.dataset.l==='me'){const hit=sCover().find(({a,b})=>x>=a&&x<=b);S.selTake=hit?hit.k.id:null;if(hit)sHint('選好這次錄音了：按住它左右拖可以對齊')}
    const was=S.playing;S.pos=x;if(was)sPlay(x);else sHead();sDraw()}
  if(g0&&g0.mode==='move'){if((g0.take.k.adj||0)!==g0.take.adj0)tkUndo.push({t:'move',id:g0.take.k.id,adj:g0.take.adj0});saveTakes();sDraw();const v=g0.take.k.adj||0;if(Math.abs(v)<=ADJ_MAX)lsSet(adjKey(),String(v));if(S.playing)sPlay(sNow())}
  // 順勢滑一下
  if(g0&&g0.mode==='pan'&&t==='pointerup'&&performance.now()-g0.lt<80&&Math.abs(g0.v)>.25){let v=g0.v,last=performance.now();const w=g0.w;
    const step=now=>{if(!S)return;const dt=now-last;last=now;const [v0,v1]=S.view,sp=v1-v0;sClampView(v0-v*dt/w*sp,sp);sDraw();v*=Math.pow(.94,dt/16);if(Math.abs(v)>.02)fling=requestAnimationFrame(step)};
    fling=requestAnimationFrame(step)}
  if(!pts.size)g0=null;else if(g0&&g0.mode==='pinch'){  // 放開一指：剩下那指接著捲
    const [p]=[...pts.values()];g0={mode:'pan',x:p.x,y:p.y,view:S.view.slice(),w:g0.w,lx:p.x,lt:performance.now(),v:0}}
}));
app.addEventListener('click',e=>{
  if(!S)return;const a=e.target.closest('#studio [data-act]');if(!a)return;const act=a.dataset.act;
  const lane=id=>S.lanes.find(x=>x.id===id);
  if(act==='sx')closeStudio();
  else if(act==='shq'){if(S.recd)return;const raw=lsGet('scene-recmode-v1')==='ec';lsSet('scene-recmode-v1',raw?'raw':'ec');sHqBtn();sHint(raw?'原音模式：iPad 不做通話處理，錄完自動放大。音樂太大聲就把「伴奏」拉小一點':'通話模式：iPad 會消回音、自動調音量（音質比較差）')}
  else if(act==='skey'){if(S.recd)return;keyStep(+a.dataset.d)}
  else if(act==='splay'){if(S.recd)sRecStop();else if(S.playing)sStop();else sPlay(S.pos)}
  else if(act==='srec')sRecStart();
  else if(act==='simp')sImport();
  else if(act==='srec0'){if(S.recd)return sRecStop();S.sel=null;S.loop=false;S.pos=0;sRecStart()}
  else if(act==='shome'){const was=S.playing;S.pos=S.sel?Math.max(0,S.sel[0]-1):0;if(was)sPlay(S.pos);else sHead()}
  else if(act==='ssec'){const i=+a.dataset.i,[x,y]=secRange(i);
    // 點段名選範圍：沒選→選這段；點範圍外的段→範圍延伸到那段；點範圍裡面的段→取消
    if(S.sel&&x>=S.sel[0]-.01&&y<=S.sel[1]+.01){S.sel=null}
    else{const ext=!!S.sel;S.sel=ext?[Math.min(S.sel[0],x),Math.max(S.sel[1],y)]:[x,y];if(!ext)sView0();if(!S.playing)S.pos=S.sel[0];if(ext)sHint('範圍延伸了，點範圍裡的段名可以取消')}sSyncLoop();sDraw()}
  else if(act==='szoom'){const whole=S.view[0]>0.5||S.view[1]<S.dur-.5;if(whole)S.view=[0,S.dur];else sView0();sDraw()}
  else if(act==='sloop'){S.loop=!S.loop;if(S.loop&&!S.sel){const [x,y]=secRange(secAt(sNow()+.05));S.sel=[x,y]}sSyncLoop();sDraw()}
  else if(act==='spic'){S.big=!S.big;sBig()}
  else if(act==='smute'){const l=lane(a.dataset.l);l.mute=!l.mute;if(l.mute)l.solo=false;sGains();sDraw();stSave()}
  else if(act==='ssolo'){const l=lane(a.dataset.l);l.solo=!l.solo;if(l.solo)l.mute=false;sGains();sDraw()}
  else if(act==='sadj'){const k=takes.find(x=>x.id===S.selTake);if(!k)return;k.adj=r2((k.adj||0)+(+a.dataset.d)*.02);saveTakes();if(Math.abs(k.adj)<=ADJ_MAX)lsSet(adjKey(),String(k.adj));if(S.playing)sPlay(sNow());sDraw()}
  else if(act==='sauto'){const k=takes.find(x=>x.id===S.selTake);if(!k)return;const old=k.adj;k.adj=0;const lag=sAutoAdj(k);if(lag==null){k.adj=old;sHint(S.lanes.some(l=>(l.id==='orig'||l.id==='vocal')&&l.buf)?'這次聽不出來，用早一點／晚一點手動調':'要先放原曲（或人聲檔）才能自動對齊')}else{sHint(`對齊了（挪了 ${Math.abs(lag).toFixed(2)} 秒）`);saveTakes()}if(S.playing)sPlay(sNow());sDraw()}
  else if(act==='sdel'){if(!confirm('刪掉這次錄音？'))return;takes=takes.filter(k=>k.id!==S.selTake);S.selTake=null;saveTakes();if(S.playing)sPlay(sNow());sDraw()}
  else if(act==='sdesel'){S.selTake=null;sDraw()}
  else if(act==='talign'){const k=takes.find(x=>x.id===S.selTake);if(k)alignTake(k)}
},true);
app.addEventListener('input',e=>{if(!S)return;const a=e.target;if(a.dataset.act!=='svol')return;const l=S.lanes.find(x=>x.id===a.dataset.l);l.vol=+a.value;sGains();stSave()});
// 大畫面時點情境頁上的歌詞：從那句開始（錄音也從那句錄）
function studioPickLine(l){if(!S||S.recd)return;const L=getLines(),t=getTimes(),sec=secOfLine(l);const x=L[l]!=null?Math.max(0,L[l]-.4):(t[sec]||0);const was=S.playing;S.pos=x;if(was)sPlay(x);else{sHead();show(sec);lightLine()}
  const tp=document.getElementById('s-tip');if(tp)tp.textContent=`從 ${mmss(x)} 開始`}
