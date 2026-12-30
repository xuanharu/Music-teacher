/* Shared by the pieces page and the editor: turning a piece into parts, playing it, and storing your changes. */
const LIB=(()=>{
const {store,LET,parseNote,parseSeq,nameOf,audio,tone,tick}=M;
const pretty=s=>s.replace(/([A-G])#/g,'$1♯').replace(/([A-G])b/g,'$1♭'),plain=s=>s.toLowerCase().replace(/đ/g,'d').replace(/ø/g,'o').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’'“”".,]/g,'');
const SIG={C:0,G:1,D:2,A:3,E:4,B:5,'F#':6,F:-1,Bb:-2,Eb:-3,Ab:-4,Db:-5,Gb:-6},sig=k=>{const [r,q]=k.split(' ');if(q=='major')return SIG[r];return {A:0,E:1,B:2,'F#':3,'C#':4,'G#':5,D:-1,G:-2,C:-3,F:-4,Bb:-5,Eb:-6}[r]};

/* ---------- Building the accompaniment from chord names ---------- */
// each chord tone: half steps above the root, then letters above the root
const TYPE={'':[[0,0],[4,2],[7,4]],m:[[0,0],[3,2],[7,4]],dim:[[0,0],[3,2],[6,4]],aug:[[0,0],[4,2],[8,4]],sus2:[[0,0],[2,1],[7,4]],sus4:[[0,0],[5,3],[7,4]],6:[[0,0],[4,2],[7,4],[9,5]],m6:[[0,0],[3,2],[7,4],[9,5]],7:[[0,0],[4,2],[7,4],[10,6]],m7:[[0,0],[3,2],[7,4],[10,6]],maj7:[[0,0],[4,2],[7,4],[11,6]],dim7:[[0,0],[3,2],[6,4],[9,6]],m7b5:[[0,0],[3,2],[6,4],[10,6]],add9:[[0,0],[4,2],[7,4],[2,1]]},CHORDS={},CHORD=/^([A-G][#b]?)(.*)$/,isChord=c=>{const q=c.match(CHORD);return !!q&&q[2] in TYPE};
const chordOf=c=>CHORDS[c]??=(([,r,t])=>{const p=parseNote(r+'4'),l=LET.indexOf(p.l);return TYPE[t].map(([s,i])=>{const L=LET[(l+i)%7],n=parseNote(L+'4').m%12,a=((p.m+s-n)%12+18)%12-6;return {n:L+(a==1?'#':a==-1?'b':a==-2?'bb':a==2?'##':''),pc:(p.m+s)%12,L,a}})})(c.match(CHORD));
// put a chord tone at or above a given pitch, spelled as the chord spells it
const above=(t,min)=>{for(let o=1;o<7;o++){const m=parseNote(t.L+o).m+t.a;if(m>=min)return (Math.abs(t.a)>1?nameOf(m).replace('♯','#')+(Math.floor(m/12)-1):t.n+o)}};
const mid=n=>parseNote(n).m,split=(b,per)=>{const o=[];if(per==6)while(b>3-1e-6){o.push(3);b-=3}while(b>1e-6){const d=[per,4,3,2,1.5,1,.5].find(d=>d<=b+1e-6&&d<=per+1e-6&&[4,3,2,1.5,1,.5].includes(d));o.push(d);b-=d}return o};
function accompany(ch,pat,per,duo){ // returns [upper, lower] sequences; the solo piano version has only the lower one
  const up=[],lo=[],R=d=>`r:${d}`;
  for(const [c,b] of ch){
    if(c=='N'){for(const d of split(b,per)){up.push(R(d));lo.push(R(d))}continue}
    const t=chordOf(c),r=above(t[0],41),five=above(t[2],mid(r)),o=above(t[0],mid(r)+1),tri=t.map(x=>above(x,duo?58:mid(r)+1)).sort((a,b)=>mid(a)-mid(b)),fits=t.length>3&&!duo?tri.filter((_,i)=>i!=tri.findIndex(n=>parseNote(n).l==t[2].L)):tri,C=fits.join('+');
    let left=b;while(left>1e-6){const bar=Math.min(left,per);left-=bar;
      if(pat=='waltz'&&bar%1==0){if(duo){lo.push(...split(bar,per).map(d=>r+':'+d));up.push(R(1));for(let i=1;i<bar;i++)up.push(C+':1')}else{lo.push(r+':1');for(let i=1;i<bar;i++)lo.push(C+':1')}
        if(bar==1&&duo)up[up.length-1]=C+':1'}
      else if(pat=='march'){for(let i=0;i<bar-1e-6;){const d=Math.min(1,bar-i),low=i%2?null:i%4?five:r;if(duo){lo.push(low&&d==1?low+':1':low?low+':'+d:R(d));up.push(low?R(d):C+':'+d)}else lo.push((low||C)+':'+d);i+=d}}
      else if(pat=='broken'||pat=='rock'){const seq=pat=='rock'?[r,five,o]:[r,five,o,five],T=duo?[tri[0],tri[1],tri[2],tri[1]]:null;for(let i=0;i<bar/.5-1e-6;i++){if(duo)up.push(T[pat=='rock'?i%3:i%4]+':.5');else lo.push(seq[i%seq.length]+':.5')}if(duo)lo.push(...split(bar,per).map(d=>r+':'+d))}
      else for(const d of split(bar,per)){if(duo){lo.push(r+':'+d);up.push(C+':'+d)}else lo.push([r,...t.slice(1,3).map(x=>above(x,mid(r)))].sort((a,b)=>mid(a)-mid(b)).join('+')+':'+d)}}}
  return [up.join(' '),lo.join(' ')]}

/* ---------- A warm-up in the key and style of a song we may not print ---------- */
function warmup(s){const [r,q]=s.k.split(' '),min=q=='minor',l=LET.indexOf(r[0]),key=sig(s.k),alt=n=>{const ks=key>0?'FCGDAEB':'BEADGCF';return ks.slice(0,Math.abs(key)).includes(n)?key>0?'#':'b':''};
  const per=s.time[0]*4/s.time[1],six=s.time[1]==8,deg=i=>{const st=l+i,L=LET[((st%7)+7)%7];return L+alt(L)},base=parseNote(r+'4').m>65?3:4,note=i=>{const st=l+i;return deg(i)+(base+Math.floor(st/7))};
  const roots=min?[0,5,3,4,0,3,4,0]:[0,3,1,4,5,3,4,0],qual=i=>(min?['m','dim','','m','','','']:['','m','m','','','m','dim'])[i];
  const cell=(d,k)=>{const hi=d>3?d-7:d,N=i=>note(hi+i);return k==7?`${N(0)}:${per==6?'3 r:1.5 r:1.5':per}`:per==3&&!six?(k%2?`${N(4)}:2 ${N(2)}:1`:`${N(2)}:1 ${N(3)}:1 ${N(4)}:1`):six?Array(per/3).fill(k%2?`${N(4)}:1 ${N(3)}:.5 ${N(2)}:1.5`:`${N(2)}:1 ${N(3)}:.5 ${N(4)}:1.5`).join(' '):k%2?`${N(4)}:2 ${N(3)}:1 ${N(2)}:1`:`${N(2)}:1.5 ${N(3)}:.5 ${N(4)}:2`};
  const low=roots.some((d,k)=>cell(d,k).split(' ').some(t=>t[0]!='r'&&mid(t.split(':')[0])<55));let m=roots.map(cell).join(' ');if(low)m=m.replace(/(\d)(?=:)/g,o=>+o+1);
  return {...s,m,ch:roots.map(d=>`${deg(d)}${qual(d)}:${per}`).join(' '),pat:six?'rock':per==3?'waltz':'broken',grp:six?1.5:undefined,bpm:s.bpm||(per==3&&!six?92:76)}}

/* ---------- Moving music to another key ----------
   Every note moves by the same distance, the shorter way round, and keeps the spelling of the new key. */
function mover(a,b,oct=0){const p=parseNote(a.split(' ')[0]+'4'),q=parseNote(b.split(' ')[0]+'4');let ds=q.m-p.m,dl=q.step-p.step;if(ds>6){ds-=12;dl-=7}if(ds<-6){ds+=12;dl+=7}ds+=12*oct;dl+=7*oct;
  const at=(step,alt)=>parseNote(LET[step%7]+(alt>0?'#':alt<0?'b':'')+Math.floor(step/7));
  const note=n=>{let st=n.step+dl,m=n.m+ds;while(st<5){st+=7;m+=12}while(st>56){st-=7;m-=12}let al=m-at(st,0).m;while(Math.abs(al)>1){st+=Math.sign(al);al=m-at(st,0).m}return at(st,al)};
  return {ds,note,chord:c=>{const k=c.match(CHORD);return c=='N'||!k?c:M.raw(note(parseNote(k[1]+'4'))).slice(0,-1)+k[2]}}}
// the keys inside a piece move along with it; a key that is never written, like D♯ major, becomes its twin
const chgMove=(g,mv)=>g&&Object.fromEntries(Object.entries(g).map(([b,c])=>{if(!c.k)return [b,c];const [r,q]=c.k.split(' '),n=mv.note(parseNote(r+'4')),k=M.raw(n).slice(0,-1)+' '+q;return [b,{...c,k:KEYS.includes(k)?k:KEYS.find(x=>x.split(' ')[1]==q&&parseNote(x.split(' ')[0]+'4').m%12==n.m%12)}]}));
function rekey(q,to,violin){const seq=(s,v)=>s&&M.toSeq(parseSeq(s).map(n=>({...n,ps:n.ps.map(v.note)}))),mv=mover(q.k,to);let best=mv;
  // on the violin, take the octave that keeps the most notes in first position
  if(violin){const N=parseSeq(q.m).flatMap(n=>n.ps),bad=o=>N.filter(p=>!M.violinAt(p.m+mv.ds+12*o)).length,o=[0,1,-1].reduce((a,b)=>bad(b)<bad(a)?b:a);best=mover(q.k,to,o)}
  return {...q,k:to,chg:chgMove(q.chg,mv),m:seq(q.m,best),l:seq(q.l,mv),m2:seq(q.m2,best),l2:seq(q.l2,mv),ch:q.ch&&q.ch.split(' ').map(t=>{const [c,b]=t.split(':');return mv.chord(c)+':'+b}).join(' ')}}

/* ---------- Parts for one tab ---------- */
const lenOf=N=>N.length?N.at(-1).pos+N.at(-1).d:0,perOf=t=>t[0]*4/t[1],DUR=[4,3,2,1.5,1,.75,.5,.25,.125,.0625],bits=b=>{const o=[];while(b>.01){const d=DUR.find(d=>d<=b+.01);if(!d)break;o.push(d);b-=d}return o};
// where the music should stop: at a bar line, or just short of one when it began with a pickup
const target=(max,B)=>{const b=B.at(Math.max(0,max-.01)),r=max-b.start,up=B.get(0).base;return b.end-max<.01||(up&&b.i&&Math.abs(r-(b.len-up))<.01)?max:b.end};
const padTo=(N,tot,B)=>{const o=[...N];let pos=lenOf(N);while(tot-pos>.01){const room=B.at(pos+.005).end-pos;for(const d of bits(Math.min(room,tot-pos))){o.push({pos,d,ps:[],v:6});pos+=d}if(bits(Math.min(room,tot-pos)).length==0&&tot-pos<.2)break}return o};
const plays=p=>!!p.m,chords=s=>(s||'').split(' ').filter(Boolean).map(t=>{const [c,b]=t.split(':');return [c,+b]});
const keyFor=(p,tab)=>tab!='piano'&&p.vi?p.vi.k:p.k;
function build(p,tab,to){let q=plays(p)?p:warmup(to?{...p,k:to}:p);if(tab!='piano'&&q.vi)q={...q,m2:undefined,...q.vi};if(to&&to!=q.k)q=rekey(q,to,tab!='piano');if(q.chg&&tab!='piano'&&p.vi&&!to)q={...q,chg:chgMove(p.chg,mover(p.k,q.k))};const per=perOf(q.time),B=M.barsOf(q.time,q.up,q.chg),grp=q.grp||(q.time[1]==8&&q.time[0]%3==0?1.5:undefined),m=parseSeq(q.m),l=q.l?parseSeq(q.l):null,m2=q.m2?parseSeq(q.m2):null,l2=l&&q.l2?parseSeq(q.l2):null,tot=target(Math.max(...[m,l,m2,l2].map(x=>x?lenOf(x):0)),B);
  let ch=null;if(q.ch){ch=[];let s=0;for(const [c,b] of chords(q.ch)){const d=Math.min(b,tot-s);if(d>.01){ch.push([c,d]);s+=d}}if(tot-s>.01)ch.push(['N',tot-s])}
  const it={time:q.time,up:q.up,nums:i=>M.barNo(i,q.up,q.chg),chg:q.chg&&Object.fromEntries(Object.entries(q.chg).map(([b,c])=>[b,{...c,key:c.k?sig(c.k):undefined}])),grp,key:sig(q.k),bpm:q.bpm,marks:q.marks,ch:ch?.map(([c,b])=>[c=='N'?c:pretty(c),b])},P=(id,name,kind,clef,n,brace,x)=>({id,name,kind,clef,brace,...x,notes:padTo(typeof n=='string'?parseSeq(n):n,tot,B)}),acc=duo=>{if(!q.chg)return accompany(ch,q.pat||'block',per,duo);
    // with changes of meter, each stretch of bars of one length is written on its own
    const R=[[],[]];let s=0,run=[],rp=0;const out=()=>{if(run.length)accompany(run,q.pat||'block',rp,duo).forEach((x,i)=>x&&R[i].push(x));run=[]};for(const [c,b] of ch){let left=b;while(left>.01){const x=B.at(s),d=Math.min(left,x.end-s);if(x.len!=rp){out();rp=x.len}const l=run.at(-1);if(l&&l[0]==c&&left<b)l[1]+=d;else run.push([c,d]);s+=d;left-=d}}out();return R.map(x=>x.join(' '))};
  if(tab=='violin'){it.parts=[P('v','Violin','violin','treble',m)];it.ch=null}
  else if(tab=='piano')it.parts=[P('r','Right hand','piano','treble',m,1),P('l','Left hand','piano','bass',l||(ch?acc()[1]:[]),1)];
  else{const [u,b]=ch?acc(true):[[],l||[]];it.parts=[P('v','Violin','violin','treble',m),P('r','Piano, right','piano','treble',u,1),P('l','Piano, left','piano','bass',b,1)]}
  // second voices share a staff with the first ones, and count as the same hand
  it.parts[0].lane='m';if(l&&tab=='piano')it.parts[1].lane='l';if(m2)it.parts.push(P(it.parts[0].id,it.parts[0].name,it.parts[0].kind,'treble',m2,0,{same:0,lane:'m2'}));if(l2&&tab=='piano')it.parts.push(P('l','Left hand','piano','bass',l2,0,{same:1,lane:'l2'}));
  return {it,k:q.k}}

/* ---------- Repeats: the order in which the bars are played ---------- */
function road(n,mk={}){const o=[],taken=new Set,find=k=>+Object.keys(mk).find(i=>mk[i][k]);let i=0,start=0,jump='';
  while(i<n&&i>=0&&o.length<600){const m=mk[i]||{};if(m.rs)start=i;
    if(m.end==1){let r=i;while(r<n-1&&!mk[r]?.re)r++;if(mk[r]?.re&&(taken.has(r)||jump)){i=r+1;continue}}
    o.push(i);if(m.toc&&jump=='C'){const c=find('coda');if(c>i){i=c;jump='-';continue}}if(m.fine&&jump=='F')break;
    if(m.re&&!jump&&!taken.has(i)){taken.add(i);i=start;continue}
    if(m.go&&!jump){jump=m.go[2]||'-';i=m.go[1]=='S'?find('seg')||0:0;continue}i++}
  return o}

/* ---------- Playing a score ----------
   f: {speed(), metro(), vol(part), step(position, events), end(), from} and it returns a function that stops the music. */
// a second voice is as loud as the first voice of its hand
const LOUD={pp:2.2,p:3.4,mp:4.8,mf:6,f:7.8,ff:9.5};
function perform(it,f){const P=it.parts,per=perOf(it.time),B=M.barsOf(it.time,it.up,it.chg),EV=[],barOf=B.of;
  const level=[];P.forEach((pt,i)=>{let v=6,ramp=null;const N=pt.notes,lv=level[i]=[];N.forEach((n,j)=>{const k=n.k||{};if(k.y&&LOUD[k.y]){v=LOUD[k.y];ramp=null}
      if(k.h){let e=j+1;while(e<N.length&&!N[e].k?.H)e++;if(e<N.length)ramp={a:n.pos,b:N[e].pos,v,to:LOUD[N[e].k.y]||Math.max(2,Math.min(9.5,v+(k.h=='<'?3:-3)))}}
      let now=v;if(ramp){const q=Math.min(1,(n.pos-ramp.a)/(ramp.b-ramp.a||1));now=ramp.v+(ramp.to-ramp.v)*q;if(q>=1){v=ramp.to;ramp=null}}if(pt.same!=null)now=level[pt.same].findLast(q=>q[0]<=n.pos+1e-3)?.[1]??6;lv.push([n.pos,now]);if(k.y=='sfz')now=9.5;
      let d=n.d;for(let q=j;N[q].t&&N[q+1];q++)d+=N[q+1].d;EV.push({i,j,n,pos:n.pos,d,tied:!!(j&&N[j-1].t),loud:now/6*(n.v/6)*(n.a?1.35:1)})})});
  EV.sort((a,b)=>a.pos-b.pos||a.i-b.i);const times=[...new Set(EV.map(e=>e.pos.toFixed(3)))].map(Number),total=Math.max(0,...EV.map(e=>e.pos+e.n.d)),bars=[];times.forEach(t=>(bars[barOf(t)]??=[]).push(t));
  // rit. and accel. stretch the beat until “a tempo”
  const bend=[];EV.forEach(e=>{const w=e.n.k?.w||'';if(/\b(rit|rall)/i.test(w))bend.push([e.pos,1.7]);else if(/\baccel/i.test(w))bend.push([e.pos,.62]);else if(/a tempo|tempo i\b|tempo primo/i.test(w))bend.push([e.pos,0])});
  const pull=t=>{const i=bend.findLastIndex(b=>b[0]<=t+1e-6);if(i<0||!bend[i][1])return 1;const to=Math.min(bend[i+1]?.[0]??total,bend[i][0]+2*per);return 1+(bend[i][1]-1)*Math.min(1,(t-bend[i][0])/(to-bend[i][0]||1))};
  const seq=[];for(const b of road(bars.length,it.marks))(bars[b]||[]).forEach((t,i,a)=>seq.push([t,a[i+1]??Math.min(total,B.get(b).end)]));
  let first=0;if(f.from)first=Math.max(0,seq.findIndex(s=>s[0]>=f.from-1e-3));
  const above1=(p,T)=>{const key=B.last(barOf(T),'key')??it.key??0,st=p.step+1,l=LET[st%7],n=Math.abs(key),alt=(key>0?'FCGDAEB':'BEADGCF').slice(0,n).includes(l)?key>0?'#':'b':'';return parseNote(l+alt+Math.floor(st/7)).m};
  const c=audio();let t=c.currentTime+.15,ts=[],over=false;
  const go=i=>{if(over)return;if(i>=seq.length){over=true;f.end?.();return}const [T,N]=seq[i],sp=60/f.speed()*(it.bpm||90)/(B.last(barOf(T),'bpm')||it.bpm||90)*pull(T),E=EV.filter(e=>Math.abs(e.pos-T)<1e-3),hold=E.some(e=>e.n.k?.o)?2:1;
    for(const e of E){if(e.tied)continue;const k=e.n.k||{},K=P[e.i].kind,d=e.d*sp*hold,vol=(f.vol?f.vol(e.i):.8)*e.loud;e.n.ps.forEach(p=>{if(k.r&&d>.25){const w=above1(p,T);for(let q=0,s=.1;q<d-.02;q+=s)tone(Math.round(q/s)%2?w:p.m,t+q,s*1.05,vol,K)}else tone(p.m,t,Math.max(.09,e.n.s?d*.38:k.e?d:d*.95),vol,K)})}
    if(f.metro?.()){const b=B.at(T),u=4/b.time[1];for(let k=Math.ceil((T-b.base)/u-1e-3);b.base+k*u<N-1e-3;k++)tick(t+(b.base+k*u-T)*sp,!k&&!it.chg?.[b.i]?.cont)}
    ts=[setTimeout(()=>!over&&f.step?.(T,E),Math.max(0,(t-c.currentTime)*1000))];t+=(N-T)*sp*hold;ts.push(setTimeout(()=>go(i+1),Math.max(0,(t-c.currentTime)*1000-60)))};
  go(first);return ()=>{over=true;ts.forEach(clearTimeout)}}

/* ---------- The library: what comes with the site, plus your own changes, kept in this browser ----------
   saved = {pieces: {id: piece}, removed: [ids]}. A built-in piece that you edit is stored whole under its own id. */
const BUILTIN=[...PIECES,...SONGS],own=id=>!BUILTIN.some(p=>p.id==id);
const load=()=>{try{const s=JSON.parse(store.get('library'))||{};return {pieces:s.pieces||{},removed:Array.isArray(s.removed)?s.removed:[]}}catch{return {pieces:{},removed:[]}}};
const save=s=>{const t=JSON.stringify(s);store.set('library',t);return store.get('library')==t};
const every=()=>{const s=load();return [...BUILTIN.map(p=>s.pieces[p.id]||p),...Object.values(s.pieces).filter(p=>own(p.id))]};
const all=()=>{const gone=new Set(load().removed);return every().filter(p=>!gone.has(p.id))};
const KEYS=['C','G','D','A','E','B','F#','F','Bb','Eb','Ab','Db','Gb'].map(k=>k+' major').concat(['A','E','B','F#','C#','G#','D','G','C','F','Bb','Eb'].map(k=>k+' minor'));
const METERS=['2/4','3/4','4/4','2/2','3/2','5/4','6/4','3/8','6/8','9/8','12/8'],PATS={block:'Held chords',broken:'Broken chords',march:'March (bass, chord)',waltz:'Waltz (bass, chord, chord)',rock:'Rocking, for 6/8'};
// Checks a piece that comes from a file, and keeps only the parts that make sense
function clean(p){if(!p||typeof p!='object'||!/^[\w-]{1,80}$/.test(p.id)||typeof p.t!='string'||!p.t.trim())return null;const str=(v,n=200)=>typeof v=='string'?v.slice(0,n):'',num=(v,a,b)=>Number.isFinite(+v)&&v!=null?Math.max(a,Math.min(b,+v)):undefined;
  const tok=/^(r|[A-G][#b]?[0-8](\+[A-G][#b]?[0-8])*):(4|3|2|1\.5|1|0?\.75|0?\.5|0?\.25|0?\.125|0?\.0625|T([3-9]|[1-4]\d)?)(\/[\w]*(\{[^{}\s]*\})?)?$/,seq=s=>{const a=str(s,200000).split(/\s+/).filter(Boolean);return a.length&&a.every(x=>tok.test(x))?a.join(' ').replace(/:0\./g,':.'):undefined},chs=s=>{const a=str(s,20000).split(/\s+/).filter(Boolean);return a.length&&a.every(x=>{const [c,b]=x.split(':');return (c=='N'||isChord(c))&&+b>0&&+b<=16&&+b*2%1==0})?a.join(' ').replace(/:0\./g,':.'):undefined};
  const time=Array.isArray(p.time)&&METERS.includes(p.time.join('/'))?p.time.map(Number):[4,4],o={id:p.id,t:str(p.t).trim(),by:str(p.by),also:str(p.also),col:str(p.col,60)||'My pieces',k:KEYS.includes(p.k)?p.k:'C major',time,up:Math.round((num(p.up,0,perOf(time)-.5)||0)*2)/2||undefined,bpm:num(p.bpm,30,200),st:str(p.st,60),say:str(p.say,1000),lv:[0,1,2].map(i=>{const v=p.lv?.[i];return v>=1&&v<=5?Math.round(v):null}),m:seq(p.m),m2:seq(p.m2),l:seq(p.l),l2:seq(p.l2),ch:chs(p.ch),pat:PATS[p.pat]?p.pat:'block'};
  if(/^https:\/\/[^\s"<>]+$/.test(p.src||''))o.src=p.src;if(p.vi&&seq(p.vi.m))o.vi={k:KEYS.includes(p.vi.k)?p.vi.k:o.k,m:seq(p.vi.m),ch:chs(p.vi.ch)};
  if(p.marks&&typeof p.marks=='object'){const mk={};for(const [b,m] of Object.entries(p.marks))if(/^\d{1,4}$/.test(b)&&m&&typeof m=='object'){const x={};for(const f of ['rs','re','seg','coda','toc','fine'])if(m[f])x[f]=1;if(m.end==1||m.end==2)x.end=+m.end;if(/^D[CS][FC]?$/.test(m.go||''))x.go=m.go;if(Object.keys(x).length)mk[b]=x}if(Object.keys(mk).length)o.marks=mk}
  if(p.chg&&typeof p.chg=='object'){const g={};for(const [b,c] of Object.entries(p.chg))if(/^\d{1,4}$/.test(b)&&c&&typeof c=='object'){const x={};if(Array.isArray(c.time)&&c.time.length==2&&c.time[0]>=1&&c.time[0]<=24&&[2,4,8,16].includes(+c.time[1])&&c.time[0]%1==0)x.time=c.time.map(Number);const n=num(c.len,.0625,24);if(n&&n*16%1==0)x.len=n;if(KEYS.includes(c.k))x.k=c.k;if(c.bpm)x.bpm=Math.round(num(c.bpm,20,300)||0)||undefined;for(const s of ['r','l'])if(c[s]=='treble'||c[s]=='bass')x[s]=c[s];if(c.cont)x.cont=1;if(!x.bpm)delete x.bpm;if(Object.keys(x).length)g[b]=x}if(Object.keys(g).length)o.chg=g}
  if(!o.m){delete o.l;delete o.m2}if(!o.l)delete o.l2;for(const k in o)if(o[k]===undefined||o[k]==='')delete o[k];return o}
// is this exactly what pieces-data.js already says?
const matches=p=>{const b=BUILTIN.find(b=>b.id==p.id);return !!b&&JSON.stringify(clean(b))==JSON.stringify(clean(p))};
// an edit that has been copied into pieces-data.js needs no copy in the browser any more
{const s=load(),done=Object.keys(s.pieces).filter(id=>matches(s.pieces[id]));if(done.length){done.forEach(id=>delete s.pieces[id]);save(s)}}
// a piece written the way pieces-data.js writes it
const ORDER=['id','t','by','also','col','k','time','up','grp','chg','bpm','st','lv','pat','say','m','m2','l','l2','ch','vi','marks','src'];
function code(p){const q=clean(p),b=BUILTIN.find(b=>b.id==p.id);if(b?.grp&&b.time.join()==q.time.join())q.grp=b.grp;if(!q.m)delete q.pat;
  const v=x=>typeof x=='string'?"'"+x.replace(/\\/g,'\\\\').replace(/'/g,"\\'").replace(/\r?\n/g,'\\n')+"'":Array.isArray(x)?'['+x.map(v).join(', ')+']':x&&typeof x=='object'?'{ '+Object.entries(x).filter(e=>e[1]!==undefined).map(([k,y])=>k+': '+v(y)).join(', ')+' }':String(x);
  return '{\n'+ORDER.filter(k=>q[k]!==undefined).map(k=>'        '+k+': '+v(q[k])).join(',\n')+'\n    }'}
return {matches,code,LEVELS,KEYS,METERS,PATS,pretty,plain,sig,isChord,chords,accompany,warmup,build,road,perform,plays,perOf,lenOf,target,padTo,bits,DUR,BUILTIN,own,load,save,every,all,clean,mover,chgMove,keyFor};
})();
