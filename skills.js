/* The skills page: a list of posts, the post itself, the music player inside it, and the games that only this page has. */
{
const {$,$$,store,LET,nameOf,parseNote,parseSeq,audio,tone,tick,engrave,pianoHTML,violinHTML,violinAt,OPEN,FING}=M,{INK,wc,rnd,pips,tally}=C;
let halts=[],left=null;                       // things to stop when a post closes
const hush=()=>{G.stop();halts.forEach(f=>f())};
const pressed=(el,attr,v)=>$$(`[data-${attr}]`,el).forEach(b=>b.setAttribute('aria-pressed',b.dataset[attr]==v));
let done;try{done=JSON.parse(store.get('skills'))||{}}catch{done={}}
const finish=id=>{if(done[id])return;done[id]=true;store.set('skills',JSON.stringify(done));const s=$('#state');if(s)s.textContent='✓ Practised'};

/* ---------- The player: one or two staves, live tempo, swing, one hand at a time ---------- */
function player(el,tabs,id){
  let x=0,on=false,timers=[],hand='both',board=null;
  const it=()=>tabs[x][1],P=()=>it().parts||[it()];
  el.innerHTML=`${tabs.length>1?`<div class="bar ex">${tabs.map(([n],i)=>`<button data-x="${i}">${n}</button>`).join('')}</div>`:''}<p class="tip"></p><svg class="score" role="img"></svg>
   <div class="bar"><button class="go">Listen</button><div class="inst hands" role="group" aria-label="Hands"><button data-hand="left">Left</button><button data-hand="right">Right</button><button data-hand="both">Both</button></div>
   <label>Tempo <input type="range" id="${id}-tempo" class="tempo" min="40" max="200"><output></output></label><label class="sw">Swing <input type="range" id="${id}-swing" class="swing" min="50" max="75"><output></output></label>
   <label><input type="checkbox" id="${id}-click" class="click"> Metronome</label><label><input type="checkbox" id="${id}-loop" class="loop"> Repeat</label></div><div class="scroll"></div>`;
  const svg=$('.score',el),go=$('.go',el),tempo=$('.tempo',el),swing=$('.swing',el),click=$('.click',el),loop=$('.loop',el),box=$('.scroll',el);
  const outs=()=>{tempo.nextElementSibling.textContent=tempo.value;const s=+swing.value;swing.nextElementSibling.textContent=s<53?'even':s<61?'light':s<70?'medium':'hard'};
  const place=n=>{const v=n.ps.length==1&&violinAt(n.ps[0].m),f=v&&FING[v.k];return v?v.s+(v.k?f.at(-1)+(/low/.test(f)?'↓':/high/.test(f)?'↑':''):'0'):''};
  // bow marks go above the staff: a table for a down bow, a V for an up bow
  const draw=()=>{const I=it();engrave(svg,I,n=>n.f||(I.names&&n.ps.length==1?I.violin?place(n):n.ps[0].name:''));if(!I.violin)return;const {XY,H,TB}=svg.geo;
    svg.insertAdjacentHTML('beforeend',I.notes.map((n,i)=>{const b=n.k?.b,a=XY[0][i];if(!b||!a)return'';const y=Math.min(a.si*H+TB-40,a.hi)-(n.k.S?22:12);return `<path d="${b=='d'?`M${a.x-6},${y}v-9h12v9`:`M${a.x-5},${y-11}l5,11l5,-11`}" fill="none" stroke="${INK}" stroke-width="2.2"/>`}).join(''))};
  const spot=(p,n)=>$(n.k?.st?`[data-m="${p.m}"][aria-label^="${n.k.st}"]`:`[data-m="${p.m}"]`,box);
  const neck=I=>!I.frets?violinHTML():`<div class="neck" style="grid-template-columns:52px repeat(${I.frets},1fr)">${I.heads.map(h=>`<span>${h}</span>`).join('')}${OPEN.map(([n,o],r)=>I.heads.map((_,k)=>`<button ${k?'':'class="open"'} style="--s:${1.5+r*.8}px" data-m="${o+k}" aria-label="${n} string: ${nameOf(o+k)}"><i>${nameOf(o+k)}</i></button>`).join('')).join('')}</div>`;
  const keys=pi=>$$(pi?'.on.lh':'.on:not(.lh)',box).forEach(b=>b.classList.remove('on','lh'));
  const stop=()=>{timers.forEach(clearTimeout);timers=[];if(!on)return;on=false;go.textContent='Listen';$$('.n.cur',svg).forEach(g=>g.classList.remove('cur'));keys(0);keys(1)};
  const load=i=>{stop();x=i;const I=it();P().forEach(p=>p.notes||=parseSeq(p.seq));pressed(el,'x',i);$('.tip',el).textContent=tabs[i][2]||'';tempo.value=I.bpm;click.checked=!!I.click;loop.checked=!!I.loop;swing.value=(I.swing||.5)*100;
    $('.sw',el).hidden=!I.swing;$('.hands',el).hidden=!I.parts;hand='both';pressed(el,'hand',hand);svg.setAttribute('aria-label','Sheet music: '+tabs[i][0]);outs();
    const ms=P().flatMap(p=>p.notes.flatMap(n=>n.ps.map(q=>q.m))),lo=Math.floor(Math.min(...ms)/12)*12,hi=Math.max(Math.ceil((Math.max(...ms)+1)/12)*12,lo+24);box.innerHTML=I.violin?neck(I):pianoHTML(lo,hi);draw()};
  const play=()=>{hush();on=true;go.textContent='Stop';const I=it(),kind=I.violin?'violin':'piano',tied=new Set;let sl=false;if(I.violin)I.notes.forEach((n,i)=>{if(n.k?.S)sl=true;if(n.k?.E)sl=false;if(sl)tied.add(i)});const c=audio(),ps=P(),beat=I.beat||4/I.time[1],per=I.time[0]*4/I.time[1],ev=new Map,end=Math.max(...ps.map(p=>p.notes.at(-1).pos+p.notes.at(-1).d));
    const at=p=>{const k=Math.round(p*1000)/1000;if(!ev.has(k))ev.set(k,{n:[],t:0});return ev.get(k)};
    ps.forEach((p,pi)=>p.notes.forEach((n,i)=>{let d=n.d;for(let j=i;p.notes[j].t&&p.notes[j+1];j++)d+=p.notes[j+1].d;at(n.pos).n.push({n,i,pi,d,tied:i>0&&p.notes[i-1].t})}));
    for(let b=0;b*beat<end-1e-6;b++){const k=b%Math.round(per/beat);if(!I.clicks||I.clicks.includes(k))at(b*beat).t=k||I.clicks?1:2}
    const L=[...ev].sort((a,b)=>a[0]-b[0]),sp=()=>60/tempo.value/beat,bend=p=>{const s=I.swing?swing.value/100:.5,b=Math.floor(p+1e-6),f=p-b;return b+(f<=.5?f*2*s:s+(f-.5)*2*(1-s))};
    const later=(t,f)=>timers.push(setTimeout(f,Math.max(0,(t-c.currentTime)*1000)));
    const step=(k,t)=>{if(!on)return;if(timers.length>80)timers=timers.slice(-40);if(k==L.length){if(loop.checked)step(0,t);else later(t,stop);return}
      const [pos,e]=L[k],s=sp();if(e.t&&click.checked)tick(t,e.t==2);
      for(const q of e.n){const mute=I.parts&&(hand=='left'&&!q.pi||hand=='right'&&q.pi);
        if(!q.tied&&!mute)q.n.ps.forEach(p=>tone(p.m,t,q.n.s?.13:(bend(pos+q.d)-bend(pos))*s*(I.over||I.violin&&tied.has(q.i)?1.04:I.violin?.88:.94),(q.n.v/8)*(q.n.ps.length>1?.62:1)*(q.n.a?1.2:1),kind));
        later(t,()=>{$$(`.n.cur[data-p="${q.pi}"]`,svg).forEach(g=>g.classList.remove('cur'));if(mute)return;$(`.n[data-i="${q.i}"][data-p="${q.pi}"]`,svg)?.classList.add('cur');if(q.tied)return;keys(q.pi);q.n.ps.forEach(p=>spot(p,q.n)?.classList.add(...(q.pi?['on','lh']:['on'])))})}
      const nx=t+(bend(L[k+1]?L[k+1][0]:end)-bend(pos))*s;timers.push(setTimeout(()=>step(k+1,nx),Math.max(0,(nx-c.currentTime)*1000-70)))};
    step(0,c.currentTime+.12)};
  el.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.x){load(+b.dataset.x);play()}else if(b.dataset.hand){hand=b.dataset.hand;pressed(el,'hand',hand);keys(0);keys(1)}else if(b==go)on?stop():play();else if(b.dataset.m)tone(+b.dataset.m,0,.9,.8,it().violin?'violin':'piano')});
  tempo.oninput=swing.oninput=outs;stop.player=true;halts.push(stop);G.redraws.push(draw);load(0)}

