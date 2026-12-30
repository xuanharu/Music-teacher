/* Step-by-step piano and violin lessons, made from the notes of any piece in the library.
   A piece is cut into short parts. Each part is taught with the right hand, then the left hand, then both, and is then joined to the part before it.
   On the violin the two hands do different jobs, so a part is taught with the bow on open strings, then the fingers plucked, then both.
   The notes fall towards the keys, or the strings, they belong to. */
{
const {$,$$,store,esc,nameOf,audio,tone,tick,engrave,pianoHTML}=M,{pretty,plain,plays,all,build,lenOf,KEYS,keyFor}=LIB,{parseNote,FING}=M;
const EPS=1e-3,key=(h,pos,m)=>h+'|'+pos.toFixed(3)+'|'+m,round=x=>Math.round(x*1e6)/1e6,uniq=a=>[...new Set(a)],listing=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' and '+a.at(-1);
const HAND={r:'right hand',l:'left hand',v:'violin'},COLOR={r:['#e0607f','#b83a5e'],l:['#52b1a8','#2f7f79']};
const levelOf=(p,inst)=>inst=='violin'?p.lv[1]||p.lv[2]:p.lv[0],PIECES_=(inst='piano')=>all().filter(p=>levelOf(p,inst)&&(plays(p)||!LIB.own(p.id))),idOf=(p,inst)=>(inst=='violin'?'violin/':'')+p.id;
const readDone=()=>{try{return JSON.parse(store.get('learn'))||{}}catch{return {}}},writeDone=(id,v)=>store.set('learn',JSON.stringify({...readDone(),[id]:v}));

/* ---------- Suggested fingers ----------
   For two fingers of the right hand: the half steps between them that are possible, comfortable and relaxed (after Parncutt and others, 1997).
   The left hand is worked out as its mirror image. */
const SPAN={12:[-5,-3,1,5,8,10],13:[-4,-2,3,7,10,12],14:[-3,-1,5,9,12,14],15:[-1,1,7,10,13,15],23:[1,1,1,2,3,5],24:[1,1,3,4,5,7],25:[2,2,5,6,8,10],34:[1,1,1,2,2,4],35:[1,1,3,4,5,7],45:[1,1,1,2,3,5]};
const reach=(a,b,s)=>{if(a==b)return s?Math.min(11,5+Math.abs(s)*.5):0;if(!s)return 8;if(a>b){[a,b]=[b,a];s=-s}const [p,c,r,R,C,P]=SPAN[a*10+b],out=(lo,hi)=>Math.max(0,lo-s,s-hi);return Math.min(11,out(r,R)+2*out(c,C)+5*out(p,P)+(s<0?1:0))};
const SETS=[[],[],[],[],[],[]];for(let b=1;b<32;b++){const f=[1,2,3,4,5].filter(i=>b>>(i-1)&1);SETS[f.length].push(f)}
const black=m=>!!nameOf(Math.abs(m))[1];
function fingers(groups,h){ // groups: [{pos, end, ms (low to high), f}] → a Map from note to finger
  const out=new Map,s=h=='l'?-1:1;let prev=null;const trail=[];
  const flush=()=>{if(!prev)return;let k=prev.cost.indexOf(Math.min(...prev.cost));for(let i=trail.length-1;i>=0;i--){const t=trail[i],F=t.sets[k];t.ms.forEach((m,j)=>out.set(key(h,t.pos,Math.abs(m)),F[j]));k=t.back[k]}trail.length=0;prev=null};
  for(const g of groups){const ms=g.ms.map(m=>m*s).sort((a,b)=>a-b);if(ms.length>5){flush();continue}
    let sets=SETS[ms.length];if(g.f&&ms.length==1)sets=[[+g.f]];
    const own=sets.map(F=>F.reduce((c,f,i)=>c+(black(ms[i])?f==1?1.2:f==5?.6:0:0)+(f==4?.3:0)+(i?reach(F[i-1],f,ms[i]-ms[i-1]):0),0)+(F.length>2?reach(F[0],F.at(-1),ms.at(-1)-ms[0]):0));
    const back=[],cost=sets.map((F,i)=>{if(!prev)return own[i];let best=1e9;prev.sets.forEach((G,j)=>{const w=ms.length>2&&prev.ms.length>2?.15:g.pos-prev.end>=1?.4:1,c=prev.cost[j]+w*(reach(G[0],F[0],ms[0]-prev.ms[0])+reach(G.at(-1),F.at(-1),ms.at(-1)-prev.ms.at(-1)))/2;if(c<best){best=c;back[i]=j}});return best+own[i]});
    prev={ms,sets,cost,back,pos:g.pos,end:g.end};trail.push(prev)}
  flush();return out}

/* ---------- Strings, fingers and bows for the violin ---------- */
const STR=['G','D','A','E'],OPENS=STR.map((s,i)=>parseNote(s+[3,4,4,5][i])),ORD={3:'third',5:'fifth',7:'seventh',9:'ninth'},BOW={d:'down bow',u:'up bow'},arrow=f=>/low/.test(f)?'↓':/high/.test(f)?'↑':'';
// which string takes each note of a chord, or null when no hand could reach it. Without a chord it is the usual place in first position
function place(N){let best=null,min=1e9;const go=(i,used,c)=>{if(c>=min)return;if(i==N.length){const s=[...used].sort();for(let j=1;j<s.length;j++)c+=(s[j]-s[j-1]-1)*8;if(c<min){min=c;best=[...used]}return}for(let s=0;s<4;s++){const k=N[i].m-OPENS[s].m;if(k<0||k>31||used.includes(s))continue;go(i+1,[...used,s],c+(k>7?(s==3?3:9)+k*.4:k==7?1:0))}};go(0,[],0);return best}
function strings(groups){const out=new Map,high=[];for(const g of groups){let N=[...g.notes].sort((a,b)=>b.m-a.m).slice(0,4),S=place(N);while(!S&&N.length>1){N.pop();S=place(N)}if(!S)continue;
    N.forEach((n,i)=>{const s=S[i],k=n.m-OPENS[s].m,v={s,k,pos:1};if(k<=7){v.f=FING[k]=='open'?'0':FING[k].at(-1);v.lab=v.f+arrow(FING[k])}else v.st=n.step-OPENS[s].step;out.set(key('v',n.pos,n.m),v)});
    // notes above first position that follow each other share one place of the hand
    const H=N.map(n=>out.get(key('v',n.pos,n.m))).filter(v=>v.st);if(H.length)(high.at(-1)?.open?high.at(-1):high[high.push({open:true,v:[]})-1]).v.push(...H);else if(high.length)high.at(-1).open=false}
  const fit=t=>{let p=3;while(t>p+3)p+=2;return p};for(const h of high){const p=fit(Math.max(...h.v.map(v=>v.st)));for(const v of h.v){v.pos=v.st<p?fit(v.st):p;v.f=v.lab=String(Math.max(1,v.st-v.pos+1))}}
  return out}
// Down and up bows take turns. Notes that are tied or slurred share a bow, a pickup is bowed so that the first full bar starts down, and after a rest a new bar starts down again
function bows(N,B,up){let out;const run=begin=>{out=[];let last=null,slur=false,used=0,end=0;N.forEach((n,j)=>{if(!n.ps.length)return;const b=B.at(n.pos),held=j&&N[j-1].t,first=Math.abs(n.pos-b.start)<EPS;if(held){if(out.length)used+=n.d}else{const share=slur&&used+n.d<=4+EPS;if(!share){last=!last?begin:first&&n.pos-end>=1-EPS?'d':last=='d'?'u':'d';used=0}used+=n.d;out.push([n.pos,last,share])}
    if(n.k?.E)slur=false;if(n.k?.S&&N.slice(j+1).some(x=>x.k?.E))slur=true;end=n.pos+n.d});
  };run('d');if(up&&out.find(x=>x[0]>=up-EPS)?.[1]=='u')run('u');
  return p=>{const x=out.findLast(x=>x[0]<=p+EPS)||out[0];return {bow:x?.[1]||'d',share:!!x&&x[2]&&Math.abs(x[0]-p)<EPS}}}

/* ---------- A piece as a lesson ---------- */
function course(p,inst='piano'){const V=inst=='violin',HS=V?['v']:['r','l'],both=HS.join('');
  const k0=keyFor(p,inst),saved=store.get('key-'+p.id),to=KEYS.includes(saved)&&saved.split(' ')[1]==k0.split(' ')[1]&&saved!=k0?saved:null,{it,k}=build(p,inst,to),B=M.barsOf(it.time,it.up,it.chg),end=lenOf(it.parts[0].notes),bars=B.of(end-.01)+1;
  // the notes that begin in a stretch of the piece. A note held over from before the stretch is played again at its start
  const slice=(a,z,hands=both)=>{const by=new Map;it.parts.forEach(pt=>{if(!hands.includes(pt.id))return;const N=pt.notes;N.forEach((n,j)=>{if(!n.ps.length||n.pos<a-EPS||n.pos>=z-EPS)return;if(j&&N[j-1].t&&N[j-1].pos>=a-EPS)return;let d=n.d,o=j;for(let q=j;N[q].t&&N[q+1]&&N[q+1].pos<z-EPS;q++)d+=N[q+1].d;while(o&&N[o-1].t)o--;
      n.ps.forEach(x=>{const id=key(pt.id,n.pos,x.m),was=by.get(id);if(was)was.d=Math.max(was.d,d);else by.set(id,{h:pt.id,m:x.m,name:x.name,oct:Math.floor(x.step/7),step:x.step,pos:n.pos,d,f:n.f,o:N[o].pos})})})});return [...by.values()].sort((a,b)=>a.pos-b.pos||a.m-b.m)};
  const onsets=L=>{const o=[];for(const n of L){const g=o.at(-1);if(g&&Math.abs(g.pos-n.pos)<EPS)g.notes.push(n);else o.push({pos:n.pos,notes:[n]})}return o};
  const G0=V?onsets(slice(0,end)):[],F=V?strings(G0):new Map,bow=V?bows(it.parts[0].notes,B,it.up):null,lost=V?G0.reduce((a,g)=>a+g.notes.filter(n=>!F.has(key('v',n.pos,n.m))).length,0):0;if(!V)for(const h of 'rl')for(const [a,b] of fingers(onsets(slice(0,end,h)).map(g=>({pos:g.pos,end:Math.max(...g.notes.map(n=>n.pos+n.d)),ms:g.notes.map(n=>n.m),f:g.notes[0].f})),h))F.set(a,b);
  const notes=(a,z,h)=>V?slice(a,z).filter(n=>F.has(key('v',n.o,n.m))).map(n=>{const v=F.get(key('v',n.o,n.m));return {...n,f:v.lab,v,...bow(n.pos)}}):slice(a,z,h).map(n=>({...n,f:F.get(key(n.h,n.o,n.m))}));
  // the bowing step: the same rhythm on the open strings
  const opened=N=>{const seen=new Set;return N.map(n=>{const o=OPENS[n.v.s];return {...n,m:o.m,name:o.name,oct:Math.floor(o.step/7),f:'0',v:{s:n.v.s,k:0,f:'0',lab:'0',pos:1}}}).filter(n=>{const id=key('v',n.pos,n.m);return !seen.has(id)&&seen.add(id)})},stepNotes=s=>{const N=notes(s.from,s.to,s.hands);return s.kind=='o'?opened(N):N};
  // short parts: two bars, or only one when it is full of notes
  const busy=Array.from({length:bars},(_,i)=>{const b=B.get(i);return Math.max(...HS.map(h=>onsets(slice(b.start,b.end,h)).length))}),parts=[];
  for(let i=0;i<bars;){let j=i,full=0,sum=0;while(j<bars){const small=!busy[j]||B.get(j).len<LIB.perOf(B.get(j).time)-EPS;if(full&&!small&&(full>=2||sum+busy[j]>16))break;sum+=busy[j];if(!small)full++;j++}parts.push({a:i,z:j,sum});i=j}
  const Z=parts.at(-1),Y=parts.at(-2);if(Y&&Z.z-Z.a==1&&Y.sum+Z.sum<=14){Y.z=Z.z;parts.pop()}
  const sign=(P,h)=>{const s=B.get(P.a).start;return notes(s,B.get(P.z-1).end,h).map(n=>[round(n.pos-s),n.m,round(n.d)].join()).join(' ')},seen={r:new Map,l:new Map,v:new Map};
  parts.forEach((P,i)=>{P.i=i;P.from=B.get(P.a).start;P.to=Math.min(end,B.get(P.z-1).end);P.same={};for(const h of HS){const s=sign(P,h);P[h]=!!s;if(s){if(seen[h].has(s))P.same[h]=seen[h].get(s);else seen[h].set(s,i)}}});
  // music that comes back keeps the fingers it was first learned with
  if(!V)for(const P of parts)for(const h of 'rl')if(P.same[h]!=null){const a=slice(parts[P.same[h]].from,parts[P.same[h]].to,h);slice(P.from,P.to,h).forEach((n,i)=>{const f=a[i]&&F.get(key(h,a[i].o,a[i].m));if(f&&n.o>=P.from-EPS)F.set(key(h,n.o,n.m),f)})}
  const steps=[],add=(part,kind,hands,a,z)=>steps.push({id:part+kind,part,kind,hands,a,z,from:B.get(a).start,to:Math.min(end,B.get(z-1).end)});
  const w=parts.length;if(V){parts.forEach((P,i)=>{if(!P.v)return;add(i,'o','v',P.a,P.z);if(notes(P.from,P.to).some(n=>n.v.k)){add(i,'f','v',P.a,P.z);add(i,'b','v',P.a,P.z)}if(i)add(i,'j','v',parts[i-1].a,P.z)});if(w>1)add(w,'b','v',0,bars)}
  else{parts.forEach((P,i)=>{if(P.r)add(i,'r','r',P.a,P.z);if(P.l)add(i,'l','l',P.a,P.z);if(P.r&&P.l)add(i,'b','rl',P.a,P.z);if(i&&(P.r||P.l))add(i,'j','rl',parts[i-1].a,P.z)});
  if(w>1){if(parts.some(P=>P.r))add(w,'r','r',0,bars);if(parts.some(P=>P.l))add(w,'l','l',0,bars);if(parts.some(P=>P.r&&P.l))add(w,'b','rl',0,bars)}}
  // what is written with a violin note: the finger below, the bow above, and open strings instead of the notes in the bowing step
  const at=(n,x)=>F.get(key('v',n.pos,x.m)),label=(n,held,s,pt)=>held||pt.same!=null||s.kind=='o'?'':n.ps.map(x=>at(n,x)).filter(Boolean).sort((a,b)=>a.s-b.s).map(v=>v.lab).join(' '),mark=(n,held,s,pt)=>{const x={};if(!held&&n.ps.length&&pt.same==null&&s.kind!='f'){const b=bow(n.pos);if(!b.share)x.bow=b.bow}if(s.kind=='o'){const O=N=>uniq(N.ps.map(q=>{let j=pt.notes.indexOf(N);while(j&&pt.notes[j-1].t)j--;return F.get(key('v',pt.notes[j].pos,q.m))?.s}).filter(q=>q!=null)).sort().map(q=>OPENS[q]);x.ps=O(n)}return x};
  // the sheet music of one step
  const sheet=s=>{const off=s.from,own=it.parts.map((pt,i)=>({pt,i})).filter(x=>s.hands.includes(x.pt.id)),first=own.filter(x=>x.pt.same==null),chg={};
    for(let b=s.a;b<s.z;b++){const c={...(it.chg?.[b]||{})};if(b==s.a){delete c.key;delete c.time;delete c.cont;for(const h of 'rl'){const v=B.last(b,h);if(v)c[h]=v}if(b&&B.get(b).len!=LIB.perOf(B.get(b).time))c.len=B.get(b).len}if(Object.keys(c).length)chg[b-s.a]=c}
    const time=B.get(s.a).time,o={time,up:s.a?undefined:it.up,chg,grp:time.join()==it.time.join()?it.grp:time[1]==8&&time[0]%3==0?1.5:undefined,key:B.last(s.a,'key')??it.key,bpm:it.bpm,nums:i=>it.nums(i+s.a),near:1,open:s.z<bars};
    if(it.ch){o.ch=[];let q=0;for(const [c,b] of it.ch){const x=Math.max(q,s.from),y=Math.min(q+b,s.to);if(y-x>EPS)o.ch.push([c,y-x]);q+=b}}
    o.parts=own.map(({pt})=>({...pt,brace:first.length>1&&pt.same==null?pt.brace:0,same:pt.same==null?undefined:first.findIndex(x=>x.i==pt.same),notes:pt.notes.map((n,j)=>({n,held:j&&pt.notes[j-1].t})).filter(x=>x.n.pos>=s.from-EPS&&x.n.pos<s.to-EPS).map(({n,held})=>({...n,f:undefined,pos:round(n.pos-off),...(V?mark(n,held,s,pt):{}),fg:V?label(n,held,s,pt):pt.same==null&&!held?n.ps.map(x=>F.get(key(pt.id,n.pos,x.m))||'').join(''):''}))}));
    return o};
  return {p,inst,V,lost,it,k,B,bars,parts,steps,notes,stepNotes,onsets,sheet,tempo:s=>B.last(s.a,'bpm')||it.bpm||90}}

/* ---------- What the teacher says ---------- */
const beatWord=d=>({4:'four beats',3:'three beats',2:'two beats',1:'one beat',.5:'half a beat',.25:'a quarter of a beat'})[d];
const full=n=>n.name+n.oct,withF=n=>full(n)+(n.f?` with finger ${n.f}`:'');
const rhythm=(L,T)=>{const D=uniq(L.map(n=>round(n.d)));if(D.length==1&&beatWord(D[0]))T.push(`Every note lasts ${beatWord(D[0])}, so keep them even.`);
  else if(D.some(d=>M.tup(d)))T.push('Some notes divide the beat into three or more equal parts. Say “trip-a-let” for a group of three.');
  else if(D.includes(1.5))T.push('A note of one and a half beats is followed by a short one. Count “one and two and”: the short note comes on the last “and”.');
  else if(D.includes(.75))T.push('The long and short pair fills one beat. Hold the first note for three quarters of it.');
  else{const a=Math.max(...D),b=Math.min(...D);if(beatWord(a)&&beatWord(b))T.push(`The longest note lasts ${beatWord(a)} and the shortest ${beatWord(b)}. A longer bar on screen means a longer note.`)}};
// the violin: one job at a time
const spot=v=>v.k?`${STR[v.s]} string, ${v.pos>1?`finger ${v.f} in ${ORD[v.pos]||v.pos+'th'} position`:FING[v.k].replace(/(low |high )?(\d)/,(_,a,d)=>(a||'')+'finger '+d)}`:`open ${STR[v.s]} string`;
function violinAdvice(C,s){const T=[],P=C.parts[s.part],L=C.stepNotes(s),G=C.onsets(L),g0=G[0],n0=g0.notes[0],names=uniq(L.map(n=>n.v.s)),turns=G.slice(1).filter((g,i)=>!g.notes.some(n=>G[i].notes.some(x=>x.v.s==n.v.s))).length,start=`Start with ${n0.bow=='d'?'a down bow (⊓), pulling from the frog towards the tip':'an up bow (V), pushing from the tip towards the frog'}.`;
  if(s.kind=='j'){const Q=C.parts[s.part-1],x=C.onsets(C.notes(P.from,P.to))[0].notes[0];T.push(`Play part ${Q.i+1} and part ${P.i+1} with no gap between them.`,`Part ${P.i+1} begins on ${full(x)}: ${spot(x.v)}, ${BOW[x.bow]}. Have the finger ready before part ${Q.i+1} ends.`,'If you stop at the join, practise only the last bar before it and the first bar after it.');return T}
  if(!P){T.push('Play the piece from beginning to end, slowly at first. Keep the bow moving if you miss a note.');if(C.it.marks)T.push('This run goes straight through once, without the repeats. The piece page plays them.');T.push('When it is easy, raise the speed one step at a time.');if(C.lost)T.push(`${C.lost} ${C.lost==1?'note is':'notes are'} left out because the violin cannot reach ${C.lost==1?'it':'them'}.`);return T}
  if(s.kind=='o'){T.push(L.some((n,i)=>n.v.k)||C.notes(s.from,s.to).some(n=>n.v.k)?'Rest the left hand. Bow only the open strings, in the rhythm of the music.':'This part uses only open strings, so the bow does all the work.',start,names.length==1?`Everything is on the ${STR[names[0]]} string, so keep your elbow at one height.`:`The strings are ${listing(names.map(i=>STR[i]))}, and the bow changes string ${turns==1?'once':turns+' times'}. Move your elbow to the new string just before the bow gets there.`);rhythm(L,T);return T}
  if(s.kind=='f'){if(P.same.v!=null)T.push(`These are the same notes as in part ${P.same.v+1}. See if you can find them without looking.`);T.push('Put the bow down and pluck. Say the name of each note as you play it.');
    const by=names.sort().map(i=>[i,[...new Map(L.filter(n=>n.v.s==i&&n.v.pos==1).sort((a,b)=>a.m-b.m).map(n=>[n.m,n])).values()]]).filter(x=>x[1].length);if(by.length)T.push(by.map(([i,N])=>`${STR[i]} string: ${N.map(n=>n.name+' '+(n.v.k?FING[n.v.k]:'open')).join(', ')}`).join('. ')+'.');
    const shift=uniq(L.filter(n=>n.v.pos>1).map(n=>n.v.pos)).sort((a,b)=>a-b);if(shift.length)T.push(`Some notes are higher than first position. Slide the whole hand, thumb too, up to ${listing(shift.map(x=>ORD[x]||x+'th'))} position.`);
    const close=[],wide=[];for(const [i,N] of by)N.forEach((n,j)=>{const m=N[j+1];if(m&&n.v.k&&+m.v.f==+n.v.f+1){if(m.m-n.m==1)close.push([i,n,m]);else if(m.m-n.m==2)wide.push([i,n,m])}});
    if(close.length){const [i,a,b]=close[0];T.push(`On the ${STR[i]} string, fingers ${a.v.f} and ${b.v.f} touch each other, because ${a.name} and ${b.name} are only a half step apart.`)}else if(wide.length){const [i,a,b]=wide[0];T.push(`On the ${STR[i]} string, leave a space between fingers ${a.v.f} and ${b.v.f}.`)}
    if(T.length<4&&L.filter(n=>n.v.k).length>1)T.push('When the notes go up on one string, leave the lower fingers down.');return T.slice(0,5)}
  T.push(`Begin on ${listing(g0.notes.map(n=>full(n)+' ('+spot(n.v)+')'))}. ${start}`,'Put each finger down just before the bow moves, so the note starts clean.');if(L.some(n=>n.share))T.push('Notes under one slur share a bow. Keep the bow moving while the fingers change.');if(turns)T.push(`The string changes ${turns==1?'once':turns+' times'}. Lead with the elbow, and do not lift the bow.`);if(G.some(g=>g.notes.length>1))T.push('Where two notes come together, rest the bow on both strings with equal weight. With three or four, roll from the lowest up.');return T}
function advice(C,s){if(C.V)return violinAdvice(C,s);const T=[],P=C.parts[s.part],whole=!P,L=C.notes(s.from,s.to,s.hands),bar=b=>C.it.nums(b),unit=b=>4/C.B.get(b).time[1];
  if(s.kind=='j'){const Q=C.parts[s.part-1],first=['r','l'].map(h=>C.notes(P.from,P.to,h)).filter(x=>x.length).map(x=>`the ${HAND[x[0].h]} needs ${listing(x.filter(n=>n.pos-x[0].pos<EPS).map(full))}`);T.push(`Play part ${Q.i+1} and part ${P.i+1} with no gap between them.`,`Look ahead before part ${Q.i+1} ends. In part ${P.i+1}, ${listing(first)}.`,'If you stop at the join, practise only the last bar before it and the first bar after it.');return T}
  if(whole){T.push(s.hands=='rl'?'Play the piece from beginning to end, slowly at first. Keep going if you miss a note.':`Play the whole ${HAND[s.hands]} from memory of the parts. Go back to any part that feels unsure.`);if(C.it.marks)T.push('This run goes straight through once, without the repeats. The piece page plays them.');if(s.hands=='rl')T.push('When it is easy, raise the speed one step at a time.');return T}
  if(s.kind=='b'){if(P.same.r!=null&&P.same.r==P.same.l)T.push(`You know this already: both hands are the same as in part ${P.same.r+1}.`);
    const R=C.onsets(L.filter(n=>n.h=='r')),l=C.onsets(L.filter(n=>n.h=='l')),meet=R.filter(g=>l.some(x=>Math.abs(x.pos-g.pos)<EPS));
    if(!meet.length)T.push('The hands never start a note together here. They take turns, so listen for one, then the other.');
    else if(meet.length<=4){const by=new Map;let ok=true;for(const g of meet){const b=C.B.of(g.pos),x=(g.pos-C.B.get(b).base)/unit(b)+1;if(Math.abs(x-Math.round(x))>.01)ok=false;(by.get(b)||by.set(b,[]).get(b)).push(Math.round(x))}T.push(ok?`The hands start together on ${listing([...by].map(([b,x])=>`${x.length>1?'beats':'beat'} ${listing(x)} of ${bar(b)?'bar '+bar(b):'the pickup'}`))}. Aim for those moments.`:`The hands start together ${meet.length} ${meet.length==1?'time':'times'} here. Aim for those moments.`)}
    else T.push(`The hands start together ${meet.length} times. Where two bars touch the keys at once, press both hands at the same moment.`);
    T.push('Go slowly enough that you never have to stop. If one hand is lost, go back to its own step.');return T}
  const h=s.hands,G=C.onsets(L),one=G.every(g=>g.notes.length==1),map=new Map;for(const n of L)(map.get(n.m)||map.set(n.m,new Set).get(n.m)).add(n.f);
  if(P.same[h]!=null)T.push(`The ${HAND[h]} plays the same notes as in part ${P.same[h]+1}. Use this step to play them more smoothly.`);
  const g0=G[0].notes;T.push(g0.length==1?`Start on ${withF(g0[0])}.`:g0.every(n=>n.f)?`Start with ${listing(g0.map(full))} together, fingers ${listing(g0.map(n=>n.f))}.`:`Start with ${listing(g0.map(full))} together.`);
  const pit=[...map.keys()].sort((a,b)=>a-b),still=pit.length<=5&&[...map.values()].every(x=>x.size==1)&&uniq([...map.values()].map(x=>[...x][0])).length==pit.length&&!map.get(pit[0]).has(undefined);
  if(pit.length==1)T.push('It is the only note in this part.');
  else if(still){const nm=m=>L.find(n=>n.m==m).name;T.push(`One finger for each note, and the hand stays where it is: ${pit.map(m=>`${nm(m)} ${[...map.get(m)][0]}`).join(', ')}.`)}
  else if(G.length>1&&G.every(g=>g.notes.length>1))T.push('Move the whole hand from chord to chord, and shape your fingers for the next one before you press.');
  else T.push('The hand has to move here. Follow the finger numbers on the falling notes, and look at the next key before you leave the last one.');
  const span=Math.max(...G.map(g=>g.notes.at(-1).m-g.notes[0].m));if(span>14)T.push('One chord is too wide to press at once. Roll it from the lowest note to the highest.');else if(!one&&g0.length==1)T.push('Some notes come together. Press them at the same moment and with equal weight.');
  rhythm(L,T);
  return T.slice(0,4)}

/* ---------- The list of lessons ---------- */
function listing_(){const w=plain($('#q').value).split(/\s+/).filter(Boolean),lv=+$('#lv').value,D=readDone(),L=PIECES_(inst).filter(p=>{const t=plain(p.t+' '+p.by+' '+(p.also||'')+' '+p.col);return (!lv||levelOf(p,inst)==lv)&&w.every(x=>t.includes(x))}).sort((a,b)=>levelOf(a,inst)-levelOf(b,inst)||plays(b)-plays(a)||a.t.localeCompare(b.t));
  $$('[data-inst]').forEach(b=>b.setAttribute('aria-selected',b.dataset.inst==inst));$('.found').textContent=`${L.length} ${L.length==1?'lesson':'lessons'} for ${inst}`;
  $('#lessons').innerHTML=L.map(p=>{const d=D[idOf(p,inst)]?.done?.length||0;return `<a href="#${esc(idOf(p,inst))}"><span class="name"><b>${esc(p.t)}</b><span>${esc(p.by)}</span></span><span><small>Level</small>${levelOf(p,inst)}. ${LEVELS[levelOf(p,inst)-1]}</span><span class="kindof ${d?'yes':''}">${d?`${d} ${d==1?'step':'steps'} done`:plays(p)?'Start':'Warm-up only'}</span></a>`}).join('')||'<p class="none">No lesson matches that search.</p>'}

/* ---------- One lesson ---------- */
const ROW={l:['KeyZ','KeyS','KeyX','KeyD','KeyC','KeyV','KeyG','KeyB','KeyH','KeyN','KeyJ','KeyM','Comma','KeyL','Period','Semicolon','Slash'],r:['KeyQ','Digit2','KeyW','Digit3','KeyE','KeyR','Digit5','KeyT','Digit6','KeyY','Digit7','KeyU','KeyI','Digit9','KeyO','Digit0','KeyP','BracketLeft','Equal','BracketRight']},CAP={Comma:',',Period:'.',Semicolon:';',Slash:'/',BracketLeft:'[',BracketRight:']',Equal:'='},cap=c=>CAP[c]||c.at(-1);
// four rows of the computer keyboard are the four strings
const VROW=['Digit1 Digit2 Digit3 Digit4 Digit5 Digit6 Digit7 Digit8','KeyQ KeyW KeyE KeyR KeyT KeyY KeyU KeyI','KeyA KeyS KeyD KeyF KeyG KeyH KeyJ KeyK','KeyZ KeyX KeyC KeyV KeyB KeyN KeyM Comma'].map(x=>x.split(' '));
// the fingerboard as you see it when you play, with the notes falling onto the open end. High notes get rows of their own
const neckHTML=high=>`<div class="vneck">${[...Array(8).keys()].map(k=>`<span>${FING[k]}</span>`+STR.map((n,s)=>`<button class="${k?'':'open'}" style="--s:${3.9-s*.8}px" data-m="${OPENS[s].m+k}" data-s="${s}" data-k="${k}" aria-label="${n} string, ${FING[k]}: ${nameOf(OPENS[s].m+k)}"><i>${nameOf(OPENS[s].m+k)}</i><kbd>${cap(VROW[s][k])}</kbd></button>`).join('')).join('')}${high.map(k=>`<span>higher</span>`+STR.map((n,s)=>`<button style="--s:${3.9-s*.8}px" data-m="${OPENS[s].m+k}" data-s="${s}" data-k="${k}" aria-label="${n} string, higher: ${nameOf(OPENS[s].m+k)}"><i>${nameOf(OPENS[s].m+k)}</i></button>`).join('')).join('')}</div>`;
/* ---------- Listening to a real instrument ----------
   The pitch is the shortest delay after which the sound repeats itself. */
function pitch(x,rate){const W=1024;let e=0;for(let i=0;i<W;i++)e+=x[i]*x[i];if(Math.sqrt(e/W)<.008)return 0;const lo=Math.floor(rate/3200),hi=Math.min(x.length-W-1,Math.ceil(rate/180)),r=[];for(let l=lo;l<=hi;l++){let a=0,b=0;for(let i=0;i<W;i++){a+=x[i]*x[i+l];b+=x[i]*x[i]+x[i+l]*x[i+l]}r[l]=2*a/b}
  let top=0,was=false;const P=[];for(let l=lo+1;l<hi;l++){if(r[l]<0)was=true;if(r[l]>r[l-1]&&r[l]>=r[l+1]&&(was||l>lo+2)){P.push(l);top=Math.max(top,r[l])}}if(top<.8)return 0;const l=P.find(l=>r[l]>=top*.93),a=r[l-1],b=r[l],c=r[l+1];return rate/(l+(a-c)/(2*(a-2*b+c)||1))}
let mic=null;
let inst=store.get('linst')=='violin'?'violin':'piano',player=null,midi=null,speed=+store.get('lspeed')||50;
function open(p){
  const C=course(p,inst),V=C.V,ID=idOf(p,inst),root=$('#lesson'),S=C.steps,mem=readDone()[ID]||{},done=new Set((mem.done||[]).filter(id=>S.some(s=>s.id==id)));let at=Math.max(0,S.findIndex(s=>s.id==mem.at));
  const keep=()=>writeDone(ID,{done:[...done],at:S[at].id}),W=C.parts.length,label=i=>i==W?'Whole piece':`Part ${i+1}`;
  root.innerHTML=`<div class="crumbs"><a href="learn.html">All lessons</a><a href="pieces.html#${esc(p.id)}" data-open>Open the piece</a>${levelOf(p,V?'piano':'violin')?`<a href="#${esc(idOf(p,V?'piano':'violin'))}">Learn it on the ${V?'piano':'violin'} instead</a>`:''}</div>
   <h2>${esc(p.t)}</h2><p class="by">${esc(p.by)}, ${V?'violin':'piano'}, ${pretty(C.k)}, ${W} short ${W==1?'part':'parts'}</p>${plays(p)?'':'<p>This song is protected by copyright, so its notes cannot be taught here. The lesson teaches an original warm-up in the same key and meter.</p>'}
   <div class="parts" role="group" aria-label="Parts of the piece">${Array.from({length:W+(W>1?1:0)},(_,i)=>`<button data-part="${i}" aria-label="${label(i)}">${i==W?'Whole piece':i+1}</button>`).join('')}</div>
   <div class="sheet lessonbox"><div class="bar"><div class="inst" id="kinds_" role="group" aria-label="Step"></div></div>
    <h3 tabindex="-1" id="what"></h3><ul class="tips"></ul>
    <div class="paper" tabindex="0" role="region" aria-label="Sheet music of this step, scrolls"><svg class="score" role="img" aria-label="Sheet music of this step"></svg></div>
    <div class="bar"><button data-do="show"></button><button class="alt" data-do="try"></button><label>Speed <select id="speed">${[30,40,50,60,75,90,100].map(v=>`<option value="${v}" ${v==speed?'selected':''}>${v}%</option>`).join('')}</select></label><label><input type="checkbox" id="loop"> Repeat</label><label><input type="checkbox" id="metro"> Metronome</label></div>
    <p class="out" aria-live="polite"></p>
    ${V?`<div class="mic bar"><button class="alt" data-do="mic">Listen to my violin</button><span class="tuner" aria-live="off">Uses your microphone. The sound stays on this device.</span></div>`:''}<div class="scroll fallbox"><div class="fallwrap"><canvas class="fall" aria-hidden="true"></canvas><div id="kb"></div></div></div>
    ${V?`<p class="fine"><span class="dot r"></span> Down bow (⊓) <span class="dot l"></span> Up bow (V). The number on a note is the finger: 0 is an open string, 1 the index finger, ↓ a little lower, ↑ a little higher. Bows and fingers are suggestions.</p>`:`<p class="fine"><span class="dot r"></span> Right hand <span class="dot l"></span> Left hand. The number on a note is a suggested finger: 1 is the thumb, 5 the little finger. ${navigator.requestMIDIAccess?'<button class="textual" data-do="midi">Connect a MIDI keyboard</button>':''}</p>`}
    <div class="turn"><button class="alt" data-do="prev">Previous step</button><button data-do="next"></button></div></div>`;
  const svg=$('.score',root),paper=$('.paper',root),cv=$('.fall',root),cx=cv.getContext('2d'),box=$('.fallbox',root),kb=$('#kb'),out=$('.out',root);
  let s,L=[],G=[],sheet,mode='',pos=0,raf=0,keysAt={},wide=0,ppb=60,codes={},t0=0,next=0,beat=0,ready=0,step=0,left=[],wrong=0,last=0,lit='',T=null,range='';
  const H=V?250:330,own=n=>keysAt[V?n.v.s:n.m],el=n=>$(`[data-m="${n.m}"]${V&&n.v?`[data-s="${n.v.s}"]`:''}`,kb),low=n=>V?s.kind!='f'&&n.bow=='u':n.h=='l',bpm=()=>C.tempo(s)*speed/100,spb=()=>60/bpm(),say=t=>out.textContent=t;
  const idle=()=>say(V?`“Show me” plays the step. “My turn” waits for each note: tap it, or press “Listen to my violin” and ${s.kind=='f'?'pluck':'play'} it.`:'“Show me” plays the step for you. “My turn” waits until you find each note. At a real piano, play along with “Show me”.');

  /* the picture */
  function measure(){wide=kb.clientWidth;const r=Math.min(2,devicePixelRatio||1);cv.width=wide*r;cv.height=H*r;cv.style.height=H+'px';cx.setTransform(r,0,0,r,0,0);keysAt={};if(V)return $$('[data-k="0"]',kb).forEach(b=>keysAt[b.dataset.s]={x:b.offsetLeft,w:b.offsetWidth});$$('[data-m]',kb).forEach(b=>{const w=b.offsetWidth,blk=b.classList.contains('b');keysAt[b.dataset.m]={x:b.offsetLeft-(blk?w/2:0),w,b:blk}})}
  function paint(){const y=t=>H-(t-pos)*ppb;cx.clearRect(0,0,wide,H);cx.textAlign='center';cx.textBaseline='alphabetic';
    if(V)for(const i in keysAt){const t=4-i*.8;cx.fillStyle='#ffffff55';cx.fillRect(keysAt[i].x+keysAt[i].w/2-t/2,0,t,H)}else for(const m in keysAt)if(m%12==0||m%12==5){cx.fillStyle='#ffffff'+(m%12?'12':'26');cx.fillRect(keysAt[m].x,0,1,H)}
    for(let i=s.a;i<s.z;i++){const b=C.B.get(i),u=4/b.time[1];if(y(b.start)<0)break;if(y(b.end)>H+20)continue;for(let q=b.start;q<b.end-EPS;q+=u){const Y=y(q);if(Y<0||Y>H)continue;cx.fillStyle='#ffffff'+(q==b.start?'70':'1c');cx.fillRect(0,Y,wide,1)}const Y=y(b.start),n=C.it.nums(i);if(n&&Y>14&&Y<=H){cx.fillStyle='#ffffffb0';cx.font='600 14px "EB Garamond",serif';cx.textAlign='left';cx.fillText('Bar '+n,5,Y-5);cx.textAlign='center'}}
    for(const n of L){const k=own(n),b=y(n.pos)-1,a=y(n.pos+n.d)+1;if(!k||b<-2||a>H)continue;const w=V?Math.min(64,k.w*.62):Math.max(k.w-3,12),x=k.x+(k.w-w)/2,now=n.pos<=pos+EPS&&n.pos+n.d>pos,h=Math.max(6,b-a);
      cx.fillStyle=COLOR[low(n)?'l':'r'][k.b?1:0];cx.beginPath();cx.roundRect(x,a,w,h,Math.min(6,h/2));cx.fill();if(now&&mode){cx.lineWidth=2.5;cx.strokeStyle='#fff';cx.stroke()}
      const ty=Math.min(b,H)-5;if(ty-a<11)continue;cx.fillStyle=low(n)&&!k.b?'#10203a':'#fff';cx.font='700 17px "EB Garamond",serif';if(n.f)cx.fillText(n.f,x+w/2,ty);if(ty-a>34){cx.font='600 14px "EB Garamond",serif';cx.fillText(n.name,x+w/2,ty-(n.f?18:0))}}}
  const mark=t=>{if(t===T)return;T=t;let g0;$$('.n',svg).forEach(g=>{const n=sheet.parts[g.dataset.p].notes[g.dataset.i],a=n.pos+s.from,c=t!=null&&a<=t+EPS&&a+n.d>t+EPS;g.classList.toggle('cur',c);if(c&&!g0)g0=g});if(g0){const a=g0.getBoundingClientRect(),b=paper.getBoundingClientRect();if(a.top<b.top+10||a.bottom>b.bottom-20)paper.scrollTop+=a.top-b.top-50}};
  const light=(N,cls)=>{const id=cls+N.map(n=>n.m+n.h+(low(n)?1:0)).join();if(id==lit)return;lit=id;$$('.on,.hint',kb).forEach(b=>b.classList.remove('on','hint','lh'));N.forEach(n=>el(n)?.classList.add(cls,...(low(n)?['lh']:[])))};
  // bring the notes of the step into view when the keyboard is wider than the screen
  const centre=()=>{const k=L.map(own).filter(Boolean);if(k.length){const a=Math.min(...k.map(x=>x.x)),z=Math.max(...k.map(x=>x.x+x.w));box.scrollLeft=z-a>box.clientWidth?own(L[0]).x-box.clientWidth/2:(a+z)/2-box.clientWidth/2}};
  const follow=N=>{const k=N[0]&&own(N[0]);if(k&&(k.x<box.scrollLeft||k.x+k.w>box.scrollLeft+box.clientWidth))box.scrollLeft=k.x-box.clientWidth/2};

  /* playing */
  const btns=()=>{$('[data-do="show"]',root).textContent=mode=='show'?'Stop':'Show me';$('[data-do="try"]',root).textContent=mode=='try'?'Stop':'My turn'};
  function stop(){mode='';cancelAnimationFrame(raf);pos=s.from;light([],'on');mark(null);btns();paint()}
  const frame=()=>{raf=requestAnimationFrame(frame);const now=performance.now(),dt=Math.min(.1,(now-last)/1000);last=now;mode=='show'?showing():trying(dt);if(mode)paint()};
  const run=m=>{stop();mode=m;btns();last=performance.now();paper.scrollTop=0;raf=requestAnimationFrame(frame);const r=box.getBoundingClientRect();if(r.bottom>innerHeight)scrollBy({top:r.bottom-innerHeight+8})};
  function show(){const c=audio(),b=C.B.get(s.a),u=4/b.time[1];run('show');t0=c.currentTime+.15+b.time[0]*u*spb();for(let i=0;i<b.time[0];i++)tick(c.currentTime+.15+i*u*spb(),!i);next=0;ready=1;beats();say(`Count ${Array.from({length:b.time[0]},(_,i)=>i+1).join(' ')}, then listen and watch.`)}
  let clicks=[];const beats=()=>{clicks=[];beat=0;for(let i=s.a;i<s.z;i++){const b=C.B.get(i),u=4/b.time[1];for(let q=Math.ceil((b.start-b.base)/u-EPS)*u+b.base;q<b.end-EPS;q+=u)clicks.push([q,Math.abs(q-b.base)<EPS])}};
  function showing(){const c=audio(),q=spb(),when=p=>t0+(p-s.from)*q;pos=s.from+(c.currentTime-t0)/q;const soon=pos+.15/q;
    while(next<L.length&&L[next].pos<=soon){const n=L[next++];V?tone(n.m,when(n.pos),s.kind=='f'?.22:Math.max(.12,n.d*q*.95),.7,s.kind=='f'?'piano':'violin'):tone(n.m,when(n.pos),Math.max(.1,n.d*q*.95),n.h=='r'||s.hands=='l'?.8:.5,'piano')}
    while(beat<clicks.length&&clicks[beat][0]<=soon){const [p,strong]=clicks[beat++];if($('#metro').checked)tick(when(p),strong)}
    const N=L.filter(n=>n.pos<=pos+EPS&&n.pos+n.d*.95>pos);light(N,'on');if(N.length&&pos>=s.from){follow(N);const g=G.findLast(g=>g.pos<=pos+EPS);if(g)mark(g.pos)}
    if(pos>=s.to+.2){if($('#loop').checked){t0=c.currentTime+q;next=beat=0}else{stop();say('Now it is your turn. Watch it again as often as you like.')}}}
  const ask=()=>{const g=G[step];left=g.notes.map(n=>n.m);left=uniq(left);light(g.notes,'hint');mark(g.pos);follow(g.notes);if(V)return say(`${g.notes.map(n=>`${full(n)}: ${spot(n.v)}`).join('. ')}${s.kind=='f'?'':', '+(g.notes[0].share?'same bow':BOW[g.notes[0].bow])}. ${step+1} of ${G.length}.`);const f=h=>{const N=g.notes.filter(n=>n.h==h);return N.length?(s.hands=='rl'?HAND[h][0].toUpperCase()+HAND[h].slice(1)+': ':'')+N.map(n=>full(n)+(n.f?` (finger ${n.f})`:'')).join(', '):''};say(`${['r','l'].map(f).filter(Boolean).join('. ')}. ${step+1} of ${G.length}.`)};
  function attempt(){audio();run('try');step=0;wrong=0;ask()}
  function trying(dt){const goal=G[step].pos,floor=step?G[step-1].pos:s.from;pos=pos<floor?Math.min(floor,pos+Math.max(dt/spb(),(floor-pos)*.3)):Math.min(goal,pos+dt/spb())}
  function hit(m,key,heard){if(!heard)V?tone(m,0,s.kind=='f'?.25:.6,.7,s.kind=='f'?'piano':'violin'):tone(m,0,.9,.9,'piano');const b=key||mode=='try'&&el(G[step].notes.find(n=>n.m==m)||{m})||$(`[data-m="${m}"]`,kb);if(b&&mode!='show'){b.classList.add('press');setTimeout(()=>b.classList.remove('press'),180)}
    if(mode!='try'){if(!mode)say(`You played ${nameOf(m)}.`);return}
    if(heard)left=[m];if(!left.includes(m)){if(!G[step].notes.some(n=>n.m==m)){wrong++;say(`That was ${nameOf(m)}. Look for the coloured ${V?left.length>1?'notes':'note':left.length>1?'keys':'key'}.`)}return}
    left=left.filter(x=>x!=m);(el(G[step].notes.find(n=>n.m==m))||b)?.classList.remove('hint','lh');if(left.length)return;lit='';step++;if(step<G.length)return ask();
    done.add(s.id);keep();const w=wrong;if($('#loop').checked){pos=s.from;step=0;wrong=0;ask();say(w?`Finished, with ${w} wrong ${w==1?'key':'keys'}. Once more from the start.`:'No wrong keys. Once more from the start.')}else{stop();say(w?`You reached the end, with ${w} wrong ${w==1?'key':'keys'}. Try once more, or go on.`:'Bravo! No wrong keys. You are ready for the next step.')}head()}

  // the microphone: a note counts when it has been steady for a moment. A repeated note counts again after it has lasted most of its length
  let steady=0,was=0,lastHit=[0,0];const cents=(f,m)=>Math.round(1200*Math.log2(f/(440*2**((m-69)/12))));
  function heard(f){const lab=$('.tuner',root);if(!lab||mode=='show')return;if(!f){steady=0;return}const m=Math.round(69+12*Math.log2(f/440)),c=cents(f,m);steady=m==was?steady+1:1;was=m;if(steady<3)return;lab.textContent=`${nameOf(m)}${Math.floor(m/12)-1}: ${Math.abs(c)<=12?'in tune':c<0?'a little flat, '+-c+' cents':'a little sharp, '+c+' cents'}`;
    if(mode!='try')return;const g=G[step],now=performance.now();if(!g.notes.some(n=>n.m==m))return;const p=G[step-1]?.notes[0];if(lastHit[0]==m&&p&&p.pos<g.pos&&now-lastHit[1]<Math.max(180,p.d*spb()*650))return;lastHit=[m,now];hit(m,null,true)}

  /* choosing a step */
  const NAME=V?{o:'Bow on open strings',f:'Fingers, plucked',b:'Bow and fingers'}:{r:'Right hand',l:'Left hand',b:'Both hands'},title=x=>x.kind=='j'?`Join parts ${x.part} and ${x.part+1}`:NAME[x.kind];
  const barsText=x=>{const no=i=>C.it.nums(i),a=no(x.a)||(x.a?0:'the pickup'),z=no(x.z-1);return a===z?`bar ${a}`:a=='the pickup'?z?`the pickup to bar ${z}`:'the pickup':`bars ${a} to ${z}`};
  function head(){$$('[data-part]',root).forEach(b=>{const i=+b.dataset.part,O=S.filter(x=>x.part==i);b.disabled=!O.length;b.classList.toggle('ok',O.length>0&&O.every(x=>done.has(x.id)));b.classList.toggle('some',O.some(x=>done.has(x.id)));b.setAttribute('aria-pressed',i==s.part)});
    $('#kinds_').innerHTML=S.map((x,i)=>x.part==s.part?`<button data-step="${i}" aria-pressed="${i==at}">${done.has(x.id)?'✓ ':''}${title(x)}</button>`:'').join('');
    $('[data-do="prev"]',root).disabled=!at;const n=S[at+1];$('[data-do="next"]',root).textContent=n?`Next: ${n.part==s.part?title(n).replace(/^./,c=>c.toLowerCase()):label(n.part).replace(/^./,c=>c.toLowerCase())+', '+title(n).toLowerCase()}`:'Finish'}
  function go(i,focus){if(s)stop();at=i;s=S[i];keep();L=C.stepNotes(s);G=C.onsets(L);sheet=C.sheet(s);T=null;pos=s.from;
    $('#what').textContent=`${label(s.part)}${s.part==W?'':', '+barsText(s)}: ${title(s).replace(/^./,c=>c.toLowerCase())}`;$('.tips',root).innerHTML=advice(C,s).map(t=>`<li>${esc(t)}</li>`).join('');
    ppb=Math.max(56,Math.min(150,22/Math.min(...L.map(n=>n.d))));keyboard();head();btns();engraveIt();paint();centre();idle();paper.scrollTop=0;
    const chip=$(`[data-part="${s.part}"]`,root),strip=$('.parts',root);strip.scrollTop=chip.offsetTop-strip.offsetTop-strip.clientHeight/2+22;if(focus){$('#what').focus({preventScroll:true});const r=$('.lessonbox',root).getBoundingClientRect();if(r.top<0||r.top>innerHeight*.6)scrollBy({top:r.top-16})}}
  function keyboard(){if(V){codes={};VROW.forEach((R,i)=>R.forEach((c,k)=>codes[c]=OPENS[i].m+k));const P=C.parts[s.part],hi=uniq((P?C.notes(C.parts[Math.max(0,s.part-1)].from,P.to):C.notes(0,S.at(-1).to)).map(n=>n.v.k).filter(k=>k>7)).sort((a,b)=>a-b),id='v'+hi;if(id!=range){range=id;kb.innerHTML=neckHTML(hi);$('.fallwrap',root).classList.add('vwrap')}lit='';return measure()}
   const P=C.parts[s.part],A=P?C.notes(C.parts[Math.max(0,s.part-1)].from,P.to):C.notes(0,S.at(-1).to),ms=A.map(n=>n.m);let lo=Math.floor(Math.min(...ms)/12)*12,hi=Math.max(...ms);while(hi-lo<30)hi++;while(hi%12!=0&&hi%12!=4&&hi%12!=11)hi++;hi=Math.min(108,hi);lo=Math.max(21,lo);
    const base=h=>{const m=(P?C.notes(P.from,P.to,h):A.filter(n=>n.h==h)).map(n=>n.m);return m.length?Math.floor(Math.min(...m)/12)*12:h=='r'?60:48};codes={};const caps={};for(const h of s.hands=='l'?'rl':'lr'){const b=base(h);ROW[h].forEach((c,i)=>{codes[c]=b+i;caps[b+i]=cap(c)})}
    const id=lo+'-'+hi;if(id!=range){range=id;kb.innerHTML=pianoHTML(lo,hi);const n=$$('.w',kb).length;$('.fallwrap',root).style.minWidth=n*25+'px';$('.keys',kb).style.minWidth='0'}
    $$('[data-m]',kb).forEach(b=>$('span',b).innerHTML=caps[b.dataset.m]?`<kbd>${esc(caps[b.dataset.m])}</kbd>`:'');lit='';measure()}
  const engraveIt=()=>{if(!svg.clientWidth)return;engrave(svg,sheet,n=>n.fg||'');const t=T;T=undefined;mark(t)};
  let sw=0;const ro=new ResizeObserver(()=>{if(svg.clientWidth!=sw){sw=svg.clientWidth;requestAnimationFrame(()=>{engraveIt();measure();paint()})}else if(kb.clientWidth!=wide){measure();paint()}});ro.observe(svg);ro.observe(kb);document.fonts?.ready.then(()=>{engraveIt();paint()});
  root.onclick=e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;if(d.part!=null){const O=S.map((x,i)=>i).filter(i=>S[i].part==d.part);go(O.find(i=>!done.has(S[i].id))??O[0])}else if(d.step!=null){go(+d.step);$(`[data-step="${at}"]`,root).focus()}else if(d.m){if(e.detail==0)hit(+d.m)}
    else if(d.do=='show')mode=='show'?(stop(),idle()):show();else if(d.do=='try')mode=='try'?(stop(),idle()):attempt();else if(d.do=='prev')go(at-1,1);else if(d.do=='midi')plug(b);else if(d.do=='mic')listen(b);
    else if(d.do=='next'){done.add(s.id);if(at+1<S.length)go(at+1,1);else{stop();keep();head();say('You have been through every step of this piece. Open the piece to play it with its repeats.')}}};
  kb.onpointerdown=e=>{const b=e.target.closest('[data-m]');if(b&&e.button==0)hit(+b.dataset.m,V?b:null)};
  $('#speed').onchange=e=>{const was=spb();speed=+e.target.value;store.set('lspeed',speed);if(mode=='show'){const c=audio();t0=c.currentTime-(c.currentTime-t0)/was*spb()}};
  player={hit,heard,codes:()=>codes,toggle:()=>mode?(stop(),idle()):show(),say,halt:()=>mode=='show'&&(stop(),idle()),close(){stop();ro.disconnect();root.onclick=null}};
  go(at)}
