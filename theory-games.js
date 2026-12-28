/* Theory tools and the activities every chapter is built from. An activity is a function (element, settings, whenFinished). */
const G=(()=>{
const {$,$$,store,LET,SEMI,nameOf,parseNote,parseSeq,FING,OPEN,audio,tone,tick,engrave,pianoHTML,violinHTML}=M,{INK,rnd,midiOf,wc,pips,tally}=C;
const pick=a=>a[rnd(a.length)],mix=a=>a.map(x=>[Math.random(),x]).sort((p,q)=>p[0]-q[0]).map(x=>x[1]),nice=PIC.pretty;
let kind=store.get('inst')=='violin'?'violin':'piano';

/* ---------- Spelling: always the right letter, not only the right key ---------- */
const spell=(root,gen,semi)=>{const r=parseNote(root),s=r.step+gen-1,a=r.m+semi-midiOf(s);return Math.abs(a)>1?null:LET[s%7]+['b','','#'][a+1]+Math.floor(s/7)};
const INT={'minor second':[2,1],'major second':[2,2],'minor third':[3,3],'major third':[3,4],'perfect fourth':[4,5],'perfect fifth':[5,7],'minor sixth':[6,8],'major sixth':[6,9],'minor seventh':[7,10],'major seventh':[7,11],'octave':[8,12]};
const S7=[1,2,3,4,5,6,7,8],SCALE={Major:[S7,[0,2,4,5,7,9,11,12]],Natural:[S7,[0,2,3,5,7,8,10,12]],Harmonic:[S7,[0,2,3,5,7,8,11,12]],Melodic:[S7,[0,2,3,5,7,9,11,12]],'Major pentatonic':[[1,2,3,5,6,8],[0,2,4,7,9,12]],'Minor pentatonic':[[1,3,4,5,7,8],[0,3,5,7,10,12]],
  Chromatic:[[1,1,2,2,3,4,4,5,5,6,6,7,8],[0,1,2,3,4,5,6,7,8,9,10,11,12]],Ionian:[S7,[0,2,4,5,7,9,11,12]],Dorian:[S7,[0,2,3,5,7,9,10,12]],Phrygian:[S7,[0,1,3,5,7,8,10,12]],Lydian:[S7,[0,2,4,6,7,9,11,12]],Mixolydian:[S7,[0,2,4,5,7,9,10,12]],Aeolian:[S7,[0,2,3,5,7,8,10,12]],Locrian:[S7,[0,1,3,5,6,8,10,12]]};
const CH={'':[0,4,7],m:[0,3,7],dim:[0,3,6],aug:[0,4,8],maj7:[0,4,7,11],7:[0,4,7,10],m7:[0,3,7,10]};
// the chromatic scale is written with sharps, so that no root needs a double sharp
const scale=(r,t)=>t=='Chromatic'?SCALE[t][1].map(d=>{const m=parseNote(r).m+d;return ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'][m%12]+(Math.floor(m/12)-1)}):SCALE[t][0].map((g,i)=>spell(r,g,SCALE[t][1][i]));
const chord=(r,t)=>CH[t].map((s,i)=>spell(r,1+2*i,s));
const flip=(n,k)=>{n=[...n];while(k--){const a=n.shift();n.push(a.replace(/\d/,d=>+d+1))}return n};
const ROMAN=['I','ii','iii','IV','V','vi','vii°'],FUNC=['Tonic','Subdominant','Tonic','Subdominant','Dominant','Tonic','Dominant'];
const degree=(key,i)=>{const s=scale(key+'3','Major'),q=['','m','m','','','m','dim'][i];return s[i].replace(/\d/,'')+q};
const symName=s=>nice(s).replace('dim','°').replace('aug','+');
const symNotes=(s,prev)=>{const [,r,t]=s.match(/^([A-G][#b]?)(.*)$/),R=parseNote(r+'3').m,pcs=CH[t].map(x=>(R+x)%12),bass=R>=53?R-12:R;let best=null;
  for(let k=55;k<=66;k++)for(const p of pcs)if(k%12==p){const v=[...pcs.slice(pcs.indexOf(p)),...pcs.slice(0,pcs.indexOf(p))];let m=k-1;const u=v.map(q=>{do m++;while(m%12!=q);return m}),d=prev?u.reduce((a,x,i)=>a+Math.abs(x-(prev[i]??x)),0):Math.abs(u[0]-59);if(!best||d<best[0])best=[d,u]}
  return {bass,up:best[1]}};

/* ---------- Playing ---------- */
let timers=[],ending=null;
const stop=()=>{timers.forEach(clearTimeout);timers=[];const e=ending;ending=null;e?.()};
const run=(ev,total,end)=>{stop();const t0=audio().currentTime+.1;ending=end;for(const [t,f] of ev)timers.push(setTimeout(()=>f(t0+t),Math.max(0,t*1000)));timers.push(setTimeout(stop,total*1000+150))};
const playIt=(it,svg,end,click)=>{const N=it.notes||parseSeq(it.seq),sp=60/(it.bpm||88),ev=[],tr=it.tr||0;let hold=0;
  N.forEach((n,i)=>{let d=n.d;for(let j=i;N[j]?.t&&N[j+1];j++)d+=N[j+1].d;const tied=i&&N[i-1].t;
    ev.push([n.pos*sp,t=>{svg&&$$('.n',svg).forEach(g=>g.classList.toggle('cur',+g.dataset.i==i));if(!tied)n.ps.forEach(p=>tone(p.m+tr,t,n.s?.14:d*sp*(it.over?1.04:.95),(n.a?1.15:n.ps.length>1?.55:n.v/8)*(it.gain||1),n.ps.length>1?'piano':it.kind||kind))}])});
  if(it.ch){let p=0,pv;for(const [c,b] of it.ch){const v=symNotes(c,pv);pv=v.up;const at=p,q=N.some(n=>n.ps.length>1);ev.push([at*sp,t=>{tone(v.bass+tr,t,b*sp*.95,.5,'piano');if(!q)v.up.forEach(m=>tone(m+tr,t,b*sp*.95,.25,'piano'))}]);p+=b}}
  const tot=N.at(-1).pos+N.at(-1).d;if(click){const u=4/it.time[1],per=it.time[0];for(let k=0;k*u<tot-1e-6;k++)ev.push([k*u*sp,t=>tick(t,k%per==0)])}
  run(ev,tot*sp,()=>{svg&&$$('.n.cur',svg).forEach(g=>g.classList.remove('cur'));end?.()})};
const chordNow=(ms,arp)=>run(ms.map((m,i)=>[arp?i*.28:0,t=>tone(m,t,arp?.5:1.6,.6,'piano')]).concat(arp?[[ms.length*.28+.1,t=>ms.forEach(m=>tone(m,t,1.6,.55,'piano'))]]:[]),arp?3:1.6);
const itOf=(names,sep,o={})=>({time:[4,4],notime:true,notes:parseSeq(sep?names.map(n=>n+':1').join(' '):names.join('+')+':4'),...o,time:sep?[names.length,4]:[4,4]});

/* ---------- Page parts ---------- */
const redraws=[];
const score=(svg,it,lab=()=>'')=>{it.notes||=parseSeq(it.seq);engrave(svg,it,lab)};
const frame=(el,h,say,body)=>{el.innerHTML=`<h3>${h}</h3><p class="say ask" aria-live="polite">${say}</p>${body}`;return s=>$('.ask',el).innerHTML=s};
const seg=(attr,list,cur)=>`<div class="inst" role="group">${list.map((n,i)=>`<button data-${attr}="${i}" aria-pressed="${i==cur}">${n}</button>`).join('')}</div>`;
const press=(el,attr,i)=>$$(`[data-${attr}]`,el).forEach(b=>b.setAttribute('aria-pressed',+b.dataset[attr]==i));
const board=()=>kind=='piano'?pianoHTML():violinHTML();
const checks=(ul,list)=>{ul.innerHTML=list.map(([ok,t])=>`<li class="${ok?'ok':''}"><i></i><span>${t}</span></li>`).join('');return list.every(c=>c[0])};

/* Questions with a few answers. gen() gives {q, it or svg, opts, a, why, hint, play, after} */
function quiz(el,s,fin){
  const N=s.n||8,say=frame(el,s.h,'',`<div class="shown"></div><div class="bar opts"></div><div class="bar"><button class="hear">Hear it</button><button class="next">Next</button><button class="alt again">Start again</button></div><div class="pips"></div>`);
  let q,res,missed,ok,seen;const show=$('.shown',el),opts=$('.opts',el),next=$('.next',el),hear=$('.hear',el),P=$('.pips',el);
  const draw=()=>{const it=ok&&q.after||q.it;if(it){show.innerHTML='<svg class="score"></svg>';score(show.firstChild,it,ok&&q.lab||q.tag)}else show.innerHTML=q.svg?`<svg class="big ${q.box?'sign':''}" viewBox="${q.box||'0 0 560 200'}">${q.svg}</svg>`:''};
  const ask=(pre='')=>{let k=0;do q=s.gen();while(k++<12&&(seen.includes(q.q+q.a+(q.k||''))));seen=[...seen.slice(-3),q.q+q.a+(q.k||'')];missed=ok=false;say(pre+q.q);
    opts.innerHTML=q.opts.map(o=>`<button class="alt" data-o="${o}">${o}</button>`).join('');opts.classList.toggle('row7',q.opts.length==7);hear.hidden=!q.play;next.hidden=true;draw()};
  const start=()=>{res=[];seen=[];pips(P,N,res);ask()};
  opts.onclick=e=>{const b=e.target.closest('button');if(!b||ok||b.disabled)return;
    if(b.dataset.o==q.a){ok=true;res.push(!missed);pips(P,N,res);b.classList.add('right');if(res.length==N){draw();say(`Yes. ${q.why||''} <b>Bravo! ${tally(res)}.</b>`);fin();return}
      if(s.quick){tone(q.m,0,.6,.7,kind);ask(`Yes, ${q.a}. `)}else{say(`Yes. ${q.why||''}`);next.hidden=false;draw();$$('button',opts).forEach(x=>x.disabled=true)}}
    else{missed=true;b.disabled=true;say(`Not ${b.dataset.o}. ${q.hint||'Try once more.'}`)}};
  hear.onclick=()=>q.play();next.onclick=()=>{ask();q.play?.()};$('.again',el).onclick=start;redraws.push(()=>q&&draw());start()}

/* Build it on the instrument. gen() gives {say, notes, given, order, name, tip} */
function build(el,s,fin){
  const N=s.n||5,say=frame(el,s.h,'',`<svg class="score"></svg><div class="scroll">${board()}</div><div class="bar"><button class="alt hear">Hear it</button><button class="next">Next</button><button class="alt again">Start again</button></div><div class="pips"></div>`);
  const P=$('.pips',el),B=$('.scroll',el),next=$('.next',el);let q,res,got,missed,last;
  const mark=m=>$(`[data-m="${m}"]`,B)?.classList.add('found'),list=()=>q.notes.filter((_,i)=>got.has(i));
  const draw=()=>{const l=list();score($('.score',el),l.length?itOf(l,q.order):{time:[4,4],notime:true,notes:[]},n=>n.ps.length==1?n.ps[0].name:'')};
  const ask=()=>{let k=0;do q=s.gen();while(k++<12&&q.say==last);last=q.say;missed=false;got=new Set([...Array(q.given||0).keys()]);next.hidden=true;$$('.found',B).forEach(b=>b.classList.remove('found'));list().forEach(n=>mark(parseNote(n).m));say(q.say);draw();
    const b=$(`[data-m="${parseNote(q.notes[0]).m}"]`,B);B.scrollLeft=kind=='piano'?b.offsetLeft-60:0};
  const start=()=>{res=[];pips(P,N,res);ask()};
  B.onclick=e=>{const b=e.target.closest('[data-m]');if(!b)return;const m=+b.dataset.m;tone(m,0,.8,.8,kind);if(got.size==q.notes.length)return;
    const free=q.notes.map((n,i)=>[parseNote(n).m,i]).filter(x=>!got.has(x[1])),hit=q.order?free[0][0]==m&&free[0]:free.find(x=>q.exact?x[0]==m:x[0]%12==m%12);
    if(hit){got.add(hit[1]);b.classList.add('found');draw();
      if(got.size==q.notes.length){res.push(!missed);pips(P,N,res);const ms=q.notes.map(n=>parseNote(n).m);if(ms.length>1)setTimeout(()=>chordNow(ms,!q.order),350);
        if(res.length==N){say(`${q.done} <b>Bravo! ${tally(res)}.</b>`);fin()}else{say(q.done);next.hidden=false}}else say(`Good. ${q.notes.length-got.size} more to find. ${q.say}`)}
    else{missed=true;const r=parseNote(q.notes[0]);say(`That was ${nameOf(m)}. ${q.tip||(free[0][0]!=r.m?`Count ${free[0][0]-r.m} half steps up from ${r.name}.`:'Look again.')}`)}};
  next.onclick=ask;$('.again',el).onclick=start;$('.hear',el).onclick=()=>chordNow(q.notes.map(n=>parseNote(n).m),true);redraws.push(draw);start()}

/* Climb a scale as a staircase */
function stairs(el,s,fin){
  const say=frame(el,'Climb the staircase','',`<svg class="stairs" viewBox="0 0 900 330" role="img" aria-label="A staircase whose rises match the steps of the scale"></svg><div class="scroll">${board()}</div><div class="bar">${s.types.length>1?seg('t',s.types.map(t=>t),0):''}${seg('r',s.roots.map(nice),0)}<button class="alt again">Start again</button></div>`);
  let t=0,r=0,at,N,Sm;const B=$('.scroll',el),thing=()=>kind=='piano'?'key':'dot',nm=i=>nice(N[i]);
  const draw=()=>{const n=N.length,w=880/n;$('.stairs',el).innerHTML=wc(N.map((_,i)=>{const d=i?Sm[i]-Sm[i-1]:0;return `<path fill="${i<at?(d==1?'#e79aa9':d==3?'#b9a7d0':'#8cc3c0'):'#e4ecee'}" d="M${10+i*w},${280-Sm[i]*16}h${w-2}V320h${2-w}z"/>`}).join(''))
    +N.map((_,i)=>{const d=i?Sm[i]-Sm[i-1]:0,x=10+(i+.5)*w;return `<text x="${x}" y="${266-Sm[i]*16}" text-anchor="middle" font-size="${n>9?30:40}" fill="${INK}">${i<at?nm(i):''}</text>`+(i&&n<10?`<text x="${x}" y="312" text-anchor="middle" font-size="35" font-style="italic" fill="${d==1?'#8c1f45':INK}">${d==1?'half':d==2?'whole':'1½'}</text>`:'')}).join('');
    $$('.found',B).forEach(b=>b.classList.remove('found'));for(let i=0;i<at;i++)$(`[data-m="${parseNote(N[i]).m}"]`,B)?.classList.add('found')};
  const ask=()=>{const d=Sm[at]-Sm[at-1];say(`You are on ${nm(at-1)}. Climb ${d==1?`a half step: the very next ${thing()}`:d==2?`a whole step: skip one ${thing()}`:`one and a half steps: skip two ${thing()}s`}.${kind=='violin'?' Out of fingers? Cross to the next string.':''}`)};
  const start=()=>{N=scale(s.roots[r],s.types[t]);Sm=SCALE[s.types[t]][1];at=1;press(el,'t',t);press(el,'r',r);draw();ask();const b=$(`[data-m="${parseNote(N[0]).m}"]`,B);B.scrollLeft=kind=='piano'?b.offsetLeft-60:0};
  B.onclick=e=>{const b=e.target.closest('[data-m]');if(!b)return;const m=+b.dataset.m;tone(m,0,.7,.8,kind);if(at==N.length)return;const d=m-parseNote(N[at-1]).m,w=Sm[at]-Sm[at-1];
    if(d==w){at++;draw();if(at==N.length){say(`<b>Bravo! ${nice(s.roots[r])} ${s.label||''}${/ian$/.test(s.types[t])?s.types[t]:s.types[t].toLowerCase()}${/Natural|Harmonic|Melodic/.test(s.types[t])?' minor':''}, complete.</b> Try another one.`);fin();run(N.map((x,i)=>[.7+i*.24,q=>tone(parseNote(x).m,q,.22,.7,kind)]),.9+N.length*.24)}else ask()}
    else say(d<=0?`Keep climbing higher, up from ${nm(at-1)}.`:d<w?`Too small a step. You need ${w} half steps from ${nm(at-1)}.`:`Too big a step. You need ${w} half step${w>1?'s':''} from ${nm(at-1)}.`)};
  el.addEventListener('click',e=>{const b=e.target.closest('[data-t],[data-r]');if(!b)return;if(b.dataset.t)t=+b.dataset.t;else r=+b.dataset.r;start()});$('.again',el).onclick=start;start()}

/* Tap in time. pats: [name, seq, bpm, time, grouping] */
function tapping(el,s,fin){
  const say=frame(el,s.h,s.say,`<svg class="score"></svg><div class="bar"><button class="go">Start the count</button><button class="tap" disabled>Tap</button><span class="count" aria-hidden="true"></span>${s.pats.length>1?seg('p',s.pats.map(p=>p[0]),0):''}</div><p class="out" aria-live="polite"></p>`);
  const go=$('.go',el),tap=$('.tap',el),cnt=$('.count',el),out=$('.out',el),svg=$('.score',el),idle='Clap it once in your head before you start.';let pi=0,r=null;
  const it=()=>{const p=s.pats[pi];return {seq:p[1],bpm:p[2],time:p[3]||[4,4],grp:p[4],notes:parseSeq(p[1])}},draw=()=>{if(!r)score(svg,it())},end=()=>{if(!r)return;r.ts.forEach(clearTimeout);r=null;tap.disabled=true;go.textContent='Start the count';cnt.textContent=''};
  const mark=(i,c)=>$(`[data-i="${i}"]`,svg)?.classList.add(c);
  go.onclick=async()=>{if(r){end();draw();out.textContent=idle;return}stop();draw();const c=audio();if(c.state!='running')await c.resume();const c0=c.currentTime;for(let i=0;i<40&&c.currentTime==c0;i++)await new Promise(f=>setTimeout(f,25));if(r||!el.isConnected)return;
    const I=it(),u=4/I.time[1],n=I.time[0],sp=60/I.bpm,N=I.notes,tot=N.at(-1).pos+N.at(-1).d,cin=n<4?2*n:n,t=c.currentTime+.25,s0=t+cin*u*sp;
    const ex=N.map((x,i)=>({i,at:s0+x.pos*sp,rest:!x.ps.length||(i&&N[i-1].t)})).filter(x=>!x.rest);r={ex,extra:0,ts:[],off:[]};const at=(w,f)=>r.ts.push(setTimeout(f,(w-c.currentTime)*1000));
    for(let b=0;b<cin+Math.round(tot/u);b++){const w=t+b*u*sp;if(b<cin||!s.silent)tick(w,I.time[1]==8?b%3==0:b%n==0);at(w,()=>cnt.textContent=b%n+1)}
    for(const x of ex)at(x.at+.2,()=>{if(!x.hit)mark(x.i,'miss')});
    at(s0+tot*sp+.12,()=>{const q=r,h=q.ex.filter(x=>x.hit).length,m=q.off.reduce((a,b)=>a+b,0)/(q.off.length||1);end();go.textContent='Try again';
      out.textContent=`${h} of ${q.ex.length} notes in time${q.extra?`, with ${q.extra} extra ${q.extra>1?'taps':'tap'}`:''}. `+(h==q.ex.length&&!q.extra?'Bravo! Perfectly steady.':h&&Math.abs(m)>.06?m>0?'You tend to tap a little late. Think ahead to the next beat.':'You tend to rush. Let each note have its full length.':'Count aloud and try once more.');if(h/q.ex.length>=.8)fin()});
    tap.disabled=false;go.textContent='Stop';out.textContent=s.silent?'The clicks will stop after the count. Keep going by yourself!':'Listen to the count, then come in on the next 1.'};
  const hit=()=>{if(!r)return;const c=audio(),t=c.currentTime-(c.outputLatency||0);if(t<r.ex[0].at-.2)return;tone(79,0,.12,.7,'piano');const n=r.ex.filter(n=>!n.hit&&Math.abs(n.at-t)<.17).sort((a,b)=>Math.abs(a.at-t)-Math.abs(b.at-t))[0];if(n){n.hit=true;r.off.push(t-n.at);mark(n.i,'hit1')}else r.extra++};
  tap.onpointerdown=hit;el.spaceKey=e=>{if(!r)return;e.preventDefault();if(e.type=='keydown'&&!e.repeat)hit()};el.halt=end;
  el.addEventListener('click',e=>{const b=e.target.closest('[data-p]');if(b){end();pi=+b.dataset.p;press(el,'p',pi);draw();out.textContent=idle}});redraws.push(draw);draw();out.textContent=idle}

/* Fill bars from a palette. pal: durations, negative for rests. need(bar) checks a bar. */
function fill(el,s,fin){
  const say=frame(el,s.h,'',`<svg class="score"></svg><div class="beats"></div><div class="bar notes">${s.pal.map(d=>`<button data-d="${d}"><svg width="38" height="46" viewBox="-14 -39 38 48" aria-hidden="true">${d<0?PIC.rest(4,2,-d,40):PIC.note(0,0,d)}</svg> ${{4:'Whole',3:'Dotted half',2:'Half',1.5:'Dotted quarter',1:'Quarter',.5:'Eighth'}[Math.abs(d)]}${d<0?' rest':''}</button>`).join('')}</div><div class="bar"><button class="play">Play my bar</button><button class="alt undo">Undo</button><button class="alt clear">Clear</button>${seg('m',s.meters.map(m=>m+' beats'),0)}</div>`);
  let mi=0,bar=[],made=new Set();const it=()=>({time:[s.meters[mi],4],bpm:92,notes:parseSeq(bar.map(d=>(d<0?'r:':'B4:')+Math.abs(d)).join(' '))}),sum=()=>bar.reduce((a,b)=>a+Math.abs(b),0);
  const draw=()=>{const m=s.meters[mi],left=m-sum(),good=!left&&(!s.need||s.need(bar));press(el,'m',mi);score($('.score',el),it());const B=$('.beats',el);B.style.setProperty('--n',m);B.innerHTML=bar.map(d=>`<span class="${d<0?'rest':''}" style="width:${Math.abs(d)*100/m}%">${{.5:'½',1.5:'1½'}[Math.abs(d)]||Math.abs(d)}</span>`).join('');
    $$('[data-d]',el).forEach(b=>b.disabled=Math.abs(b.dataset.d)>left);$('.play',el).disabled=$('.undo',el).disabled=$('.clear',el).disabled=!bar.length;if(good)made.add(m+':'+bar);
    say(left?`${s.say} Fill exactly ${m} beats: ${left==.5?'half a beat':left+(left==1?' beat':' beats')} to go.`:!good?`The bar is full, but ${s.miss}`:made.size<3?`A full bar! Play it, then build ${made.size==1?'two more':'one more'} with a different pattern.`:'<b>Bravo! Three different bars, all perfectly full.</b>');if(good&&made.size>=3)fin()};
  el.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;if(b.dataset.d){bar.push(+b.dataset.d);if(b.dataset.d>0)tone(71,0,.25*b.dataset.d+.1,.6,kind)}else if(b.dataset.m){mi=+b.dataset.m;bar=[]}else if(b.matches('.undo'))bar.pop();else if(b.matches('.clear'))bar=[];else{if(b.matches('.play'))playIt(it(),$('.score',el),null,true);return}draw()});redraws.push(draw);draw()}

/* Put the bar lines in */
function barlines(el,s,fin){
  const N=5,say=frame(el,s.h,'','<div class="rail"></div><div class="bar"><button class="hear">Hear it</button><button class="next">Next</button></div><div class="pips"></div>');let q,res=[],missed;
  const cells=()=>$('.rail',el).innerHTML=`<b>${q.m}<br>4</b>`+q.d.map((d,i)=>`<span style="flex:${Math.max(d,.8)} 0 34px"><svg width="34" height="60" viewBox="-14 -42 34 56">${PIC.note(0,0,d)}</svg></span>`+(i<q.d.length-1?`<button data-g="${i}" aria-label="Gap after note ${i+1}" class="${q.on.has(i)?'set':''}"></button>`:'<i></i>')).join('');
  const ask=()=>{const m=pick([2,3,4]),d=[];for(let b=0;b<3;b++){let l=m;while(l>0){const x=pick([2,1,1,.5].filter(x=>x<=l));if(x==.5){d.push(.5,.5);l--}else{d.push(x);l-=x}}}const cut=new Set();let p=0;d.forEach((x,i)=>{p+=x;if(p%m==0&&i<d.length-1)cut.add(i)});q={m,d,cut,on:new Set()};missed=false;$('.next',el).hidden=true;say(`Each bar holds ${m} quarter-note beats. Tap the two gaps where a bar line belongs.`);cells()};
  el.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.g){const i=+b.dataset.g;if(q.on.size==q.cut.size||q.on.has(i))return;if(q.cut.has(i)){q.on.add(i);tick(0,true);cells();if(q.on.size==q.cut.size){res.push(!missed);pips($('.pips',el),N,res);if(res.length==N){say(`<b>Bravo! ${tally(res)}.</b>`);fin();res=[]}else say(`Yes. Every bar now holds ${q.m} beats.`);$('.next',el).hidden=false}}
      else{missed=true;const from=Math.max(-1,...[...q.on].filter(x=>x<i)),n=q.d.slice(from+1,i+1).reduce((a,x)=>a+x,0);say(`Counting from the last bar line you placed, that is ${n==.5?'half a beat':String(n).replace('.5','½')+(n==1?' beat':' beats')}. You need ${q.m} in each bar.`)}}
    else if(b.matches('.next')){if(!res.length)pips($('.pips',el),N,res);ask()}else playIt({time:[q.m,4],bpm:100,seq:q.d.map(d=>`B4:${d}`).join(' ')},null,null,true)});pips($('.pips',el),N,res);ask()}

/* Metronome, and tapping at a named speed */
function tempo(el,s,fin){
  const MK=[['Largo',40,60],['Adagio',60,76],['Andante',76,108],['Moderato',108,120],['Allegro',120,168],['Presto',168,201]],nm=b=>MK.find(m=>b>=m[1]&&b<m[2])[0];
  const say=frame(el,s.h,'',`<div class="split"><div><p class="bpm"><b></b> <span></span></p><label class="wide">Beats per minute <input type="range" id="bpm" min="40" max="200" value="88"></label><div class="bar"><button class="go">Start the metronome</button></div></div><div><p class="goal"></p><div class="bar"><button class="tap">Tap here</button></div><p class="out" aria-live="polite"></p><div class="pips"></div></div></div>`);say('Set the metronome and feel each speed. Then stop it, and tap a tempo from memory.');
  let on=0,taps=[],goal,res=[];const R=$('input',el),lab=()=>{$('.bpm b',el).textContent=R.value;$('.bpm span',el).textContent='beats per minute, '+nm(+R.value)};R.oninput=lab;lab();
  const beat=()=>{tick(0,true);on=setTimeout(beat,60000/R.value)};const off=()=>{clearTimeout(on);on=0;$('.go',el).textContent='Start the metronome'};$('.go',el).onclick=()=>{if(on)off();else{$('.go',el).textContent='Stop the metronome';beat()}};el.halt=off;
  const ask=()=>{const o=goal;do goal=pick([MK[0],MK[2],MK[4],MK[5]]);while(goal==o);taps=[];$('.goal',el).innerHTML=`Tap six steady beats at <b>${goal[0]}</b> (${goal[1]} to ${goal[2]-(goal[2]>200?1:0)}).`};
  $('.tap',el).onpointerdown=()=>{if(on)off();const t=performance.now();if(taps.length&&t-taps.at(-1)>2500)taps=[];taps.push(t);tick(0,false);if(taps.length<6){$('.out',el).textContent=`${taps.length} of 6`;return}
    const b=Math.round(60000*5/(taps[5]-taps[0])),ok=b>=goal[1]-4&&b<=goal[2]+4;$('.out',el).textContent=`You tapped ${b} beats per minute. `+(ok?'That fits!':b<goal[1]?'A little faster next time.':'A little slower next time.');if(ok){res.push(true);pips($('.pips',el),3,res);if(res.length==3){$('.out',el).textContent+=' Bravo! Three tempos by feel.';fin();res=[]}ask()}else taps=[]};
  pips($('.pips',el),3,res);ask()}

/* The circle of fifths */
const KEYS=[['C',0,'A'],['G',1,'E'],['D',2,'B'],['A',3,'F#'],['E',4,'C#'],['B',5,'G#'],['Gb',-6,'Eb'],['Db',-5,'Bb'],['Ab',-4,'F'],['Eb',-3,'C'],['Bb',-2,'G'],['F',-1,'D']];
const count=n=>n?`${Math.abs(n)} ${n>0?'sharp':'flat'}${Math.abs(n)>1?'s':''}`:'no sharps or flats';
function circle(el,s,fin){
  const say=frame(el,s.h,'','<div class="split"><svg class="wheel" viewBox="-220 -220 440 440" role="group" aria-label="Circle of fifths"></svg><div><svg class="score"></svg><p class="out"></p></div></div>');let k=0;const seen=new Set();
  const P=(r,a)=>[r*Math.sin(a),-r*Math.cos(a)].map(v=>v.toFixed(1)).join(),A=Math.PI/6,seg=(i,r1,r2)=>{const a=(i-.5)*A+.012,b=(i+.5)*A-.012;return `M${P(r1,a)}A${r1},${r1} 0 0 1 ${P(r1,b)}L${P(r2,b)}A${r2},${r2} 0 0 0 ${P(r2,a)}Z`};
  const draw=()=>{const near=i=>[1,11].includes((i-k+12)%12);$('.wheel',el).innerHTML=wc(KEYS.map((_,i)=>`<path fill="${i==k?'#d4557a':near(i)?'#eda5b3':seen.has(i)?'#8cc3c0':'#c9e0e2'}" d="${seg(i,212,138)}"/><path fill="${i==k?'#eda5b3':'#e6eef0'}" d="${seg(i,134,76)}"/>`).join(''))
     +KEYS.map(([n,,m],i)=>{const t=(r,s,x)=>{const [a,b]=P(r,i*A).split(',');return `<text x="${a}" y="${+b+s/3}" font-size="${s}" text-anchor="middle" fill="${INK}" style="font-family:var(--display)">${x}</text>`};return t(176,38,nice(n))+t(106,25,nice(m)+'m')+`<path class="hit" role="button" tabindex="0" data-k="${i}" aria-label="${nice(n)} major" d="${seg(i,212,76)}"/>`}).join('');
    const [n,c,m]=KEYS[k];score($('.score',el),{time:[8,4],notime:true,clef:'treble',key:c,seq:scale(n+(n=='C'||n[0]=='D'||n[0]=='E'||n[0]=='F'?'4':n[0]=='G'?'4':n[0]=='A'?'4':'3'),'Major').map(x=>x+':1').join(' ')},x=>x.ps[0].name);
    $('.out',el).innerHTML=`<b>${nice(n)} major</b> has ${count(c)}. Its relative minor, ${nice(m)} minor, shares the same signature. Its closest neighbours are ${nice(KEYS[(k+11)%12][0])} and ${nice(KEYS[(k+1)%12][0])}.`;say(seen.size<6?`Tap a key to hear its scale. Clockwise climbs a fifth and adds a sharp. You have visited ${seen.size} of 6 keys.`:'<b>Bravo! Keep exploring all twelve keys.</b>')};
  const go=e=>{const b=e.target.closest('[data-k]');if(!b)return;k=+b.dataset.k;seen.add(k);draw();const r=KEYS[k][0]+(KEYS[k][0][0]=='B'?'3':'4');playIt({time:[8,4],bpm:200,seq:scale(r,'Major').map(x=>x+':1').join(' ')},$('.score',el));if(seen.size>=6)fin()};
  $('.wheel',el).onclick=go;$('.wheel',el).onkeydown=e=>{if(e.key=='Enter'||e.key==' '){e.preventDefault();const i=e.target.dataset.k;go(e);$(`[data-k="${i}"]`,el)?.focus()}};redraws.push(draw);draw()}

/* Write a tune on a grid. goals: [text, check(cells)]; cells hold a row number counted up from the bottom, or null */
function tune(el,s,fin){
  const n=s.n||8,rows=s.rows||['C4','D4','E4','F4','G4','A4','B4','C5'],R=[...rows.keys()].reverse(),key='tune-'+s.id;let cells;try{cells=s.keep&&JSON.parse(store.get(key))}catch{}if(!Array.isArray(cells)||cells.length!=n)cells=s.start?[...s.start]:Array(n).fill(null);
  const say=frame(el,s.h,s.say,`<div class="scroll"><div class="grid" style="--c:${n}">${s.ch?`<span></span>${s.ch.map(([c,b])=>`<em style="grid-column:span ${b}">${symName(c)}</em>`).join('')}`:''}${R.map(r=>`<span>${nice(rows[r])}</span>${[...Array(n).keys()].map(c=>`<button data-c="${c}" data-r="${r}" class="${c%4==0?'beat':''}" aria-label="${nice(rows[r])}, beat ${c+1}"></button>`).join('')}`).join('')}</div></div><div class="bar"><button class="play">Play my tune</button><button class="alt show">Show an example</button><button class="alt clear">Clear</button></div><svg class="score"></svg><ul class="checks"></ul>`);
  const it=()=>({time:[4,4],bpm:s.bpm||108,clef:s.clef,ch:s.ch,seq:cells.map(r=>r==null?'r:1':rows[r]+':1').join(' ')});
  const draw=own=>{$$('[data-c]',el).forEach(b=>{const on=cells[b.dataset.c]==b.dataset.r;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});score($('.score',el),it());const ok=checks($('.checks',el),s.goals.map(([t,f])=>[!!f(cells),t]));if(s.keep)store.set(key,JSON.stringify(cells));if(ok&&own){say('<b>Bravo! Every box is ticked.</b> Play it, then change something and listen again.');fin()}};
  el.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.c){const c=+b.dataset.c,r=+b.dataset.r;cells[c]=cells[c]===r?null:r;if(cells[c]!=null)tone(parseNote(rows[r]).m,0,.4,.8,kind);draw(true)}else if(b.matches('.clear')){cells=Array(n).fill(null);draw()}else if(b.matches('.show')){cells=[...s.sample];say('Here is one answer. Listen to it, then change a few notes and make it yours.');draw();playIt(it(),$('.score',el))}else if(b.matches('.play')&&cells.some(x=>x!=null))playIt(it(),$('.score',el))});
  redraws.push(()=>draw());draw()}