/* ---------- Games ---------- */
const frame=(el,h,say,body)=>{el.innerHTML=`<h3>${h}</h3><p class="ask" aria-live="polite">${say}</p>${body}`;return s=>$('.ask',el).innerHTML=s};
const seg=(attr,list,cur)=>`<div class="inst" role="group">${list.map((n,i)=>`<button data-${attr}="${i}" aria-pressed="${i==cur}">${n}</button>`).join('')}</div>`;

/* Interval quiz with levels */
function ear(el,s,fin){
  el.innerHTML=`<div class="bar level"><span>Choose a level</span>${seg('lv',s.levels.map(l=>l[0]),0)}</div><div class="inner"></div>`;
  const open=i=>{G.stop();pressed(el,'lv',i);const d=document.createElement('div');$('.inner',el).replaceChildren(d);G.act.quiz(d,{h:'How far apart?',n:8,gen:s.gen(s.levels[i][1])},fin)};
  $('.level',el).onclick=e=>{const b=e.target.closest('[data-lv]');if(b)open(+b.dataset.lv)};open(0)}

/* Hear a phrase, play it back */
function echo(el,s,fin){
  const N=6,W=[60,62,64,65,67,69,71,72],say=frame(el,'Echo','',`<div class="bar"><button class="hear">Hear the phrase</button><button class="next" hidden>Next phrase</button><button class="alt again">Start again</button></div><div class="scroll">${pianoHTML(60,72)}</div><div class="pips"></div>`),B=$('.scroll',el),next=$('.next',el);let q,at,res,missed,ready;
  const play=()=>{hush();G.playIt({time:[4,4],bpm:92,kind:'piano',notes:q.map((m,i)=>({pos:i,d:i==q.length-1?2:1,v:7,ps:[{m}]}))})};
  const ask=()=>{const n=3+Math.floor(res.length/2);let i=0;q=[60];while(q.length<n){const j=i+[-2,-1,1,1,2,3][rnd(6)];if(j<0||j>7||j==i)continue;i=j;q.push(W[i])}at=0;missed=false;ready=false;next.hidden=true;$$('.found',B).forEach(b=>b.classList.remove('found'));say(`Phrase ${res.length+1} has ${n} notes and starts on C. Press “Hear the phrase”, hum it, then play it.`)};
  const start=()=>{res=[];pips($('.pips',el),N,res);ask()};
  B.onclick=e=>{const b=e.target.closest('[data-m]');if(!b)return;const m=+b.dataset.m;tone(m,0,.8,.8,'piano');if(at>=q.length||!ready)return;
    if(m==q[at]){at++;b.classList.add('found');if(at<q.length){say(`Good. ${q.length-at} to go.`);return}
      res.push(!missed);pips($('.pips',el),N,res);const line='It was '+q.map(m=>nameOf(m)).join(', ')+'.';if(res.length==N){say(`${line} <b>Bravo! ${tally(res)}.</b>`);fin()}else{say(line);next.hidden=false}}
    else{missed=true;say(`That was ${nameOf(m)}. Note ${at+1} is ${m<q[at]?'higher':'lower'}. You can hear the phrase again at any time.`)}};
  $('.hear',el).onclick=()=>{ready=true;play()};next.onclick=()=>{ask();ready=true;play()};$('.again',el).onclick=start;start()}