async function listen(b){if(mic){mic.stop();return}const say=t=>{const l=$('.tuner');if(l)l.textContent=t};try{const st=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});if(!b.isConnected){st.getTracks().forEach(t=>t.stop());return}const c=audio(),an=c.createAnalyser(),x=new Float32Array(2048);an.fftSize=2048;const node=c.createMediaStreamSource(st);node.connect(an);const id=setInterval(()=>{an.getFloatTimeDomainData(x);player?.heard(pitch(x,c.sampleRate))},35);
    mic={stop(){clearInterval(id);node.disconnect();st.getTracks().forEach(t=>t.stop());mic=null;if(b.isConnected){b.textContent='Listen to my violin';say('Stopped listening.')}}};b.textContent='Stop listening';say('Listening. Play a note.')}catch{say('The browser did not allow the microphone.')}}
async function plug(b){try{midi=await navigator.requestMIDIAccess();const bind=()=>{const I=[...midi.inputs.values()];I.forEach(i=>i.onmidimessage=({data:[st,m,v]})=>{if((st&240)==144&&v)player?.hit(m)});if(b.isConnected)b.textContent=I.length?`Connected: ${I.map(i=>i.name).join(', ')}`:'No MIDI keyboard found yet. Plug it in';};midi.onstatechange=bind;bind()}catch{player?.say('The browser did not allow a MIDI connection.')}}
addEventListener('keydown',e=>{if(!player||e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.target.tagName=='SELECT')return;if(e.code=='Space'&&!e.target.closest('button,a,input,.paper')){e.preventDefault();return player.toggle()}const m=player.codes()[e.code];if(m!=null){e.preventDefault();player.hit(m)}});
document.addEventListener('visibilitychange',()=>{if(document.hidden)player?.halt()});