/* Put chords in a row */
function prog(el,s,fin){
  const KY=['C','G','F'];let ki=0,sl=[...(s.start||Array(s.n||4).fill(null))],cur=0;const say=frame(el,s.h,s.say,`<div class="slots"></div><div class="palette"></div><div class="bar"><button class="play">Play it</button>${(s.presets||[]).map((p,i)=>`<button class="alt" data-pre="${i}">${p[0]}</button>`).join('')}<button class="alt clear">Clear</button>${seg('y',KY.map(k=>'In '+k),0)}</div><ul class="checks"></ul>`);
  const card=(d,a)=>d==null?`<button ${a} class="empty"><b>?</b><small>empty</small></button>`:`<button ${a} class="f${FUNC[d][0]}"><b>${ROMAN[d]}</b><small>${symName(degree(KY[ki],d))}</small><small>${FUNC[d].toLowerCase()}</small></button>`;
  const draw=own=>{$('.slots',el).innerHTML=sl.map((d,i)=>card(d,`data-s="${i}" aria-pressed="${i==cur}"`)).join('');$('.palette',el).innerHTML=ROMAN.map((_,d)=>card(d,`data-d="${d}"`)).join('');press(el,'y',ki);if(checks($('.checks',el),s.goals.map(([t,f])=>[!!f(sl),t]))&&own){say('<b>Bravo! It works.</b> Play it in another key: the feeling stays the same.');fin()}};
  let pv;const ring=(d,t,b)=>{const v=symNotes(degree(KY[ki],d),pv);pv=v.up;tone(v.bass,t,b,.6,'piano');v.up.forEach(m=>tone(m,t,b,.42,'piano'))};
  const play=()=>{pv=null;const f=sl.filter(d=>d!=null);run(sl.flatMap((d,i)=>d==null?[]:[[i*1.05,t=>{$$('[data-s]',el).forEach(b=>b.classList.toggle('now',+b.dataset.s==i));ring(d,t,1)}]]),sl.length*1.05+.4,()=>$$('.now',el).forEach(b=>b.classList.remove('now')))};
  el.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const x=b.dataset;if(x.s){cur=+x.s;draw()}else if(x.d){sl[cur]=+x.d;pv=null;ring(+x.d,0,1);cur=(cur+1)%sl.length;draw(true)}else if(x.pre){sl=[...s.presets[x.pre][1]];cur=0;draw();play()}else if(x.y){ki=+x.y;draw()}else if(b.matches('.clear')){sl=sl.map(()=>null);cur=0;draw()}else play()});draw()}