/* One minute of bass clef notes */
function sprint(el,s,fin){
  const SETS=[['Landmarks',[14,18,21,24,28]],['On the staff',[18,19,20,21,22,23,24,25,26]],['Everything',[14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30]]],MARKS={14:'deep C',18:'the bottom line, G',21:'low C',24:'the F line',28:'middle C'};
  const say=frame(el,'One-minute sprint','',`<div class="bar">${seg('st',SETS.map(x=>x[0]),0)}</div><div class="run"><svg class="big" viewBox="0 0 560 250" role="img" aria-label="A note in bass clef"></svg><dl><div><dt>Seconds</dt><dd class="sec">60</dd></div><div><dt>Right</dt><dd class="ok">0</dd></div><div><dt>Your best</dt><dd class="best"></dd></div></dl></div><div class="letters">${[...'ABCDEFG'].map(l=>`<button data-l="${l}">${l}</button>`).join('')}</div><div class="bar"><button class="go">Start the clock</button></div>`);
  let set=0,q,run=null,ok=0,bad=0,slow={},t0,tried;const go=$('.go',el),key=()=>'sprint-'+set,best=()=>$('.best',el).textContent=store.get(key())||'–';
  const draw=()=>{const y=k=>178-(k-18)*13,led=[];for(let k=16;k>=q;k-=2)led.push(k);for(let k=28;k<=q;k+=2)led.push(k);const dn=q>=22;
    $('.big',el).innerHTML=wc(`<path fill="#d3e9e6" d="M10,62H550V190H10Z"/>`)+[0,1,2,3,4].map(i=>`<path d="M10,${178-i*26}H550" stroke="${INK}" stroke-width="2"/>`).join('')+`<text x="24" y="178" font-size="104" fill="${INK}" style="font-family:var(--music)">\u{1D122}</text>`+led.map(k=>`<path d="M286,${y(k)}h58" stroke="${INK}" stroke-width="2.4"/>`).join('')+`<path d="M${315+(dn?-14:14)},${y(q)}v${dn?76:-76}" stroke="${INK}" stroke-width="3"/><ellipse cx="315" cy="${y(q)}" rx="16" ry="11.5" fill="${INK}" transform="rotate(-22 315 ${y(q)})"/>`};
  const ask=()=>{const l=q,S=SETS[set][1];do q=S[rnd(S.length)];while(q==l);tried=false;t0=performance.now();draw()};
  const intro=()=>say(`Name the note with the buttons, or press A to G on your keyboard. Try a few, then start the clock.`);
  const end=full=>{if(!run)return;clearInterval(run);run=null;go.textContent='Start the clock';if(!full){intro();return}
    const b=+store.get(key())||0,w=Object.entries(slow).sort((a,b)=>b[1]-a[1])[0];if(ok>b)store.set(key(),ok);best();
    say(`Time! <b>${ok} right</b>${bad?`, ${bad} wrong`:', not one wrong'}. ${ok>b&&b?'That is a new best. ':''}${w?`Your slowest was ${LET[w[0]%7]}: look at it once more. `:''}${ok>=15?'':'Fifteen in a minute is a good first goal.'}`);if(ok>=15)fin()};
  const near=()=>{const m=Object.keys(MARKS).map(Number).sort((a,b)=>Math.abs(a-q)-Math.abs(b-q))[0],d=q-m;return d?`It is ${Math.abs(d)} ${Math.abs(d)>1?'steps':'step'} ${d>0?'above':'below'} ${MARKS[m]}.`:`This is ${MARKS[m]}. Remember this one.`};
  const answer=l=>{if(l==LET[q%7]){tone(C.midiOf(q),0,.4,.7,'piano');const s=(performance.now()-t0)/1000;if(run){if(!tried)ok++;slow[q]=Math.max(slow[q]||0,s+(tried?5:0));$('.ok',el).textContent=ok;say(`Yes, ${l}.`)}else say(`Yes, ${l}. Start the clock when you are ready.`);ask()}
    else{if(run&&!tried)bad++;tried=true;say(`Not ${l}. ${near()}`)}};
  go.onclick=()=>{if(run){end();return}hush();ok=bad=0;slow={};$('.ok',el).textContent=0;go.textContent='Stop';say('Go!');ask();const e=Date.now()+60000,sec=$('.sec',el);sec.textContent=60;run=setInterval(()=>{const l=Math.max(0,Math.ceil((e-Date.now())/1000));sec.textContent=l;if(!l)end(true)},200)};
  el.addEventListener('click',e=>{const b=e.target.closest('[data-l],[data-st]');if(!b)return;if(b.dataset.l)answer(b.dataset.l);else{end();set=+b.dataset.st;pressed(el,'st',set);best();ask()}});
  el.letterKey=answer;el.halt=()=>end();best();intro();ask()}

