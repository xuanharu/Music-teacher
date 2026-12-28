/* The pieces editor. A piece is held as D: its facts, plus "lanes" of notes in the order they are played.
   A note that is too long for its bar stays one note here; expand() splits it with ties only for the page. */
{
const {$,$$,store,LET,SEMI,parseNote,parseSeq,toSeq,raw,esc,nameOf,violinAt,audio,tone,engrave,pianoHTML}=M;
const {LEVELS,KEYS,METERS,PATS,pretty,plain,sig,chords,build,perform,plays,perOf,lenOf,target,bits,DUR,BUILTIN,own,load,save,every,all,clean,mover}=LIB;
const shelf=$('#shelf'),desk=$('#desk'),said=t=>$('#said').textContent=t;
const COLS=()=>[...new Set(['Classical','Folk','Ghibli','Pop','Anh Trai Say Hi','My pieces',...every().map(p=>p.col)])],STYLES=()=>[...new Set(every().map(p=>p.st).filter(Boolean).concat('Bolero','Rumba','Tango','Slow','Rock','Étude'))].sort();
const FULL='This browser could not save the change. Its storage may be full or switched off.';

/* ---------- The list ---------- */
function rows(){const s=load(),gone=new Set(s.removed),w=plain($('#q').value).split(/\s+/).filter(Boolean),L=all().filter(p=>{const t=plain(p.t+' '+p.by+' '+p.col);return w.every(x=>t.includes(x))}).sort((a,b)=>a.t.localeCompare(b.t,'vi'));
  $('#rows').innerHTML=L.map(p=>{const state=own(p.id)?'Added by you':s.pieces[p.id]?'Changed by you':'';return `<div class="row"><div><b>${esc(p.t)}</b><span>${esc(p.by)}</span></div><span>${esc(p.col)}, ${pretty(p.k)}${plays(p)?'':', no notes'}${state?`<br><em>${state}</em>`:''}</span><div class="acts"><a href="#${p.id}" aria-label="Edit ${esc(p.t)}">Edit</a><button data-act="copy" data-id="${p.id}" aria-label="Duplicate ${esc(p.t)}">Duplicate</button>${state=='Changed by you'?`<button data-act="orig" data-id="${p.id}" aria-label="Undo changes to ${esc(p.t)}">Restore original</button>`:''}<button data-act="del" data-id="${p.id}" aria-label="Delete ${esc(p.t)}">Delete</button></div></div>`}).join('')||'<p>No piece matches that search.</p>';
  const G=every().filter(p=>gone.has(p.id));
  $('#gone').innerHTML=G.length?`<h2>Deleted pieces</h2><p>These are hidden from the pieces page. You can bring any of them back.</p><div class="shelf">${G.map(p=>`<div class="row"><div><b>${esc(p.t)}</b><span>${esc(p.by)}</span></div><span>${esc(p.col)}</span><div class="acts"><button data-act="back" data-id="${p.id}" aria-label="Restore ${esc(p.t)}">Restore</button>${own(p.id)?`<button data-act="kill" data-id="${p.id}" aria-label="Delete ${esc(p.t)} for good">Delete for good</button>`:''}</div></div>`).join('')}</div>`:''}
const freeId=t=>{const b=plain(t).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,50)||'piece',U=new Set(every().map(p=>p.id));let id=b,n=2;while(U.has(id)||id=='new')id=b+'-'+n++;return id};
let armed='';
shelf.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b)return;const id=b.dataset.id,a=b.dataset.act,s=load(),p=every().find(p=>p.id==id);let msg='';
  if((a=='kill'||a=='orig')&&armed!=a+id){armed=a+id;b.textContent=a=='kill'?'Press again to delete for good':'Press again to lose your changes';return}armed='';
  if(a=='copy'){const c=structuredClone(p);c.id=freeId(p.t+' copy');c.t=p.t+' (copy)';s.pieces[c.id]=c;msg=`Made “${c.t}”.`}
  if(a=='del'){s.removed.push(id);msg=`Deleted “${p.t}”. You can restore it from the end of this page.`}
  if(a=='back'){s.removed=s.removed.filter(x=>x!=id);msg=`Restored “${p.t}”.`}
  if(a=='orig'){delete s.pieces[id];msg='The original version is back.'}
  if(a=='kill'){delete s.pieces[id];s.removed=s.removed.filter(x=>x!=id);msg=`“${p.t}” is gone for good.`}
  said(save(s)?msg:FULL);rows()});
$('#q').oninput=rows;$('#new').onclick=()=>location.hash='new';

/* ---------- Sharing with other devices ---------- */
let notice='';
function cloud(){if(!SYNC.on)return;const box=$('#cloud'),n=SYNC.waiting(),inn=SYNC.signedIn(),kind=(inn?'in':'out')+(n>0),few=n==1?'1 changed piece is':n+' changed pieces are';$('#where').textContent='Once you are signed in, your changes show on every device.';
  if(box.dataset.kind!=kind){const typedIn=$$('input',box).map(i=>i.value);box.dataset.kind=kind;box.innerHTML=inn?`<p class="how" aria-live="polite"></p><div class="bar"><button class="alt" data-cloud="out">Sign out</button></div>`
    :`<p class="how" aria-live="polite"></p><form><label>Email<input type="email" name="email" autocomplete="username" required></label><label>Password<input type="password" name="password" autocomplete="current-password" required></label><div class="bar"><button>Sign in</button></div></form>${n?'<div class="bar"><button class="alt" data-cloud="drop">Drop them and use the shared version</button></div>':''}`;$$('input',box).forEach((i,j)=>i.value=typedIn[j]||'')}
  const t=inn?SYNC.error||(n?`Sending ${n} ${n==1?'piece':'pieces'} to your other devices…`:'You are signed in. Your changes show on every device.'):notice||(n?`${few} only on this device. Sign in to share ${n==1?'it':'them'}.`:'Sign in to show your changes on every device.');if($('.how',box).textContent!=t)$('.how',box).textContent=t}