/* A page of piano music: find each sign */
function find(el,s,fin){
  const T=120,B=236,five=y=>[0,1,2,3,4].map(i=>`<path d="M34,${y-i*12}H866" stroke="${INK}" stroke-width="1.3"/>`).join(''),mus=(c,x,y,z)=>`<text x="${x}" y="${y}" font-size="${z}" fill="${INK}" style="font-family:var(--music)">${c}</text>`,it=(t,x,y,z)=>`<text x="${x}" y="${y}" font-size="${z}" font-style="italic" font-weight="600" fill="${INK}">${t}</text>`;
  const n=(x,y,d,up=true)=>`<ellipse cx="${x}" cy="${y}" rx="8" ry="5.8" transform="rotate(-22 ${x} ${y})" ${d>1?`fill="#fff" stroke="${INK}" stroke-width="2.4"`:`fill="${INK}"`}/>`+(d<4?`<path d="M${x+(up?7:-7)},${y}v${up?-40:40}" stroke="${INK}" stroke-width="2"/>`:'');
  const art=five(T)+five(B)+[34,330,560].map(x=>`<path d="M${x},${T-48}V${B}" stroke="${INK}" stroke-width="1.8"/>`).join('')+`<path d="M852,${T-48}V${T}M852,${B-48}V${B}" stroke="${INK}" stroke-width="1.8"/><path d="M862,${T-48}V${B}" stroke="${INK}" stroke-width="7"/>`+[T-30,T-18,B-30,B-18].map(y=>`<circle cx="843" cy="${y}" r="3"/>`).join('')
   +`<path d="M28,${T-48}C10,${T-20} 30,${(T+B-48)/2-14} 12,${(T+B-48)/2}C30,${(T+B-48)/2+14} 10,${B-28} 28,${B}" fill="none" stroke="${INK}" stroke-width="4.5"/>`
   +mus('\u{1D11E}',42,T,48)+mus('\u{1D122}',42,B,48)+mus('♯',84,T-39,30)+mus('♯',84,B-27,30)+[[T,3,4],[B,3,4]].map(([y,a,b])=>`<text x="112" y="${y-25}" font-size="32" font-weight="600">${a}</text><text x="112" y="${y-1}" font-size="32" font-weight="600">${b}</text>`).join('')
   +it('Andante',40,38,30)+it('p',150,166,34)
   +n(170,T-42,1,false)+n(222,T-12,1)+n(270,T-6,1)+`<path d="M166,${T-56}C190,${T-88} 252,${T-76} 280,${T-54}" fill="none" stroke="${INK}" stroke-width="2.6"/><text x="163" y="58" font-size="20" fill="${INK}"></text>`
   +n(370,T-30,1,false)+n(430,T-24,1,false)+n(490,T-18,1)+[370,430].map((x,i)=>`<circle cx="${x}" cy="${T-42+i*6}" r="3.2"/>`).join('')+`<circle cx="490" cy="${T-6}" r="3.2"/>`
   +`<path d="M600,164L720,154M600,164L720,174" stroke="${INK}" stroke-width="2.2"/>`+mus('♮',588,T-22,30)+n(618,T-30,1,false)+n(690,T-36,1,false)+n(780,T-42,2,false)+mus('\u{1D110}',762,T-58,40)+it('f',744,170,34)
   +`<text x="216" y="${T+22}" font-size="19">2</text>`+n(200,B-48,2,false)+`<circle cx="216" cy="${B-52}" r="2.6"/>`+n(420,B-36,2,false)+`<circle cx="436" cy="${B-40}" r="2.6"/>`+mus('\u{1D13D}',650,B,48)+n(750,B-24,2,false)+it('rit.',640,38,28);
  const A=[['the brace',4,70,26,170],['the treble clef',40,58,38,80],['the bass clef',40,182,38,62],['the key signature',80,52,26,50],['the time signature',108,68,26,58],['the tempo word',36,10,130,36],['a dynamic: soft',140,136,34,42],['a slur',176,28,96,34],['a staccato note',354,64,30,72],['a bar line',318,66,24,176],['a crescendo hairpin',596,146,120,34],['a natural sign',578,76,24,44],['a fermata',758,24,46,42],['a dynamic: loud',738,138,34,42],['an end repeat sign',832,66,38,176],['a quarter rest',640,180,34,64],['a word that says “slow down”',632,10,64,36],['a fingering number',208,122,26,26]];
  const N=10,say=frame(el,s.h,'',`<div class="scroll"><svg class="page" viewBox="0 0 880 262" role="group" aria-label="Three bars of piano music with many signs">${art}${A.map((a,i)=>`<rect class="hit" role="button" tabindex="0" data-f="${i}" aria-label="Sign ${i+1}" x="${a[1]}" y="${a[2]}" width="${a[3]}" height="${a[4]}" rx="6"/>`).join('')}</svg></div><p class="slide">Slide the music sideways to see all three bars.</p><div class="bar"><button class="alt again">Start again</button></div><div class="pips"></div>`);
  let q,todo,res,missed;const ask=(p='')=>{q=todo.pop();missed=false;say(`${p}Tap <b>${A[q][0]}</b>.`)},start=()=>{todo=mix([...A.keys()]).slice(0,N);res=[];pips($('.pips',el),N,res);$$('.got',el).forEach(x=>x.classList.remove('got'));ask()};
  const go=e=>{const b=e.target.closest('[data-f]');if(!b||res.length==N)return;const i=+b.dataset.f;if(A[i][0]==A[q][0]){res.push(!missed);pips($('.pips',el),N,res);b.classList.add('got');tone(72+res.length,0,.3,.6,kind);if(res.length==N){say(`<b>Bravo! ${tally(res)}.</b>`);fin()}else ask('Yes. ')}else{missed=true;say(`That is ${A[i][0]}. Look for <b>${A[q][0]}</b>.`)}};
  el.onclick=e=>e.target.closest('.again')?start():go(e);el.onkeydown=e=>{if((e.key=='Enter'||e.key==' ')&&e.target.dataset.f){e.preventDefault();go(e)}};start()}