/* A new rhythm every time */
function dice(el,s,fin){
  const LV=[['Easy',[[1],[1],[.5,.5],[2],[-1]],72],['Dotted',[[1],[.5,.5],[1.5,.5],[-.5,.5],[2],[-1]],72],['Sixteenths',[[1],[.5,.5],[.25,.25,.25,.25],[.5,.25,.25],[.25,.25,.5],[1.5,.5]],60],['Expert',[[.5,1,.5],[1/3,1/3,1/3],[.25,.25,.5],[-.5,.5],[.75,.25],[1]],64]];
  el.innerHTML=`<div class="bar level"><span>Level</span>${seg('lv',LV.map(l=>l[0]),0)}<button class="alt new">New rhythm</button></div><p class="streak"></p><div class="inner"></div>`;let lv=0,streak=0,inner,won;
  const len=c=>c.reduce((a,d)=>a+Math.abs(d),0),line=()=>{const out=[];for(let b=0;b<2;b++){let p=0;while(p<4-1e-6){const c=G.pick(LV[lv][1]),n=len(c);if(p+n>4+1e-6||(n>1.01&&Math.round(p)%2))continue;if(!b&&!p&&c[0]<0)continue;out.push(...c);p+=n}}return out.map(d=>(d<0?'r:':'B4:')+(Math.abs(Math.abs(d)-1/3)<.01?'T':Math.abs(d))).join(' ')};
  const count=()=>{const b=+store.get('streak')||0;$('.streak',el).textContent=streak||b?`Streak: ${streak}. Your longest: ${Math.max(b,streak)}.`:'Get four notes in five on time and the rhythm counts towards your streak.'};
  const fresh=()=>{inner?.halt?.();won=false;inner=document.createElement('div');$('.inner',el).replaceChildren(inner);let q,k=0;do q=line();while(k++<30&&(q.match(/B4/g)||[]).length<6);
    G.act.tapping(inner,{h:'Tap this rhythm',say:'Read it through first. Then start the count and tap each note with the button or the space bar.',pats:[['',q,LV[lv][2]]]},()=>{if(won)return;won=true;streak++;if(streak>(+store.get('streak')||0))store.set('streak',streak);count();if(streak>=3)fin()})};
  $('.level',el).onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.lv){lv=+b.dataset.lv;pressed(el,'lv',lv)}else if(!won&&inner.tried)streak=0;fresh();count()};
  $('.inner',el).addEventListener('click',e=>{if(e.target.closest('.go'))inner.tried=true});el.halt=()=>inner.halt?.();el.spaceKey=e=>inner.spaceKey?.(e);fresh();count()}