/* ---------- List or lesson, by address ---------- */
function route(){mic?.stop();player?.close();player=null;const [,v,id]=decodeURIComponent(location.hash).match(/^#(violin\/)?(.*)$/)||[],p=id&&all().find(p=>p.id==id);if(p){inst=v?'violin':'piano';if(!PIECES_(inst).includes(p)&&!levelOf(p,inst))inst=inst=='piano'?'violin':'piano';store.set('linst',inst)}$('#pick').hidden=!!p;$('#lesson').hidden=!p;$('.title').hidden=!!p;document.title=(p?p.t+', ':'')+'Step-by-step lessons';if(p){open(p);scrollTo({top:0,behavior:'instant'})}else{$('#lesson').innerHTML='';listing_()}}
$('#lv').innerHTML='<option value="0">All levels</option>'+LEVELS.map((l,i)=>`<option value="${i+1}">${i+1}. ${l}</option>`).join('');$('#q').oninput=$('#lv').onchange=listing_;
document.addEventListener('click',e=>{const a=e.target.closest('.crumbs a[href="learn.html"]');if(a){e.preventDefault();location.hash=''}});
addEventListener('hashchange',route);route();
$('#insts').onclick=e=>{const b=e.target.closest('[data-inst]');if(b){inst=b.dataset.inst;store.set('linst',inst);listing_()}};
$('#insts').onkeydown=e=>{if(!/Arrow(Left|Right)/.test(e.key))return;$(`[data-inst]:not([data-inst="${inst}"])`).click();$(`[data-inst="${inst}"]`).focus()};
document.addEventListener('click',e=>{if(e.target.closest('[data-open]'))store.set('ptab',inst)});
window.LEARN={pitch,course,advice,PIECES_};
}