/* Play the bars in the right order */
const ROAD=[
 ['One repeat',[{},{},{},{r:1}],[0,1,2,3,0,1,2,3],{4:'The dots before the double bar send you back. There is no start repeat, so go to the beginning.'}],
 ['Repeat a section',[{},{l:1},{},{r:1},{}],[0,1,2,3,1,2,3,4],{4:'Go back to the start repeat, not to the beginning.',7:'Repeat only once, then carry on.'}],
 ['Two endings',[{},{},{e:'1.',r:1},{e:'2.'}],[0,1,2,0,1,3],{3:'The end repeat sends you to the beginning.',5:'Second time: skip ending 1 and jump to ending 2.'}],
 ['D.C. al Fine',[{},{b:'Fine'},{},{b:'D.C. al Fine'}],[0,1,2,3,0,1],{2:'Pass “Fine” the first time. It only counts after you have gone back.',4:'Da Capo: go back to the very beginning.'}],
 ['D.S. al Coda',[{},{t:'\u{1D10B}'},{b:'To Coda'},{b:'D.S. al Coda'},{t:'\u{1D10C}'}],[0,1,2,3,1,2,4],{3:'Pass “To Coda” the first time.',4:'Dal Segno: go back to the segno sign.',6:'Now obey “To Coda”: jump to the coda sign.'}]];