$('#cloud').addEventListener('submit',async e=>{e.preventDefault();const f=e.target,b=$('button',f);b.disabled=true;notice='';const {email,password}=f.elements;notice=await SYNC.signIn(email.value.trim(),password.value);b.disabled=false;cloud();status()});
$('#cloud').addEventListener('click',e=>{const b=e.target.closest('[data-cloud]');if(!b)return;if(b.dataset.cloud=='out')SYNC.signOut();else if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Press again to lose the changes made here'}else SYNC.discard()});
addEventListener('sync',()=>{cloud();status()});

/* ---------- Notes ---------- */
const T=1/3,isT=n=>Math.abs(n.d-T)<1e-6,EPS=1e-3,note=(ps,d,x)=>({ps,d,v:6,...x}),make=(step,alt=0)=>{const l=LET[step%7];return parseNote(l+(alt>0?'#':alt<0?'b':'')+Math.floor(step/7))};
const LOW=7,HIGH=55,keyAlt=(step,k)=>{const n=sig(k);return (n>0?'FCGDAEB':'BEADGCF').slice(0,Math.abs(n)).includes(LET[step%7])?n>0?1:-1:0};
const fold=seq=>{const o=[];let open=false;for(const n of seq){const c={...n,ps:n.ps,k:n.k?{...n.k}:null};delete c.pos;const z=c.k?.z;if(c.k)delete c.k.z;if(open){const h=o.at(-1);h.d+=c.d;h.t=c.t}else o.push(c);open=!!z}return o};
function expand(N,per,up=0){const out=[],from=[];let pos=0,b=0;const end=()=>up?(pos<up-EPS?up:up+(Math.floor((pos-up)/per+EPS)+1)*per):(Math.floor(pos/per+EPS)+1)*per,push=(n,i)=>{out.push(n);from.push(i);pos=Math.round((pos+n.d)*1e6)/1e6};
  N.forEach((n,i)=>{if(isT(n)){if(b%3==0&&end()-pos<1-EPS)for(const d of bits(end()-pos))push(note([],d,{k:{pad:1}}),-1);b++;push({...n,d:T},i);return}b=0;
    let left=n.d;const parts=[];let p=pos;while(left>.01){const e=up?(p<up-EPS?up:up+(Math.floor((p-up)/per+EPS)+1)*per):(Math.floor(p/per+EPS)+1)*per,room=Math.min(left,e-p);const q=bits(room);if(!q.length)break;for(const d of q)parts.push(d);p+=room;left-=room}
    parts.forEach((d,j)=>{const last=j==parts.length-1,k={...(j?{}:n.k)};if(!last)k.z=1;push({...n,d,f:j?undefined:n.f,s:j?false:n.s,a:j?false:n.a,x:j?undefined:n.x,t:n.ps.length?(last?n.t:true):false,k:Object.keys(k).length?k:null},i)})});
  return {out,from}}
const unpad=N=>N.filter(n=>!n.k?.pad),triples=N=>{const o=[];let r=0;for(const n of N){if(isT(n))r++;else{while(r%3){o.push(note([],T));r++}r=0}o.push(n)}while(r%3){o.push(note([],T));r++}return o};
const readLane=s=>s?triples(unpad(fold(parseSeq(s)))):[];

/* ---------- The desk ---------- */
let D=null,dirty=false,undo=[],redo=[],lane='m',sel=-1,anchor=-1,mode='add',len=1,dot=false,trip=false,halt=null,playing=null,clip=null,geo=null,maps=[],ver='main',shown=[];
const FACTS=['t','by','also','col','k','bpm','st','say','src'];
const src=()=>ver=='vi'?D.vi:D,lanes=()=>lane=='l'?D.l:src().m,setLane=v=>{if(lane=='l')D.l=v;else src().m=v},per=()=>perOf(D.time),up=()=>D.up||0;
const evs=s=>{let p=0;return chords(s).map(([c,b])=>{const q=[p,c];p+=b;return q})};
const from=p=>({...Object.fromEntries(FACTS.map(f=>[f,p[f]??''])),time:[...p.time],up:p.up||0,lv:[0,1,2].map(i=>p.lv[i]||null),pat:p.pat||'block',m:readLane(p.m),l:p.l?readLane(p.l):null,ch:evs(p.ch),marks:structuredClone(p.marks||{}),vi:p.vi?{k:p.vi.k,m:readLane(p.vi.m),ch:evs(p.vi.ch)}:null});
const total=(m,l)=>{const a=lenOf(at(expand(m,per(),up()).out)),b=l?lenOf(at(expand(l,per(),up()).out)):0;return target(Math.max(a,b,up()||0,.5),per(),up())};
const at=N=>{let p=0;return N.map(n=>{const q={...n,pos:p};p+=n.d;return q})};
const chOut=(ch,tot)=>{const C=ch.filter(c=>c[0]<tot-EPS).sort((a,b)=>a[0]-b[0]);if(!C.length)return'';if(C[0][0]>EPS)C.unshift([0,'N']);const o=[];C.forEach(([p,c],i)=>{let b=(C[i+1]?.[0]??tot)-p;while(b>16){o.push(c+':16');b-=16}if(b>EPS)o.push(c+':'+Math.round(b*100)/100)});return o.join(' ')};
const rest=()=>bits(up()||per()).map(d=>'r:'+d).join(' ');
function pieceOf(view){const P=Object.fromEntries(FACTS.map(f=>[f,D[f]]));Object.assign(P,{time:D.time,up:D.up||undefined,lv:D.lv,pat:D.pat});const E=N=>toSeq(expand(N,per(),up()).out);
  if(D.m.length||view)P.m=E(D.m)||rest();if(D.l&&(P.m))P.l=E(D.l)||rest();const c=chOut(D.ch,total(D.m,D.l));if(c)P.ch=c;
  if(D.vi&&(D.vi.m.length||view)){P.vi={k:D.vi.k,m:E(D.vi.m)||rest()};const c=chOut(D.vi.ch,total(D.vi.m,null));if(c)P.vi.ch=c}
  if(Object.keys(D.marks).length)P.marks=D.marks;P.bpm=D.bpm||undefined;return P}
const snap=()=>JSON.stringify(D),state=()=>JSON.stringify({D,lane,sel,ver});
function change(f){const b=state(),old=snap();f();if(snap()==old){draw();return}undo.push(b);if(undo.length>200)undo.shift();redo=[];touch();draw()}
const step=(a,b)=>{if(!a.length)return;b.push(state());const s=JSON.parse(a.pop());D=s.D;lane=s.lane;sel=anchor=s.sel;ver=s.ver;touch();facts();draw()};

const field=(k,l,c,x='')=>`<label class="${c}">${l}<input data-f="${k}" ${x}></label>`,opts=(L,v)=>L.map(o=>{const [a,b]=Array.isArray(o)?o:[o,o];return `<option value="${esc(a)}" ${a==v?'selected':''}>${esc(b)}</option>`}).join('');
const btn=(a,v,t,title)=>`<button data-do="${a}" data-v="${v}" ${title?`title="${title}" aria-label="${title}"`:''}>${t}</button>`;
const LENS=[[4,'Whole'],[2,'Half'],[1,'Quarter'],[.5,'Eighth'],[.25,'Sixteenth']],ROOTS=['C','C#','Db','D','D#','Eb','E','F','F#','Gb','G','G#','Ab','A','A#','Bb','B'],TYPES=[['','major'],['m','minor'],['7','7'],['m7','m7'],['maj7','maj7'],['6','6'],['m6','m6'],['sus2','sus2'],['sus4','sus4'],['add9','add9'],['dim','dim'],['dim7','dim7'],['m7b5','m7♭5'],['aug','aug']];
const WORDS=['dolce','cantabile','espressivo','legato','leggiero','con brio','con moto','maestoso','pizz.','arco','rit.','rall.','accel.','a tempo','Andante','Moderato','Allegro','Adagio','Largo','Presto'];
function open(id){const p=id=='new'?null:every().find(p=>p.id==id);if(id!='new'&&!p){location.hash='';return}
  D=from(p||{t:'',by:'',col:'My pieces',k:'C major',time:[4,4],bpm:90,st:'Ballad',lv:[1,1,1],pat:'broken'});undo=[];redo=[];dirty=false;typed='';reason='';seen=stored(id);first=id=='new'?null:{snap:snap(),was:load().pieces[id]};lane='m';ver='main';mode=D.m.length?'move':'add';sel=anchor=D.m.length?0:-1;len=1;dot=trip=false;desk.dataset.id=id;
  desk.innerHTML=`<div class="deskbar bar"><button data-do="leave">All pieces</button><span class="state" aria-live="polite"></span></div>
  <div class="ask" hidden><b></b><div class="bar"><button data-do="stay">Keep editing</button><button class="alt" data-do="drop">Leave without saving</button></div></div>
  <h2>${p?esc(p.t):'New piece'}</h2>${p&&!plays(p)?`<p>This entry has details only. If you write notes here, they replace the warm-up on the pieces page in this browser.</p>`:''}<p class="warn" id="warn" role="alert"></p>
  <div class="info" style="margin-top:18px">
   ${field('t','Title','f6','maxlength="200"')}${field('by','Composer or artist','f6','maxlength="200"')}
   ${field('col','Collection','f3','list="cols" maxlength="60"')}${field('st','Style','f3','list="styles" maxlength="60"')}
   <label class="f3">Key<select data-f="k">${opts(KEYS.map(k=>[k,pretty(k)]))}</select></label><label class="f3">Meter<select data-f="time">${opts(METERS)}</select></label>
   <label class="f3">Tempo, beats a minute<input data-f="bpm" type="number" min="30" max="200" inputmode="numeric"></label><label class="f3">Opening bar<select data-f="up"></select></label>
   ${['Level for piano','Level for violin','Level for the duet'].map((n,i)=>`<label class="f2">${n}<select data-lv="${i}">${opts([['','Not shown'],...LEVELS.map((l,j)=>[j+1,`${j+1}. ${l}`])])}</select></label>`).join('')}
   <label class="f12">Practice note<textarea data-f="say" maxlength="1000"></textarea></label>
   ${field('also','Other names, for search','f6','maxlength="200"')}${field('src','Link to chords or sheet music','f6','type="url" placeholder="https://"')}
   <datalist id="cols">${opts(COLS())}</datalist><datalist id="styles">${opts(STYLES())}</datalist></div>
  <div class="write"><div class="sheet"><div class="tools"><div class="inst bar" style="gap:0" role="group" aria-label="What a tap on the staff does">${[['add','Add notes'],['stack','Build a chord'],['move','Select and move']].map(([m,n])=>`<button data-do="mode" data-v="${m}">${n}</button>`).join('')}</div>${btn('undo','','Undo')}${btn('redo','','Redo')}</div>
    <div class="tools" id="lanes"></div>
    <div class="paper" tabindex="0" role="application" aria-label="Score. Use the letter keys to add notes and the arrow keys to move."><svg class="score" role="img" aria-label="Your score"></svg></div>
    <div class="bar"><button data-do="play">Play</button><button class="alt" data-do="playhere">Play from here</button></div>
    <p class="out" aria-live="polite"></p><div class="scroll" id="keysbox">${pianoHTML(36,96)}</div>
    <details class="help"><summary>Keyboard shortcuts</summary><dl><dt>A to G</dt><dd>Add that note. Hold Shift to add it to the chord.</dd><dt>R</dt><dd>Add a rest</dd><dt>1 to 5</dt><dd>Sixteenth, eighth, quarter, half, whole</dd><dt>. and T</dt><dd>Dotted note, triplet</dd><dt>↑ ↓</dt><dd>Move the note by a step. With Ctrl, by an octave.</dd><dt>← →</dt><dd>Go to the next note. Hold Shift to select several.</dd><dt>Delete</dt><dd>Remove the selected notes</dd><dt>Ctrl + C, V, Z, Y</dt><dd>Copy, paste, undo, redo</dd><dt>Space</dt><dd>Play or stop</dd></dl></details></div>
   <div class="pal">
    <div><h4>Length</h4><div class="keysrow">${LENS.map(([d,n])=>btn('len',d,n)).join('')}${btn('dot','','Dotted')}${btn('trip','','Triplet')}</div><div class="keysrow">${btn('rest','','Add a rest')}${btn('del','','Delete')}</div></div>
    <div><h4>Pitch</h4><div class="keysrow">${btn('alt',-1,'♭','Flat')}${btn('alt',0,'♮','Natural')}${btn('alt',1,'♯','Sharp')}${btn('shift',1,'Up')}${btn('shift',-1,'Down')}${btn('shift',7,'Octave up')}${btn('shift',-7,'Octave down')}</div></div>
    <div><h4>Marks on the note</h4><div class="keysrow">${btn('flag','s','Staccato')}${btn('flag','a','Accent')}${btn('k','e','Tenuto')}${btn('k','o','Fermata')}${btn('k','r','Trill')}${btn('flag','t','Tie')}${btn('span','S','Slur')}</div><label>Finger<select data-p="f">${opts([['','None'],1,2,3,4,5].map(x=>Array.isArray(x)?x:[x,x]))}</select></label></div>
    <div><h4>Loudness</h4><div class="keysrow">${['pp','p','mp','mf','f','ff','sfz'].map(y=>btn('dyn',y,`<i>${y}</i>`)).join('')}${btn('span','<','Get louder')}${btn('span','>','Get softer')}</div></div>
    <div><h4>Words above the staff</h4><label>At the selected note<input data-p="w" list="words" maxlength="40" placeholder="dolce, rit., a tempo"></label><datalist id="words">${opts(WORDS)}</datalist></div>
    <div><h4>Chord from here</h4><div class="two"><label>Root<select data-p="root">${opts([['','No change'],['N','No chord'],...ROOTS.map(r=>[r,pretty(r)])])}</select></label><label>Type<select data-p="type">${opts(TYPES)}</select></label></div><p id="chnow"></p>
     <label style="margin-top:10px">Accompaniment<select data-p="left"></select></label></div>
    <div><h4>Bar <span id="barno"></span></h4><div class="keysrow">${btn('bar','rs','Repeat starts')}${btn('bar','re','Repeat ends')}${btn('end',1,'1st ending')}${btn('end',2,'2nd ending')}${btn('bar','seg','Segno')}${btn('bar','coda','Coda')}${btn('bar','toc','To Coda')}${btn('bar','fine','Fine')}</div><label>At the end of the bar<select data-p="go">${opts([['','Carry on'],['DC','D.C.'],['DCF','D.C. al Fine'],['DCC','D.C. al Coda'],['DS','D.S.'],['DSF','D.S. al Fine'],['DSC','D.S. al Coda']])}</select></label></div>
    <div><h4>Whole piece</h4><label>Move everything to another key<select data-p="trans"></select></label></div>
   </div></div>`;
  facts();draw();const kb=$('#keysbox'),c=$('[data-m="60"]',kb);kb.scrollLeft=c.offsetLeft-kb.clientWidth/3;if(id=='new')$('[data-f="t"]').focus({preventScroll:true})}
function facts(){$$('[data-f]',desk).forEach(i=>{const f=i.dataset.f;if(f=='time')i.value=D.time.join('/');else if(f=='up'){i.innerHTML=opts([[0,'Full bar'],...Array.from({length:Math.ceil(per()*2)-1},(_,j)=>[(j+1)/2,`Pickup of ${(j+1)/2} ${(j+1)/2>1?'beats':(j+1)/2==1?'beat':'beat'}`])],D.up)}else i.value=f=='k'?src().k:D[f]});$$('[data-lv]',desk).forEach(s=>s.value=D.lv[s.dataset.lv]||'')}

/* ---------- Drawing ---------- */
const range=()=>sel<0?[]:Array.from({length:Math.abs(sel-anchor)+1},(_,i)=>Math.min(sel,anchor)+i),posOf=i=>{const e=expand(lanes(),per(),up()),q=e.from.indexOf(i);return i<0?0:at(e.out)[q]?.pos??0},barOf=p=>up()?Math.floor((p-up())/per()+1+1e-6):Math.floor(p/per()+1e-6);
const grid=p=>Math.floor(p*2+EPS)/2;
function draw(){if(!D||desk.hidden)return;const svg=$('.score',desk);if(ver=='vi'&&!D.vi){ver='main'}if(lane=='l'&&(!D.l||ver=='vi'))lane='m';const N=lanes();sel=Math.min(sel,N.length-1);anchor=anchor<0||sel<0?sel:Math.min(anchor,N.length-1);
  const b=build(pieceOf(true),ver=='vi'?'duo':'piano');geo=b.it;const em=expand(src().m,per(),up()),el=D.l&&ver=='main'?expand(D.l,per(),up()):null;maps=[em.from,el?el.from:null,null];
  engrave(svg,geo,()=>'');paintSel();
  const auto=!D.l,s=$('#lanes');s.innerHTML=`<span>Writing in</span>${btn('lane','m',ver=='vi'?'Violin melody':'Melody')}${ver=='main'?auto?btn('own','','Write the left hand yourself'):btn('lane','l','Left hand'):''}${D.vi?btn('ver',ver=='vi'?'main':'vi',ver=='vi'?'Show the piano version':'Show the violin version')+(ver=='vi'?btn('novi','','Remove the violin version'):''):''}`;
  const R=range(),n=N[sel],on=(a,v,x)=>$$(`[data-do="${a}"]`,desk).forEach(b=>(v==null||b.dataset.v==v)&&b.setAttribute('aria-pressed',!!x)),all=f=>R.length>0&&R.every(i=>f(N[i]));
  for(const m of ['add','stack','move'])on('mode',m,mode==m);on('lane','m',lane=='m');on('lane','l',lane=='l');
  const cur=mode=='move'&&n?{d:n.d}:{d:trip?T:dot?len*1.5:len};for(const [d] of LENS)on('len',d,Math.abs(cur.d-d)<1e-6||Math.abs(cur.d-d*1.5)<1e-6);on('dot',null,LENS.some(([d])=>Math.abs(cur.d-d*1.5)<1e-6));on('trip',null,Math.abs(cur.d-T)<1e-6);
  for(const f of ['s','a','t'])on('flag',f,all(x=>x[f]));for(const k of ['e','o','r'])on('k',k,all(x=>x.k?.[k]));for(const y of ['pp','p','mp','mf','f','ff','sfz'])on('dyn',y,n&&N[Math.min(sel,anchor)].k?.y==y);
  const h=N[Math.min(sel,anchor)];on('span','S',h?.k?.S);on('span','<',h?.k?.h=='<');on('span','>',h?.k?.h=='>');for(const v of [-1,0,1])on('alt',v,all(x=>x.ps.length&&x.ps.every(p=>p.alt==v)));
  const set=(p,v)=>{const e=$(`[data-p="${p}"]`,desk);if(document.activeElement!=e||e.tagName=='SELECT')e.value=v};set('f',n?.f||'');set('w',h?.k?.w||'');
  const p=grid(sel<0?0:posOf(Math.min(sel,anchor))),C=src().ch.filter(c=>c[0]<=p+EPS).sort((a,b)=>a[0]-b[0]).at(-1),here=C&&Math.abs(C[0]-p)<EPS?C[1]:null,q=here&&here!='N'?here.match(/^([A-G][#b]?)(.*)$/):null;set('root',here=='N'?'N':q?q[1]:'');set('type',q?q[2]:'');$('[data-p="type"]',desk).disabled=!q;
  $('#chnow').textContent=!here&&C&&C[1]!='N'?`Still ${pretty(C[1])} from earlier.`:'';
  const L=$('[data-p="left"]',desk);L.innerHTML=opts([...Object.entries(PATS),...(D.l&&ver=='main'?[['own','Written by you']]:[])],D.l&&ver=='main'?'own':D.pat);
  const bi=barOf(sel<0?0:posOf(sel)),mk=D.marks[bi]||{};$('#barno').textContent=bi+(up()?0:1)||'(pickup)';for(const f of ['rs','re','seg','coda','toc','fine'])on('bar',f,mk[f]);on('end',1,mk.end==1);on('end',2,mk.end==2);set('go',mk.go||'');
  const k=src().k,maj=k.split(' ')[1];$('[data-p="trans"]',desk).innerHTML=opts(KEYS.filter(x=>x.endsWith(maj)).map(x=>[x,pretty(x)]),k);
  $('[data-do="undo"]',desk).disabled=!undo.length;$('[data-do="redo"]',desk).disabled=!redo.length;$('.paper',desk).classList.toggle('adding',mode!='move');status();
  if(!playing)$('.out',desk).textContent=!N.length?'Tap the staff to place your first note, or type a letter from A to G.':sel<0?'New notes go at the start.':R.length>1?`${R.length} notes selected.`:(n.ps.length?n.ps.map(p=>p.name+Math.floor(p.step/7)).join(', '):'Rest')+(mode=='move'?'. Drag it up or down to change the note.':'. The next note goes after this one.');
  const far=D.lv[1]||D.lv[2]?(D.vi||D).m.filter(n=>n.ps.some(p=>!violinAt(p.m))).length:0;$('#warn').textContent=far?`${far} ${far==1?'note is':'notes are'} outside the violin’s first position (G3 to B5), so the violin practice will skip ${far==1?'it':'them'}.`:''}
const lanePart=()=>lane=='l'?1:0,groupOf=(pi,j)=>$(`.n[data-p="${pi}"][data-i="${j}"]`,desk);
function paintSel(scroll=true){const svg=$('.score',desk),pi=lanePart(),mp=maps[pi],R=new Set(range());$$('.n.sel',svg).forEach(g=>g.classList.remove('sel'));$('.caret',svg)?.remove();let g0;mp.forEach((i,j)=>{if(R.has(i)){const g=groupOf(pi,j);g?.classList.add('sel');if(i==sel)g0=g}});
  if(mode=='add'){const G=svg.geo,j=mp.lastIndexOf(sel),q=j>=0?G.XY[pi][j]:null,nx=G.XY[pi][j+1],x=q?(nx&&nx.si==q.si?(q.x+nx.x)/2:q.x+22):(nx?nx.x-17:60),y=(q||nx||{si:0}).si*G.H+G.TB+G.GAP*pi;svg.insertAdjacentHTML('beforeend',`<path class="caret" d="M${x},${y+8}v-56"/>`)}
  if(scroll&&g0)show(g0)}
const show=g=>{const p=$('.paper',desk),a=g.getBoundingClientRect(),b=p.getBoundingClientRect();if(a.top<b.top+10||a.bottom>b.bottom-60)p.scrollTop+=a.top-b.top-80};

/* ---------- Editing ---------- */
const curLen=()=>trip?T:dot&&len>.25&&len<4?len*1.5:len,ring=(ps)=>ps.forEach(p=>tone(p.m,0,.5,.8,ver=='vi'?'violin':'piano'));
// triplets always live in groups of three, so that the bar adds up
const groupStart=(N,i)=>{let a=i;while(a>0&&isT(N[a-1]))a--;return a+Math.floor((i-a)/3)*3};
function insert(ps,after=sel){change(()=>{const N=[...lanes()],d=curLen(),nx=N[after+1],inside=after>=0&&isT(N[after])&&nx&&isT(nx)&&after+1<groupStart(N,after)+3;
    if(trip&&inside){N[after+1]={...nx,ps};sel=after+1}
    else{let i=after;if(inside)i=groupStart(N,after)+2;const add=trip?[note(ps,T),note([],T),note([],T)]:[note(ps,d)];N.splice(i+1,0,...add);sel=i+1}
    setLane(N);anchor=sel});ring(ps)}
const each=f=>{const R=range();if(!R.length)return hint();change(()=>{const N=[...lanes()];R.forEach(i=>N[i]=f(structuredClone(N[i]),i));setLane(N)})},hint=()=>{$('.out',desk).textContent='Select a note first.'};
const putK=(n,k,v)=>{n.k={...(n.k||{})};if(v)n.k[k]=v;else delete n.k[k];if(!Object.keys(n.k).length)n.k=null;return n};
function resize(d){const R=range();if(!R.length)return;change(()=>{let N=[...lanes()];const done=new Set;for(const i of [...R].reverse()){if(isT(N[i])){if(Math.abs(d-T)<1e-6)continue;const g=groupStart(N,i);if(done.has(g))continue;done.add(g);const keep=N.slice(g,g+3).find(n=>n.ps.length)||N[g];N.splice(g,3,{...keep,d});sel=g}else if(Math.abs(d-T)<1e-6)N.splice(i,1,{...N[i],d:T},note([],T),note([],T));else N[i]={...N[i],d}}setLane(N);sel=Math.min(sel,N.length-1);anchor=sel})}
function remove(){const R=range();if(!R.length)return hint();change(()=>{const N=[...lanes()],out=new Set;for(const i of R){if(isT(N[i])){const g=groupStart(N,i),G=[g,g+1,g+2];if(G.every(j=>R.includes(j)||!N[j]?.ps.length))G.forEach(j=>out.add(j));else N[i]=note([],T)}else out.add(i)}
    setLane(N.filter((_,i)=>!out.has(i)));sel=out.size?Math.min(...out)-1:sel;if(sel<0&&lanes().length)sel=0;anchor=sel})}
const shift=s=>{each(n=>{n.ps=n.ps.map(p=>{const t=Math.max(LOW,Math.min(HIGH,p.step+s));return make(t,Math.abs(s)==7?p.alt:keyAlt(t,src().k))});return n});if(sel>=0)ring(lanes()[sel].ps)};
function stack(p){if(sel<0||!lanes()[sel])return insert([p],sel);each((n,i)=>{if(i!=sel)return n;const h=n.ps.some(q=>q.step==p.step);n.ps=(h?n.ps.filter(q=>q.step!=p.step):[...n.ps,p]).sort((a,b)=>a.m-b.m);return n});ring(lanes()[sel].ps)}
function span(v){const R=range();if(!R.length)return hint();const a=R[0],b=R.length>1?R.at(-1):a+1;if(!lanes()[b])return $('.out',desk).textContent='This mark needs a second note after it.';change(()=>{const N=structuredClone(lanes()),[s,e]=v=='S'?['S','E']:['h','H'],was=N[a].k?.[s];if(was){let j=a+1;while(j<N.length&&!N[j].k?.[e])j++;if(N[j])putK(N[j],e,'')}
    if(was&&(v=='S'||was==v))putK(N[a],s,'');else{putK(N[a],s,v=='S'?1:v);putK(N[b],e,1)}setLane(N)})}
const setChord=c=>change(()=>{const p=grid(sel<0?0:posOf(Math.min(sel,anchor))),S=src();S.ch=S.ch.filter(x=>Math.abs(x[0]-p)>EPS);if(c)S.ch.push([p,c]);S.ch.sort((a,b)=>a[0]-b[0])});
const setBar=(f,v)=>change(()=>{const b=barOf(sel<0?0:posOf(sel)),m={...(D.marks[b]||{})};if(!v||m[f]===v)delete m[f];else m[f]=v;if(f=='seg'||f=='coda')for(const k in D.marks)delete D.marks[k][f];if(Object.keys(m).length)D.marks[b]=m;else delete D.marks[b]});
function transpose(to){change(()=>{const S=src(),mv=mover(S.k,to),go=N=>N.map(n=>({...n,ps:n.ps.map(p=>mv.note(p))}));S.m=go(S.m);if(ver=='main'&&D.l)D.l=go(D.l);S.ch=S.ch.map(([p,c])=>[p,mv.chord(c)]);S.k=to});facts()}
const stop=()=>{halt?.();halt=null;playing=null;$$('.n.cur',desk).forEach(g=>g.classList.remove('cur'));const b=$('[data-do="play"]',desk);if(b)b.textContent='Play'};
function play(here){stop();playing=true;$('[data-do="play"]',desk).textContent='Stop';const it=geo;halt=perform(it,{speed:()=>D.bpm||90,vol:i=>i?.42:.85,from:here?posOf(Math.min(sel,anchor)):0,end:()=>{stop();draw()},step:t=>{let g0;$$('.n',desk).forEach(g=>{const n=it.parts[g.dataset.p].notes[g.dataset.i],c=n.pos<=t+EPS&&n.pos+n.d>t+EPS;g.classList.toggle('cur',c);if(c&&!g0)g0=g});if(g0)show(g0)}})}
/* ---------- Saving by itself ----------
   touch() marks a change and saves it a moment later. The pieces page, if it is open, hears about it and redraws. */
let timer=0,first=null,reason='',typed='',seen='';
const stored=id=>JSON.stringify(every().find(p=>p.id==id))||'';
// the library changed in another tab or on another device: show it, unless this piece has newer changes here
function outside(){if(!shelf.hidden)return rows();const id=desk.dataset.id;if(!D||dirty||id=='new'||stored(id)==seen)return;if(!stored(id)){location.hash='';return}stop();const y=scrollY,o={sel,anchor,mode,len,dot,trip,lane,ver};open(id);({sel,anchor,mode,len,dot,trip,lane,ver}=o);facts();draw();scrollTo({top:y,behavior:'instant'})}
const shared=()=>!SYNC.on?'All changes saved.':!SYNC.signedIn()?(SYNC.waiting()?'Saved on this device only. Sign in under “All pieces” to share it.':'All changes saved.'):SYNC.waiting()?SYNC.error?'Saved on this device. '+esc(SYNC.error):'Saved here. Sending to your other devices…':'Saved on every device.';
function status(){const e=$('.state',desk);if(!e)return;const id=desk.dataset.id,t=dirty?(reason?'Not saved yet. '+esc(reason):'Saving…'):id=='new'?'Your changes save by themselves.':`${shared()} <a href="pieces.html#${id}">See it on the pieces page</a>`;if(e.dataset.now!=t){e.dataset.now=t;e.innerHTML=t}}
const touch=()=>{dirty=true;clearTimeout(timer);timer=setTimeout(keep,350)};
const problem=()=>!D.t.trim()?'Give the piece a title.':!D.lv.some(Boolean)?'Choose a level for at least one instrument, or the piece will not appear anywhere.':D.src&&!/^https:\/\/[^\s"<>]+$/.test(D.src)?'The link must start with https:// and have no spaces.':'';
// now: do not wait for the title of a new piece to be finished; leaving: the address already belongs to another page
function keep(now,leaving){clearTimeout(timer);if(!D||!dirty)return true;const old=desk.dataset.id;reason=problem();if(reason){status();return false}
  if(old=='new'&&!now&&document.activeElement==$('[data-f="t"]',desk)){reason='Finish the title first.';status();return false}
  const id=old=='new'?freeId(D.t):old,s=load(),same=first&&snap()==first.snap;
  if(same){if(first.was)s.pieces[id]=first.was;else delete s.pieces[id]} // everything was undone
  else{const P=pieceOf(),c=clean({...P,id});if(!c||(P.m&&!c.m)||(P.l&&!c.l)||(P.ch&&!c.ch)){reason='Something in this piece could not be saved. Undo the last change and try again.';status();return false}
    const was=every().find(p=>p.id==id);if(was&&(was.k!=c.k||was.vi?.k!=c.vi?.k))store.set('key-'+id,''); // show the new key, not one picked earlier
    s.pieces[id]=c}
  s.removed=s.removed.filter(x=>x!=id);if(!save(s)){reason=FULL;status();return false}
  dirty=false;seen=stored(id);desk.dataset.id=id;if(old=='new'&&!leaving)history.replaceState(null,'',location.href.split('#')[0]+'#'+id);if(!leaving)document.title='Edit '+D.t;$('h2',desk).textContent=D.t;$('.ask',desk).hidden=true;status();return true}
const askLeave=()=>{const a=$('.ask',desk);$('b',a).textContent='This piece is not saved yet. '+reason;a.hidden=false;a.scrollIntoView({block:'center'});$('button',a).focus({preventScroll:true})};

desk.addEventListener('click',e=>{const b=e.target.closest('[data-do]');if(!b)return;const v=b.dataset.v,a=b.dataset.do;if(playing&&a!='play')stop();
  const go={leave(){if(keep(true))location.hash='';else askLeave()},drop(){dirty=false;clearTimeout(timer);location.hash=''},stay(){$('.ask',desk).hidden=true},
    undo(){step(undo,redo)},redo(){step(redo,undo)},mode(){mode=v;draw()},lane(){lane=v;sel=anchor=lanes().length-1;if(mode=='move'&&lanes().length)sel=anchor=0;draw()},ver(){ver=v;lane='m';sel=anchor=src().m.length?0:-1;facts();draw()},novi(){change(()=>{D.vi=null;ver='main';sel=anchor=-1});facts()},
    own(){change(()=>{const P=geo.parts[1].notes;D.l=fold(P).map(n=>({...n}));lane='l';sel=anchor=D.l.length?0:-1})},
    len(){if(mode=='move')resize(+v);else{len=+v;trip=false;if(len==4||len==.25)dot=false;draw()}},dot(){if(mode=='move'){const n=lanes()[sel];if(!n||isT(n))return;const base=LENS.find(([d])=>Math.abs(n.d-d*1.5)<1e-6);if(base)resize(base[0]);else if(n.d<4&&n.d>.25&&LENS.some(([d])=>d==n.d))resize(n.d*1.5)}else{if(len==4||len==.25)return $('.out',desk).textContent='Only half, quarter and eighth notes can be dotted here.';dot=!dot;trip=false;draw()}},
    trip(){if(mode=='move'){const n=lanes()[sel];if(n)resize(isT(n)?1:T)}else{trip=!trip;if(trip)dot=false;draw()}},rest(){insert([])},del:remove,alt(){each(n=>{n.ps=n.ps.map(p=>make(p.step,+v));return n});if(sel>=0)ring(lanes()[sel].ps)},shift(){shift(+v)},
    flag(){const N=lanes(),on=range().every(i=>N[i][v]);each(n=>{n[v]=!on&&n.ps.length>0;return n})},k(){const N=lanes(),on=range().every(i=>N[i].k?.[v]);each(n=>putK(n,v,on?'':1))},
    dyn(){const i=range()[0];if(i==null)return hint();change(()=>{const N=[...lanes()];N[i]=putK(structuredClone(N[i]),'y',N[i].k?.y==v?'':v);setLane(N)})},span(){span(v)},bar(){setBar(v,1)},end(){setBar('end',+v)},
    play(){playing?(stop(),draw()):play()},playhere(){play(true)}}[a];go?.()});
desk.addEventListener('input',e=>{const t=e.target,f=t.dataset.f;if(f&&t.tagName!='SELECT'){if(typed!=f){typed=f;undo.push(state());redo=[];$('[data-do="undo"]',desk).disabled=false;$('[data-do="redo"]',desk).disabled=true}D[f]=f=='bpm'?+t.value||0:t.value;reason='';touch();status()}});
desk.addEventListener('change',e=>{const t=e.target,{f,p,lv}=t.dataset,v=t.value;stop();typed='';if(f&&dirty)touch();if(f=='bpm'){D.bpm=Math.max(30,Math.min(200,Math.round(+v)||90));t.value=D.bpm;draw()}
  if(f=='k')change(()=>src().k=v);if(f=='time'){change(()=>{D.time=v.split('/').map(Number);if(D.up>=per())D.up=0});facts()}if(f=='up')change(()=>D.up=+v);if(lv!=null)change(()=>D.lv[lv]=+v||null)
  if(p=='f')each(n=>{n.f=n.ps.length&&v?v:undefined;return n});if(p=='w'){const i=range()[0];if(i==null){hint();t.value='';return}change(()=>{const N=[...lanes()];N[i]=putK(structuredClone(N[i]),'w',v.trim());setLane(N)})}
  if(p=='root')setChord(v&&v!='N'?v+$('[data-p="type"]',desk).value:v);if(p=='type'){const r=$('[data-p="root"]',desk).value;if(r&&r!='N')setChord(r+v)}
  if(p=='left'&&v!='own')change(()=>{D.pat=v;if(ver=='main'){D.l=null;lane='m'}});if(p=='go')setBar('go',v);if(p=='trans')transpose(v)});

/* ---------- Pointer: tap to add, drag to move ---------- */
const where=e=>{const svg=$('.score',desk),G=svg.geo,m=svg.getScreenCTM().inverse(),p=new DOMPoint(e.clientX,e.clientY).matrixTransform(m),si=Math.max(0,Math.min(G.rows-1,Math.floor(p.y/G.H))),ly=p.y-si*G.H-G.TB,pi=Math.max(0,Math.min(geo.parts.length-1,Math.round((ly+20)/G.GAP))),bass=geo.parts[pi].clef=='bass',y0=si*G.H+G.TB+G.GAP*pi,st=Math.max(LOW,Math.min(HIGH,Math.round((y0-p.y)/5)+(bass?18:30)));
  let near=-1,left=-1,best=15;G.XY[pi].forEach((q,j)=>{if(!q||q.si!=si)return;if(q.x<=p.x)left=j;const d=Math.abs(q.x-p.x),dy=q.ys.length?Math.min(...q.ys.map(y=>Math.abs(y-p.y))):0;if(d<best&&(mode=='move'?1:dy<8&&q.ys.length)){best=d;near=j}});
  if(left<0){const f=G.XY[pi].findIndex(q=>q&&q.si==si);left=f-1}return {x:p.x,y:y0-(st-(bass?18:30))*5,pi,st,near,left}};
let drag=null;
desk.addEventListener('pointerdown',e=>{const k=e.target.closest('#keysbox [data-m]');if(k&&e.button==0){const m=+k.dataset.m,p=spell(m);mode=='stack'?stack(p):mode=='add'?insert([p]):tone(m,0,.8,.8,'piano');return}
  if(!e.target.closest('.score')||e.button)return;if(playing)stop();const w=where(e),ln=w.pi==0?'m':w.pi==1&&maps[1]?'l':null;if(!ln){$('.out',desk).textContent=ver=='vi'?'The piano part is made from the chords. Write in the top staff.':'The left hand is made from the chords. Press “Write the left hand yourself” to change its notes.';return}
  const mp=maps[w.pi],same=lane==ln;lane=ln;const i=w.near>=0?mp[w.near]??-1:-1;
  if(i>=0&&(mode=='move'||w.near>=0)&&mode!='stack'){if(e.shiftKey&&same)sel=i;else sel=anchor=i;drag={i,st:w.st,id:e.pointerId,base:lanes()[i],moved:0,touch:e.pointerType=='touch'&&mode!='move'};draw();ring(lanes()[i].ps);return}
  if(mode=='move'){draw();return}drag={tap:1,w,x:e.clientX,y:e.clientY,mp}});
addEventListener('pointermove',e=>{if(drag?.base&&drag.id==e.pointerId&&!drag.touch){const w=where(e),d=w.st-drag.st;if(d!=drag.moved&&drag.base.ps.length){const was=drag.moved;drag.moved=d;const f=()=>{const N=[...lanes()];N[drag.i]={...drag.base,ps:d?drag.base.ps.map(p=>{const t=Math.max(LOW,Math.min(HIGH,p.step+d));return make(t,keyAlt(t,src().k))}):drag.base.ps};setLane(N)};if(!was&&!drag.on){drag.on=1;change(f)}else{f();draw()}ring(lanes()[drag.i].ps)}return}
  const svg=$('.score',desk);if(!svg)return;$('.ghost',svg)?.remove();if(mode!='move'&&e.pointerType!='touch'&&e.target.closest?.('.score')&&!playing){const w=where(e);if(w.near<0&&(w.pi==0||maps[w.pi]))svg.insertAdjacentHTML('beforeend',`<ellipse class="ghost" cx="${w.x}" cy="${w.y}" rx="6.5" ry="4.6"/>`)}});
addEventListener('pointerup',e=>{const d=drag;drag=null;if(d?.tap&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<9){const p=make(d.w.st,keyAlt(d.w.st,src().k));let i=d.mp[Math.min(d.w.left,d.mp.length-1)]??-1;if(i<0){for(let j=d.w.left;j>=0&&i<0;j--)i=d.mp[j]??-1}
    if(mode=='stack'){sel=anchor=i;stack(p)}else{insert([p],i)}}});
addEventListener('pointercancel',()=>drag=null);
desk.addEventListener('touchmove',e=>{if(drag?.base&&!drag.touch)e.preventDefault()},{passive:false});
const spell=m=>{const k=src().k;for(const a of [0,keyAlt(0,k),sig(k)<0?-1:1,sig(k)<0?1:-1])for(let s=Math.max(LOW,Math.floor(m/12-1)*7-1);s<=Math.min(HIGH,Math.floor(m/12-1)*7+7);s++){const q=make(s,a);if(q.m==m&&(a==0||a==keyAlt(s,k)||a==(sig(k)<0?-1:1)))return q}return make(28)};
desk.addEventListener('click',e=>{const k=e.target.closest('#keysbox [data-m]');if(k&&e.detail==0){const p=spell(+k.dataset.m);mode=='stack'?stack(p):insert([p])}});

/* ---------- Computer keyboard ---------- */
addEventListener('keydown',e=>{if(!D||desk.hidden||/INPUT|SELECT|TEXTAREA|SUMMARY/.test(e.target.tagName))return;const k=e.key,K=k.toLowerCase(),c=e.ctrlKey||e.metaKey,N=lanes(),done=()=>e.preventDefault();if(e.altKey)return;
  if(c){if(K=='z'){done();e.shiftKey?step(redo,undo):step(undo,redo)}else if(K=='y'){done();step(redo,undo)}else if(K=='s'){done();keep(true)}else if(K=='c'&&range().length){clip=structuredClone(range().map(i=>N[i]));$('.out',desk).textContent=`Copied ${clip.length} ${clip.length==1?'note':'notes'}.`}
    else if(K=='v'&&clip){done();change(()=>{const L=[...N];let i=sel;if(i>=0&&isT(L[i]))i=groupStart(L,i)+2;L.splice(i+1,0,...triples(structuredClone(clip)));setLane(triples(L));sel=anchor=i+clip.length})}
    else if(K=='arrowup'||K=='arrowdown'){done();shift(K=='arrowup'?7:-7)}return}
  if(k==' '&&e.target.tagName!='BUTTON'){done();playing?(stop(),draw()):play();return}
  if(playing&&/^(arrow|[a-gr1-5]$|delete|backspace)/.test(K))stop();
  if(/^[a-g]$/.test(K)){done();const l=LET.indexOf(K.toUpperCase()),ref=(N[sel]?.ps[0]||N.slice(0,sel+1).findLast(n=>n.ps.length)?.ps[0])?.step??(lane=='l'?21:28);let s=Math.floor(ref/7)*7+l;if(e.shiftKey){while(s<=ref)s+=7}else{if(s-ref>3)s-=7;if(ref-s>3)s+=7}s=Math.max(LOW,Math.min(HIGH,s));const p=make(s,keyAlt(s,src().k));e.shiftKey?stack(p):insert([p])}
  else if(K=='r'||K=='0'){done();insert([])}else if(/^[1-5]$/.test(k)){done();$(`[data-do="len"][data-v="${[.25,.5,1,2,4][k-1]}"]`,desk).click()}else if(k=='.'){done();$('[data-do="dot"]',desk).click()}else if(K=='t'){done();$('[data-do="trip"]',desk).click()}
  else if(k=='Delete'||k=='Backspace'){done();remove()}else if(k=='ArrowUp'||k=='ArrowDown'){done();shift(k=='ArrowUp'?1:-1)}
  else if(k=='ArrowLeft'||k=='ArrowRight'){done();sel=Math.max(mode=='add'?-1:0,Math.min(N.length-1,sel+(k=='ArrowRight'?1:-1)));if(!e.shiftKey)anchor=sel;draw();if(N[sel])ring(N[sel].ps)}else if(k=='Escape'){anchor=sel;draw()}});

/* ---------- List or desk, by address ---------- */
let leaving=false;
function route(){const id=location.hash.slice(1);if(leaving){leaving=false;return}if(D&&!desk.hidden&&id!=desk.dataset.id&&!keep(true,true)){leaving=true;location.hash=desk.dataset.id;askLeave();return}
  if(D&&!desk.hidden)stop();shelf.hidden=!!id;desk.hidden=!id;if(id){open(id);if(!desk.hidden&&D)desk.scrollIntoView({behavior:'instant'})}else{D=null;desk.innerHTML='';rows()}document.title=id?(D?.t?`Edit ${D.t}`:'New piece'):'Edit pieces'}
addEventListener('hashchange',route);addEventListener('beforeunload',e=>{if(!keep(true))e.preventDefault()});document.addEventListener('visibilitychange',()=>{if(document.hidden)keep(true)});addEventListener('storage',e=>{if(e.key=='library')outside()});addEventListener('library',outside);let W=innerWidth;addEventListener('resize',()=>{if(innerWidth!=W){W=innerWidth;draw()}});document.fonts?.ready.then(()=>D&&draw());route();cloud();
window.EDITOR={from,pieceOf,get D(){return D},set D(v){D=v},get sel(){return sel},get dirty(){return dirty},keep,open,expand};
}