/* Tap along with any song and find its meter */
function foot(el,s,fin){
  const say=frame(el,'Find the meter of your own song','',`<div class="bar feet"><button class="one">Beat 1</button><button class="other">Other beats</button><button class="alt again">Start again</button></div><div class="steps" aria-hidden="true"></div><p class="out" aria-live="polite"></p>`);let T;
  const start=()=>{T=[];$('.steps',el).innerHTML='';$('.out',el).textContent='';say('Play a song on another device. Tap “Beat 1” on every strong beat and “Other beats” in between, for at least three bars.')};
  const tap=one=>{const t=performance.now();if(T.length&&t-T.at(-1).t>3500)start();T.push({t,one});tick(0,one);$('.steps',el).innerHTML=T.slice(-24).map(x=>`<i class="${x.one?'one':''}"></i>`).join('');
    const S=T.map((x,i)=>x.one?i:-1).filter(i=>i>=0),gap=S.slice(1).map((x,i)=>x-S[i]);if(gap.length<2){$('.out',el).textContent=S.length?'Keep going.':'Wait for a strong beat and tap “Beat 1” there.';return}
    const g=gap.slice(-3),n=g[0],bpm=Math.round(60000*(T.length-1)/(T.at(-1).t-T[0].t)),same=g.every(x=>x==n);let v;
    if(!same)v='The bars came out in different lengths. Listen for the bass note or the chord change, and start again.';
    else if(n==1)v='Every tap was a beat 1. Add the lighter beats in between.';
    else if(n==2)v='<b>Two beats in a bar.</b> If the song is written in quarter and half notes, it is 2/2. If it is written in eighths and quarters, it is 2/4. Only the page can tell you which.';
    else if(n==3)v='<b>Three beats in a bar.</b> This is a waltz, 3/4. If the beats fly by, it may be 6/8.';
    else if(n==4)v=bpm>150?'<b>Four quick beats in a bar.</b> It may be 4/4, but try tapping half as often. If that feels easier, count it as 2/2.':'<b>Four beats in a bar.</b> At this comfortable speed, 4/4 is the natural choice.';
    else if(n==6)v='<b>Six beats in a bar.</b> Probably 6/8: two big beats, each split into three.';
    else if(n==8)v='<b>Eight beats.</b> You are probably counting two bars of 4/4 as one.';
    else v=`<b>${n} beats in a bar.</b> That is rare, so check once more that you found every beat 1.`;
    $('.out',el).innerHTML=`${v} You are tapping about ${bpm} beats a minute.`;if(same&&n>1)fin()};
  $('.one',el).onpointerdown=()=>tap(true);$('.other',el).onpointerdown=()=>tap(false);el.addEventListener('click',e=>{if(e.detail==0){if(e.target.matches('.one'))tap(true);if(e.target.matches('.other'))tap(false)}});$('.again',el).onclick=start;start()}