function road(el,s,fin){
  const TUNE=[['C4','E4','G4'],['F4','A4','C5'],['D4','G4','B4'],['E4','G4','C5'],['G4','E4','C4']];let m=0,at=0,bad=0;const won=new Set(),say=frame(el,s.h,'',`<div class="bar">${seg('q',ROAD.map(r=>r[0]),0)}</div><div class="road"></div><p class="out"></p><div class="bar"><button class="alt again">Start again</button><button class="next">Next road</button></div><div class="pips"></div>`);
  const draw=()=>{const [,B,P]=ROAD[m];$('.road',el).innerHTML=B.map((b,i)=>`<button data-b="${i}" class="${b.r?'rr ':''}${b.l?'rl ':''}${b.e?'end':''}" aria-label="Bar ${i+1}"><em>${b.e||''}${b.t?`<i>${b.t}</i>`:''}</em><b>${i+1}</b><small>${b.b||''}</small></button>`).join('');$('.road',el).style.setProperty('--n',B.length);press(el,'q',m);$('.next',el).hidden=at<P.length||won.size==ROAD.length;$('.out',el).textContent=at?'Played so far: '+P.slice(0,at).map(x=>x+1).join(', '):'';$('.pips',el).innerHTML=ROAD.map((_,i)=>`<i class="${won.has(i)?'ok':''}"></i>`).join('')};
  const start=()=>{at=bad=0;say('Tap the bars in the order you would play them, following every sign.');draw()};
  const play=(b,t0=0)=>{const c=audio().currentTime+t0;TUNE[b].forEach((n,i)=>tone(parseNote(n).m,c+i*.13,.16,.7,kind))};
  el.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.q){m=+b.dataset.q;start()}else if(b.matches('.again'))start();else if(b.matches('.next')){m=(m+1)%ROAD.length;start()}else{const [,,P,H]=ROAD[m];if(at>=P.length)return;const i=+b.dataset.b;if(i==P[at]){play(i);at++;if(at==P.length){won.add(m);say(won.size==ROAD.length?'<b>Bravo! You can follow every road.</b>':`<b>Arrived!</b> ${bad?'':'Not one wrong turn. '}Try the next road.`);if(won.size==ROAD.length)fin()}else say('Good. Which bar comes next?');draw();$(`[data-b="${i}"]`,el).classList.add('now')}
    else{bad++;say(H[at]||'Not yet. With no sign to obey, simply go on to the next bar.')}}};start()}

return {get kind(){return kind},set kind(v){kind=v;store.set('inst',v)},pick,mix,nice,spell,INT,SCALE,scale,chord,flip,ROMAN,FUNC,KEYS,count,degree,symName,itOf,stop,playIt,chordNow,score,redraws,seg,act:{quiz,build,stairs,tapping,fill,barlines,tempo,circle,tune,prog,find,road}};
})();
