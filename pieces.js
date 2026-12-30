{
const {$,$$,store,nameOf,violinAt,FING,audio,tone,engrave,pianoHTML,violinHTML}=M;
const TABS=['piano','violin','duo'],TABNAME={piano:'Piano',violin:'Violin',duo:'Piano & violin'};
const {pretty,plain,sig,build,perform,plays,all,KEYS,keyFor}=LIB,{esc}=M;let ALL=all();

/* ---------- The list ---------- */
let tab=TABS.includes(store.get('ptab'))?store.get('ptab'):'piano',level=0,col='',player=null;const q=$('#q'),list=$('.programme');
const dots=n=>`<span class="lv" aria-hidden="true">${LEVELS.map((_,i)=>`<i class="${i<n?'on':''}"></i>`).join('')}</span>`,meter=p=>p.time.join('/');
function cols(){const L=[...new Set(['Classical','Folk','Ghibli','Pop','Anh Trai Say Hi',...ALL.map(p=>p.col)])].filter(c=>ALL.some(p=>p.col==c));if(!L.includes(col))col='';
  $('#col').innerHTML='<option value="">All collections</option>'+L.map(c=>`<option>${esc(c)}</option>`).join('');$('#col').value=col}
cols();
function draw(){const ti=TABS.indexOf(tab),words=plain(q.value).split(/\s+/).filter(Boolean),hit=p=>{const s=plain([p.t,p.by,p.also||'',p.col,p.k,pretty(p.k),p.k.replace(/([A-G])b/,'$1 flat').replace('#',' sharp'),p.st,meter(p),LEVELS[p.lv[ti]-1]].join(' '));return words.every(w=>w.length>1?s.includes(w):s.split(/\s+/).includes(w))};
  const base=ALL.filter(p=>p.lv[ti]&&(!col||p.col==col)&&hit(p)),R=base.filter(p=>!level||p.lv[ti]==level).sort((a,b)=>a.lv[ti]-b.lv[ti]||plays(b)-plays(a)||a.t.localeCompare(b.t));
  $$('[data-tab]').forEach(b=>b.setAttribute('aria-selected',b.dataset.tab==tab));$('#programme').setAttribute('aria-labelledby','tab-'+tab);
  $('.levels').innerHTML=['All levels',...LEVELS].map((n,i)=>`<button data-level="${i}" aria-pressed="${i==level}">${i?`${i}. `:''}${n} <small>${i?base.filter(p=>p.lv[ti]==i).length:base.length}</small></button>`).join('');
  $('.found').textContent=R.length?`${R.length} ${R.length==1?'piece':'pieces'} for ${tab=='duo'?'piano and violin':tab}`:'';
  list.innerHTML=R.map(p=>`<a href="#${p.id}"><span class="name"><b lang="${p.col=='Anh Trai Say Hi'?'vi':'en'}">${esc(p.t)}</b><span>${esc(p.by)}</span></span><span class="tone"><small>Key</small>${pretty(p.k)}</span><span><small>Style</small>${esc(p.st)}</span><span><small>Meter</small>${meter(p)}</span><span class="level"><small>Level</small>${dots(p.lv[ti])}<em>${p.lv[ti]}. ${LEVELS[p.lv[ti]-1]}</em></span><span class="kindof ${plays(p)?'yes':''}">${plays(p)?'Play it here':LIB.own(p.id)?'No notes yet':'Warm-up and links'}</span></a>`).join('')
    ||`<div class="none"><h3>Nothing matches that search</h3><p>Try a shorter word, or clear the filters.</p><div class="bar"><button id="clear">Clear search and filters</button></div></div>`}
q.oninput=draw;$('#col').onchange=e=>{col=e.target.value;draw()};
$('.levels').onclick=e=>{const b=e.target.closest('button');if(b){level=+b.dataset.level;draw();$(`[data-level="${level}"]`).focus()}};
list.onclick=e=>{if(e.target.id=='clear'){q.value='';level=0;col='';$('#col').value='';draw();q.focus()}};
const setTab=t=>{tab=t;store.set('ptab',t)};
$('.tabs').onclick=e=>{const b=e.target.closest('[data-tab]');if(b){setTab(b.dataset.tab);location.hash?location.hash='':0;draw()}};
$('.tabs').onkeydown=e=>{const d={ArrowRight:1,ArrowLeft:-1}[e.key];if(!d)return;const t=TABS[(TABS.indexOf(tab)+d+3)%3];setTab(t);draw();$('#tab-'+t).focus()};

/* ---------- One piece ---------- */
function open(p,keep){
  const root=$('#piece');if(!plays(p)&&LIB.own(p.id)){root.innerHTML=`<button class="back">All pieces</button><h2>${esc(p.t)}</h2><p class="by">${esc(p.by)}</p><p>This piece has no notes yet. <a href="editor.html#${p.id}">Add them in the editor</a>.</p>`;root.onclick=e=>{if(e.target.matches('.back'))location.hash=''};return}
  const av=TABS.filter((_,i)=>p.lv[i]);if(!av.includes(tab))setTab(av[0]);const ti=TABS.indexOf(tab),home=keyFor(p,tab),same=KEYS.filter(x=>x.split(' ')[1]==home.split(' ')[1]),saved=store.get('key-'+p.id),{it,k}=build(p,tab,same.includes(saved)?saved:null),P=it.parts,L=p.lv[ti],find=encodeURIComponent(p.t+' '+(p.by||'').split(',')[0]).replace(/'/g,'%27');
  const MODES=tab=='violin'?[['v','Violin']]:tab=='piano'?[['r','Right hand'],['l','Left hand'],['rl','Both hands']]:[['v','Violin'],['rl','Piano']];let mine=MODES.some(m=>m[0]==keep?.mine)?keep.mine:MODES[0][0];
  root.innerHTML=`<div class="crumbs"><button class="back">All pieces</button><a href="editor.html#${p.id}">Edit this piece</a></div>
   <div class="about"><div><h2>${esc(p.t)}</h2><p class="by">${esc(p.by)}</p>${plays(p)?`<p>${esc(p.say)}</p>`:`<p>This song is protected by copyright, so its notes cannot be printed here. Below is a short warm-up written for this site in the same key, meter and general style. It is not the song’s melody. When it feels easy, move on to a licensed score.</p>`}
     ${plays(p)?'':`<p class="links"><a href="https://www.youtube.com/results?search_query=${find}" target="_blank" rel="noopener">Find the song on YouTube</a>${p.src?`<a href="${esc(p.src)}" target="_blank" rel="noopener">Chords on Hợp Âm Chuẩn</a>`:`<a href="https://www.musicnotes.com/search/go?w=${encodeURIComponent(p.t)}" target="_blank" rel="noopener">Find licensed sheet music</a>`}</p>`}${(tab=='duo'?['piano','violin'].filter((_,i)=>i||p.lv[0]):[tab]).map(t=>`<a class="golearn" href="learn.html#${t=='violin'?'violin/':''}${p.id}">${plays(p)?'Learn this piece step by step':'Learn the warm-up step by step'}${tab=='duo'?', '+t:''}</a>`).join(' ')}</div>
    <dl><div><dt>Key</dt><dd>${pretty(k)}${k==home?'':` <small>from ${pretty(home)}</small>`}</dd></div><div><dt>Style</dt><dd>${esc(p.st)}</dd></div><div><dt>Meter</dt><dd>${meter(p)}</dd></div><div><dt>Tempo</dt><dd>${plays(p)||p.bpm?it.bpm+' BPM':'Follow the recording'}</dd></div><div><dt>Level</dt><dd>${dots(L)} <span>${L}. ${LEVELS[L-1]}</span></dd></div><div><dt>Collection</dt><dd>${esc(p.col)}</dd></div></dl></div>
   <div class="sheet"><div class="bar">${av.length>1?`<div class="inst" role="group" aria-label="Version">${av.map(t=>`<button data-ver="${t}" aria-pressed="${t==tab}">${TABNAME[t]}</button>`).join('')}</div>`:''}${plays(p)?'':'<b class="tag">Original warm-up</b>'}
     <div class="keypick" role="group" aria-label="Key of the whole piece"><label>Key <select id="key">${same.map(x=>`<option value="${x}" ${x==k?'selected':''}>${pretty(x)}${x==home?' (original)':''}</option>`).join('')}</select></label><button class="alt" data-key="-1">Lower</button><button class="alt" data-key="1">Higher</button>${k==home?'':'<button class="alt" data-key="0">Original key</button>'}</div></div>
    <div class="paper" tabindex="0" role="region" aria-label="Sheet music, scrolls"><svg class="score" role="img" aria-label="Sheet music: ${esc(p.t)}, ${TABNAME[tab]}"></svg></div>
    <div class="bar"><button class="listen">Listen</button><button class="alt try">Play it yourself</button>${MODES.length>1?`<div class="inst" role="group" aria-label="The part you play">${MODES.map(([m,n])=>`<button data-mine="${m}">${n}</button>`).join('')}</div>`:''}
     <label>Tempo <input type="range" id="speed" min="30" max="200" value="${keep?.speed||it.bpm}"><output>${keep?.speed||it.bpm}</output></label><label><input type="checkbox" id="metro" ${keep?.metro?'checked':''}> Metronome</label></div>
    <p class="out" aria-live="polite"></p><div class="scroll"></div></div>`;
  const svg=$('.score',root),paper=$('.paper',root),box=$('.scroll',root),out=$('.out',root),speed=$('#speed'),lab=(n,i)=>{if(P[i].kind!='violin'||!n.ps.length)return'';const v=violinAt(n.ps[0].m);return v?v.s+(v.k?FING[v.k].at(-1)+(/low/.test(FING[v.k])?'↓':/high/.test(FING[v.k])?'↑':''):'0'):''};
  const on=i=>mine.includes(P[i].id),tied=(i,j)=>j&&P[i].notes[j-1].t,len=(i,j)=>{let d=P[i].notes[j].d;for(;P[i].notes[j].t&&P[i].notes[j+1];j++)d+=P[i].notes[j+1].d;return d};
  const EV=P.flatMap((pt,i)=>pt.notes.map((n,j)=>({i,j,n,pos:n.pos}))).sort((a,b)=>a.pos-b.pos||a.i-b.i),times=[...new Set(EV.map(e=>e.pos.toFixed(3)))].map(Number),total=Math.max(...EV.map(e=>e.pos+e.n.d));
  let mode='',halt=null,ts=[],left=[],at=0,steps=[];
  const kind=()=>P.find((_,i)=>on(i)).kind;
  const board=()=>{const ms=P.filter(x=>x.kind=='piano').flatMap(x=>x.notes.flatMap(n=>n.ps.map(p=>p.m)));let lo=Math.min(55,...ms),hi=Math.max(79,...ms);while(nameOf(lo)[1])lo--;while(nameOf(hi)[1])hi++;box.innerHTML=kind()=='violin'?violinHTML():pianoHTML(lo,hi);const c=$('[data-m="60"]',box);if(kind()=='piano'&&c)box.scrollLeft=c.offsetLeft-box.clientWidth/2+20};
  const high=P[0].kind=='violin'?P[0].notes.filter(n=>n.ps.some(p=>!violinAt(p.m))).length:0;
  const setKey=(to,focus)=>{store.set('key-'+p.id,to==home?'':to);const was={mine,speed:speed.value,metro:$('#metro').checked};player.close();open(p,was);($(focus,root)||$('#key')).focus({preventScroll:true})};
  const halfStep=d=>{const pc=x=>M.parseNote(x.split(' ')[0]+'4').m%12,want=(pc(k)+d+12)%12;return same.filter(x=>pc(x)==want).sort((a,b)=>Math.abs(sig(a))-Math.abs(sig(b)))[0]};
  const idle=()=>out.textContent=high?`In this key, ${high} ${high==1?'note is':'notes are'} outside the violin’s first position. “Play it yourself” skips ${high==1?'it':'them'}.`:P.some(x=>x.kind=='violin')?'Under the violin notes: the string, then the finger (0 means open, ↓ a little lower, ↑ a little higher).':'“Play it yourself” waits until you find each note. The other hand plays along with you.';
  const mark=t=>{let g0;$$('.n',svg).forEach(g=>{const i=+g.dataset.p,n=P[i].notes[g.dataset.i],c=t!=null&&n.pos<=t+1e-3&&n.pos+n.d>t+1e-3;g.classList.toggle('cur',c&&(mode=='listen'||on(i)));g.classList.toggle('done',t!=null&&n.pos+n.d<=t+1e-3&&mode=='try'&&on(i));if(c&&!g0)g0=g});
    if(g0&&t!=null){const a=g0.getBoundingClientRect(),b=paper.getBoundingClientRect();if(a.top<b.top+20||a.bottom>b.bottom-(P.filter(x=>x.same==null).length-1)*108-20)paper.scrollTop+=a.top-b.top-60}};
  const clear=()=>$$('.hint,.on',box).forEach(b=>b.classList.remove('hint','on','lh'));
  const show=(ms,cls,scroll=true)=>ms.forEach(([m,lh],i)=>{const b=$(`[data-m="${m}"]`,box);if(!b)return;b.classList.add(cls);if(lh)b.classList.add('lh');if(!i&&scroll){const r=b.offsetLeft-box.offsetLeft;if(r<box.scrollLeft||r+50>box.scrollLeft+box.clientWidth)box.scrollLeft=r-box.clientWidth/2}});
  const btns=()=>{$('.listen',root).textContent=mode=='listen'?'Stop':'Listen';$('.try',root).textContent=mode=='try'?'Stop practising':'Play it yourself';$$('[data-mine]',root).forEach(b=>b.setAttribute('aria-pressed',b.dataset.mine==mine))};
  const stop=()=>{halt?.();halt=null;ts.forEach(clearTimeout);ts=[];mode='';clear();mark(null);btns()};
  const vol=i=>P[i].id=='v'||(tab=='piano'&&P[i].id=='r')?.85:.42;
  const sound=(e,t,sp)=>{if(!tied(e.i,e.j))e.n.ps.forEach(p=>tone(p.m,t,Math.max(.1,len(e.i,e.j)*sp*.95),vol(e.i),P[e.i].kind))};
  const listen=()=>{stop();mode='listen';btns();paper.scrollTop=0;halt=perform(it,{speed:()=>+speed.value,metro:()=>$('#metro').checked,vol,end:()=>{stop();idle()},
    step:(T,E)=>{mark(T);const h=E.filter(e=>P[e.i].kind==kind()&&!e.tied);if(h.some(e=>e.n.ps.length)){clear();show(h.flatMap(e=>e.n.ps.map(p=>[p.m,P[e.i].id=='l'])),'on')}}})};
  const ask=()=>{const s=steps[at];if(!s){const w=mine;stop();out.textContent=`Bravo! You reached the final bar${w.length>1&&tab=='piano'?' with both hands':''}. Try it again, a little more smoothly.`;return}
    mark(s.pos);left=s.ms.map(x=>x[0]);clear();show(s.ms,'hint');const v=kind()=='violin'&&violinAt(left[0]);
    out.textContent=`Play ${s.names.join(', ')}`+(v?` on the ${v.s} string, ${v.k?'finger '+FING[v.k]:'open'}`:'')+`. ${at+1} of ${steps.length}.`};
  const others=(a,b)=>{const c=audio(),sp=60/speed.value;EV.filter(e=>!on(e.i)&&e.pos>=a-1e-3&&e.pos<b-1e-3&&e.n.ps.length).forEach(e=>{const d=(e.pos-a)*sp;ts.push(setTimeout(()=>sound(e,c.currentTime,sp),d*1000))})};
  const practise=()=>{stop();mode='try';at=0;btns();steps=[];paper.scrollTop=0;for(const T of times){const E=EV.filter(e=>on(e.i)&&Math.abs(e.pos-T)<1e-3&&e.n.ps.length&&!tied(e.i,e.j));if(E.length){const seen=new Set,ms=[],names=[];E.forEach(e=>e.n.ps.forEach(p=>{if(P[e.i].kind=='violin'&&!violinAt(p.m))return;if(!seen.has(p.m)){seen.add(p.m);ms.push([p.m,P[e.i].id=='l']);names.push(p.name)}}));if(ms.length)steps.push({pos:T,ms,names})}}ask()};
  const hit=m=>{const V=kind()=='violin';if(mode=='listen')stop();tone(m,0,V?.6:1.1,.9,kind());const b=$(`[data-m="${m}"]`,box);if(b){b.classList.add('on');setTimeout(()=>mode!='listen'&&b.classList.remove('on'),220)}
    if(mode!='try'){const v=V&&violinAt(m);out.textContent=`You played ${nameOf(m)}`+(v?`: ${v.s} string, ${v.k?'finger '+FING[v.k]:'open'}.`:'.');return}
    if(left.includes(m)){left=left.filter(x=>x!=m);b?.classList.remove('hint','lh');if(!left.length){ts.forEach(clearTimeout);ts=[];others(steps[at].pos,steps[at+1]?.pos??total);at++;ask()}}
    else out.textContent=`That was ${nameOf(m)}. Look for the ${kind()=='piano'&&mine.length>1?'coloured keys':'coloured one'}.`};
  root.onclick=e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;if(b.matches('.back'))location.hash='';else if(d.ver){setTab(d.ver);route()}else if(d.key!=null)setKey(+d.key?halfStep(+d.key):home,`[data-key="${d.key}"]`);else if(d.mine){stop();mine=d.mine;board();btns();idle()}else if(b.matches('.listen'))mode=='listen'?(stop(),idle()):listen();else if(b.matches('.try'))mode=='try'?(stop(),idle()):practise();else if(d.m&&e.detail==0)hit(+d.m)};
  $('#key').onchange=e=>setKey(e.target.value,'#key');
  box.onpointerdown=e=>{const b=e.target.closest('[data-m]');if(b&&e.button==0)hit(+b.dataset.m)};speed.oninput=()=>$('output',root).textContent=speed.value;
  let top=keep?.top;const paint=()=>{engrave(svg,it,lab);if(top){paper.scrollTop=top;top=0}if(mode=='try'&&steps[at])mark(steps[at].pos)};let w=0;const ro=new ResizeObserver(()=>{if(svg.clientWidth!=w){w=svg.clientWidth;requestAnimationFrame(paint)}});ro.observe(svg);document.fonts?.ready.then(paint);
  board();btns();idle();player={stop,hit,now:()=>({mine,speed:+speed.value==it.bpm?0:speed.value,metro:$('#metro').checked,top:paper.scrollTop}),close(){stop();ro.disconnect()}}}
const PC='awsedftgyhujkolp;';addEventListener('keydown',e=>{if(!player||e.repeat||e.ctrlKey||e.metaKey||e.altKey||/INPUT|SELECT/.test(e.target.tagName)&&e.target.type!='checkbox'&&e.target.type!='range')return;const i=PC.indexOf(e.key.toLowerCase());if(e.key.length==1&&i>=0)player.hit(60+i)});

/* ---------- List or piece, by address ---------- */
let listAt=0;
function route(){player?.close();player=null;const p=ALL.find(p=>'#'+p.id==location.hash),was=$('#piece').hidden;if(p&&was)listAt=scrollY;$('#library').hidden=!!p;$('#piece').hidden=!p;document.title=(p?p.t+', ':'')+'Pieces';
  if(p){open(p);if(was)$('#piece').scrollIntoView({behavior:'instant'})}else{$('#piece').innerHTML='';draw();if(!was)scrollTo({top:listAt,behavior:'instant'})}}
addEventListener('hashchange',route);route();
/* ---------- Changes made in the editor show here at once ---------- */
let known=store.get('library');
function refresh(){const now=store.get('library');if(now==known)return;known=now;const id=location.hash.slice(1),was=JSON.stringify(ALL.find(p=>p.id==id));ALL=all();cols();const p=ALL.find(p=>p.id==id);
  if(!p||$('#piece').hidden)return route();if(JSON.stringify(p)==was)return;
  const y=scrollY,st=player?.now();player?.close();player=null;document.title=p.t+', Pieces';open(p,st);scrollTo({top:y,behavior:'instant'})}
addEventListener('storage',e=>{if(e.key=='library'||e.key==null)refresh()});addEventListener('pageshow',refresh);addEventListener('focus',refresh);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
window.PIECEBUILD={get ALL(){return ALL},build,TABS};
}