const ACT={...G.act,...VIOLIN.act,ear,echo,sprint,dice,foot};
addEventListener('hush',()=>hush());

/* ---------- The list ---------- */
const list=$('#posts'),post=$('#post'),studio=$('#skills'),top=$('.top .title'),PER=10;let topic='All',page=1;   // PER: how many posts on a page
const link=(t,n)=>'#'+t.toLowerCase()+(n>1?'-'+n:'');
const picture=(p,cls='')=>`<svg class="${cls}" viewBox="0 0 360 220" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${p.pic()}</svg>`;
const all=()=>{const L=POSTS.filter(p=>topic=='All'||p.topic==topic),N=Math.max(1,Math.ceil(L.length/PER));page=Math.min(Math.max(1,page),N);const from=(page-1)*PER,now=L.slice(from,from+PER);list.innerHTML=`<nav class="topics" aria-label="Topics">${['All',...TOPICS].map(t=>`<a href="${link(t,1)}" ${t==topic?'aria-current="true"':''}>${t} <small>${t=='All'?POSTS.length:POSTS.filter(p=>p.topic==t).length}</small></a>`).join('')}</nav>
  <div class="wall">${now.map((p,i)=>`<a href="#${p.id}" class="${!i&&now.length%3==1?'first':''}">${picture(p)}<div><small>${p.topic} · ${p.level}${done[p.id]?' <b>✓ Practised</b>':''}</small><h2>${p.t}</h2><p>${p.d}</p></div></a>`).join('')}</div>${N>1?`<nav class="pager" aria-label="Pages"><p>Posts ${from+1} to ${from+now.length} of ${L.length}</p><div>${page>1?`<a href="${link(topic,page-1)}" rel="prev">Previous</a>`:''}${Array.from({length:N},(_,i)=>`<a class="num" href="${link(topic,i+1)}" aria-label="Page ${i+1}" ${i+1==page?'aria-current="page"':''}>${i+1}</a>`).join('')}${page<N?`<a href="${link(topic,page+1)}" rel="next">Next</a>`:''}</div></nav>`:''}`};

