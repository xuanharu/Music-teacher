{
const {$,$$,store,LET,SEMI,nameOf,parseNote,parseSeq,violinAt,FING,OPEN,audio,tone,tick,glyph,engrave,pianoHTML,violinHTML}=M;

/* ---------- Studio: list, sheet music, playback and practice ---------- */
let inst='piano',active;const all={};
function studio(id,pianoOnly){
  const el=$(`#${id} .studio`),items=LESSONS[id],me={id};let it,timer,mode='',at=0,left=[];
  el.innerHTML=`<div class="list">${items.map((x,i)=>`<button data-n="${i}"><b>${x.t}</b>${x.d}</button>`).join('')}</div>
   <div class="sheet"><h3></h3><p class="say"></p><svg class="score" role="img"></svg>
   <div class="bar"><button class="listen">Listen</button><button class="alt try">Play it yourself</button>
   ${pianoOnly?'':'<div class="inst" role="group" aria-label="Instrument"><button data-inst="piano">Piano</button><button data-inst="violin">Violin</button></div>'}
   <label>Tempo <input type="range" id="${id}-tempo" min="40" max="140"><output></output></label>
   <label><input type="checkbox" id="${id}-click"> Metronome</label></div>
   <p class="out" aria-live="polite"></p><div class="scroll"></div></div>`;
  const svg=$('.score',el),out=$('.out',el),tempo=$('input[type=range]',el),click=$('input[type=checkbox]',el),box=$('.scroll',el);
  const kind=()=>pianoOnly?'piano':inst;
  const label=n=>{if(!n.ps.length||it.quiet)return'';if(n.f)return n.f;if(n.ps.length>1)return'';
    if(kind()=='violin'){const v=violinAt(n.ps[0].m);return v?v.s+(v.k?FING[v.k].at(-1)+(/low/.test(FING[v.k])?'↓':/high/.test(FING[v.k])?'↑':''):'0'):''}return n.ps[0].name};
  const idle=()=>out.textContent=kind()=='violin'?'Under the notes: the string, then the finger (0 means open, ↓ a little lower, ↑ a little higher). Tap the fingerboard to play.':'Tap the keys to play, or use A S D F G H J K on your computer, starting from middle C.';
  const draw=()=>{engrave(svg,it,label);mark()};
  const mark=()=>$$('.n',svg).forEach(g=>{const i=+g.dataset.i;g.classList.toggle('cur',!!mode&&i==at);g.classList.toggle('done',!!mode&&i<at)});
  const hint=(ms,cls,f)=>{$$('.hint,.on',box).forEach(b=>b.classList.remove('hint','on'));$$('.w span,.b span',box).forEach(s=>s.textContent='');
    for(const m of ms){const b=$(`[data-m="${m}"]`,box);if(!b)continue;b.classList.add(cls);if(f&&$('span',b))$('span',b).textContent=f;
      const r=b.offsetLeft-box.offsetLeft;if(r<box.scrollLeft||r+50>box.scrollLeft+box.clientWidth)box.scrollLeft=r-box.clientWidth/2}};
  const btns=()=>{$('.listen',el).textContent=mode=='listen'?'Stop':'Listen';$('.try',el).textContent=mode=='try'?'Stop practising':'Play it yourself'};
  me.stop=()=>{clearTimeout(timer);mode='';hint([]);mark();btns()};
  me.idle=idle;
  me.board=()=>{me.stop();box.innerHTML=kind()=='violin'?violinHTML():pianoHTML();$$('[data-inst]',el).forEach(b=>b.setAttribute('aria-pressed',b.dataset.inst==inst));idle();if(it)draw()};
  me.open=n=>{me.stop();it=items[n];
    if(it.random)it.seq=Array.from({length:8},()=>LET[Math.random()*7|0]+'4').map(s=>(Math.random()<.35&&'CDEFG'.includes(s[0])?s[0]+'5':s)+':1').join(' ');
    it.notes=parseSeq(it.seq);$('h3',el).textContent=it.t;$('.say',el).textContent=it.say;svg.setAttribute('aria-label','Sheet music: '+it.t);
    tempo.value=it.bpm;tempo.oninput();click.checked=!!it.click;$$('.list button',el).forEach((b,i)=>b.setAttribute('aria-pressed',i==n));idle();draw()};
  tempo.oninput=()=>$('output',el).textContent=tempo.value;
  const listen=()=>{quiet();mode='listen';btns();const c=audio();let t=c.currentTime+.12,per=it.time[0]*4/it.time[1],unit=4/it.time[1];
    const go=i=>{if(i==it.notes.length){me.stop();idle();return}
      const n=it.notes[i],spb=60/tempo.value,dur=n.d*spb;at=i;
      n.ps.forEach((p,q)=>tone(p.m,kind()=='violin'&&n.ps.length>1?t+q*.09:t,n.s?dur*.28:it.pedal?dur+.12:dur*.96,n.v/7,kind()));
      if(click.checked)for(let b=Math.ceil((n.pos-(it.up||0))/unit-1e-6)*unit+(it.up||0);b<n.pos+n.d-1e-6;b+=unit){const r=(b-(it.up||0))/per;tick(t+(b-n.pos)*spb,Math.abs(r-Math.round(r))<1e-6)}
      mark();hint(n.ps.map(p=>p.m),'on',n.f);t+=dur;timer=setTimeout(()=>go(i+1),Math.max(0,(t-c.currentTime)*1000-30))};go(0)};
  const ask=()=>{while(it.notes[at]&&!it.notes[at].ps.length)at++;const n=it.notes[at];mark();
    if(!n){me.stop();out.textContent='Bravo! You reached the final bar. Try it again, a little more smoothly.';return}
    left=n.ps.map(p=>p.m);if(it.quiet){hint([]);out.textContent=`Find the red note. ${at+1} of ${it.notes.length}.`}
    else{hint(left,'hint',n.f);const v=kind()=='violin'&&violinAt(left[0]);
      out.textContent='Play '+n.ps.map(p=>p.name).join(', ')+(v&&left.length==1?` on the ${v.s} string, ${v.k?'finger '+FING[v.k]:'open'}`:n.f?` with finger ${n.f}`:'')+'.'}};
  const practise=()=>{quiet();mode='try';at=0;btns();ask()};
  me.press=m=>{active=me;if(mode=='listen')me.stop();tone(m,0,kind()=='violin'?.6:1.1,.9,kind());
    const b=$(`[data-m="${m}"]`,box);if(b){b.classList.add('on');setTimeout(()=>b.classList.remove('on'),220)}
    if(mode!='try'){const v=violinAt(m);out.textContent=`You played ${nameOf(m)}`+(kind()=='violin'&&v?`: ${v.s} string, ${v.k?'finger '+FING[v.k]:'open'}.`:'.');return}
    if(left.includes(m)){left=left.filter(x=>x!=m);b?.classList.remove('hint');if(!left.length){at++;ask()}}
    else out.textContent=`That was ${nameOf(m)}. ${it.quiet?(m<Math.min(...left)?'Look a little higher.':'Look a little lower.'):'Look for the pink one.'}`};
  el.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;active=me;
    if(b.dataset.n){me.open(+b.dataset.n);if(innerWidth<=1000)$('.sheet',el).scrollIntoView()}
    else if(b.matches('.listen'))mode=='listen'?(me.stop(),idle()):listen();
    else if(b.matches('.try'))mode=='try'?(me.stop(),idle()):practise();
    else if(b.dataset.m&&e.detail==0)me.press(+b.dataset.m)});
  box.addEventListener('pointerdown',e=>{const b=e.target.closest('[data-m]');if(b&&e.button==0)me.press(+b.dataset.m)});
  let pw=0;const sizer=new ResizeObserver(()=>{if(svg.clientWidth!=pw){pw=svg.clientWidth;draw()}});
  all[id]=me;me.board();me.open(0);sizer.observe(svg);return me}
const quiet=()=>Object.values(all).forEach(s=>{s.stop();s.idle()});
studio('skills',true);active=all.skills;
const go=()=>{const n=+location.hash.slice(1);if(n>0&&n<=LESSONS.skills.length){all.skills.open(n-1);$('#skills').scrollIntoView()}};addEventListener('hashchange',go);go();
addEventListener('hashchange',()=>{if($('#skills').hidden)quiet()});

const PC='awsedftgyhujkolp;';
addEventListener('keydown',e=>{if($('#skills').hidden||e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;const i=PC.indexOf(e.key.toLowerCase());if(e.key.length==1&&i>=0)active.press(60+i)});
}