/* ---------- One post ---------- */
let tunes=[];
const open=p=>{const i=POSTS.indexOf(p);let acts=0,plays=0;const songs=[];tunes=songs;
  const items=(tag,l)=>l?`<${tag}>${l.map(x=>`<li>${x}</li>`).join('')}</${tag}>`:'';
  $('.head',post).innerHTML=`<a class="back" href="${link(topic,page)}">Back to the posts</a><div class="cover"><div><p class="kindof">${p.topic} · ${p.level} <span id="state">${done[p.id]?'✓ Practised':''}</span></p><h1 tabindex="-1">${p.t}</h1><p class="lead">${p.lead}</p></div>${picture(p)}</div>`;
  $('.body',post).innerHTML=p.parts.map(s=>s.act?`<div class="sheet game" data-act="${acts++}"></div>`:`<section class="${s.play?'both':''}"><div class="text"><h2>${s.h}</h2>${s.ol&&s.p&&s.ol.length>3?'':(s.p||[]).map(x=>`<p>${x}</p>`).join('')}${items('ul',s.ul)}${items('ol',s.ol)}${s.ol&&s.p&&s.ol.length>3?s.p.map(x=>`<p>${x}</p>`).join(''):''}</div>${s.tunes?`<div class="tunes">${s.tunes.map(([n,d,seq,o])=>`<button data-tune="${songs.push({time:[4,4],bpm:84,kind:'piano',seq,...o})-1}"><b>${n}</b><span>${d}</span></button>`).join('')}</div>`:''}${s.play?`<div class="sheet game player" data-play="${plays++}"></div>`:''}</section>`).join('');
  const A=p.parts.filter(s=>s.act),Q=p.parts.filter(s=>s.play);left=new Set(A.keys());
  Q.forEach((s,k)=>player($(`[data-play="${k}"]`,post),s.play,`p${k}`));
  A.forEach((s,k)=>{const el=$(`[data-act="${k}"]`,post);ACT[s.act[0]](el,s.act[1],()=>{left.delete(k);if(!left.size)finish(p.id)});const h=()=>el.halt?.();h.el=el;halts.push(h)});
  const n=POSTS[(i+1)%POSTS.length];$('.more',post).innerHTML=`<a href="#${n.id}">${picture(n)}<div><small>Next post</small><h2>${n.t}</h2><p>${n.d}</p></div></a>`};
post.addEventListener('click',e=>{const b=e.target.closest('[data-tune]');if(!b)return;hush();b.classList.add('now');G.playIt(tunes[b.dataset.tune],null,()=>b.classList.remove('now'))});
// a game that makes a sound silences the players and the other games first
post.addEventListener('click',e=>{const b=e.target.closest('[data-act] .hear,[data-act] .go,[data-act] .next');if(b&&!b.closest('.player'))halts.filter(f=>f.player||!f.el.contains(b)).forEach(f=>f())},true);

const show=first=>{hush();halts=[];G.redraws.length=0;const h=location.hash.slice(1),p=/^[1-6]$/.test(h)?POSTS.find(p=>p.studio):POSTS.find(p=>p.id==h);
  list.hidden=!!p;post.hidden=!p;studio.hidden=!p?.studio;top.hidden=!!p;if(!p){const [,t,n]=h.match(/^([a-z]+)(?:-(\d+))?$/)||[];topic=TOPICS.find(x=>x.toLowerCase()==t)||'All';page=+n||1}document.title=p?p.t:'Skills for piano and violin'+(page>1?', page '+page:'');
  if(p)open(p);else{$('.body',post).innerHTML='';all()}
  if(!first){scrollTo({top:0,behavior:'instant'});(p?$('h1',post):$('h1',top)).focus({preventScroll:true})}};
addEventListener('hashchange',()=>show());
for(const t of ['keydown','keyup'])addEventListener(t,e=>{if(post.hidden||e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.key==' '&&!e.target.closest('input'))$$('[data-act]',post).forEach(el=>el.spaceKey?.(e));
  if(t=='keydown'&&!e.repeat&&/^[a-g]$/i.test(e.key))$$('[data-act]',post).forEach(el=>el.letterKey?.(e.key.toUpperCase()))});
let width=0;const sizer=new ResizeObserver(()=>{if(post.clientWidth!=width){width=post.clientWidth;G.redraws.forEach(f=>f())}});sizer.observe(post);
document.fonts?.ready.then(()=>G.redraws.forEach(f=>f()));
show(true);
}
