{
const {$,$$,store,LET,SEMI,nameOf,parseSeq,FING,OPEN,audio,tone,tick,engrave,pianoHTML,violinHTML,out}=M;
const {INK,rnd,midiOf,wc,limb,press,sel,pips,tally,onShow,onHide,finish}=C;

/* ---------- The cat on the keys ---------- */
{ const w=64,N=14,m=i=>60+12*Math.floor(i/7)+SEMI[i%7],K=[...Array(N).keys()];
  const key=(i,b,n)=>`<g role="button" tabindex="0" data-m="${n}" data-x="${b?i*w+w+2:i*w+w/2+2}" data-y="${b?176:262}" aria-label="${nameOf(n)}">`+(b?`<path class="hit" d="M${i*w+w-16},90h36v112h-36z"/>`:`<path class="key" d="M${i*w+4},90h${w-4}V282q0,8 -8,8H${i*w+12}q-8,0 -8,-8Z" fill="#fff" fill-opacity=".85" stroke="${INK}" stroke-width="1.5"/>`)+`</g>`;
  $('#cat').innerHTML=wc(`<path fill="#8fa9d0" d="M-6,78H906V300H-6Z"/>`)+K.map(i=>key(i,0,m(i))).join('')
   +wc(K.filter(i=>[0,1,3,4,5].includes(i%7)).map(i=>`<path fill="url(#case)" d="M${i*w+w-16},84h36v118h-36z"/>`).join(''))+K.filter(i=>[0,1,3,4,5].includes(i%7)).map(i=>key(i,1,m(i)+1)).join('')
   +`<g id="puss" pointer-events="none"><path fill="#e6cfa6" d="M-46,-41C-47,-61 -23,-64 4,-60C21,-59 37,-66 44,-53C47,-37 32,-28 6,-30C-16,-28 -43,-25 -46,-41Z"/>${wc(`<path d="M-44,-44C-78,-50 -84,-84 -62,-98" fill="none" stroke="#d9873c" stroke-width="10" stroke-linecap="round"/>`+limb([[-36,-34],[-42,-4]],12,'#b8642a')+limb([[-24,-34],[-20,-4]],12,'#d9873c')+limb([[24,-34],[18,-4]],12,'#b8642a')+limb([[34,-38],[42,-6]],12,'#d9873c')
     +`<path fill="#d9873c" d="M-50,-40C-52,-66 -24,-68 4,-64C22,-62 40,-72 48,-54C52,-34 34,-24 6,-26C-16,-24 -46,-20 -50,-40Z"/><path fill="#d9873c" d="M32,-76L34,-102L48,-92H62L76,-102L78,-76C80,-54 34,-50 32,-76Z"/><path fill="#27406e" d="M36,-60C46,-52 60,-52 70,-58L70,-51C58,-45 46,-45 36,-52Z"/>`)}<path fill="#e6cfa6" filter="url(#soft)" d="M-40,-54C-22,-64 8,-60 22,-58C6,-50 -22,-50 -40,-54Z"/><path fill="#e6cfa6" d="M-37,-54.5C-20,-61 6,-59 18,-57.5C4,-52 -20,-52 -37,-54.5Z"/><circle cx="48" cy="-76" r="4" fill="#1d2147"/><circle cx="65" cy="-76" r="4" fill="#1d2147"/><path d="M55,-67h6l-3,4z" fill="#8c1f45"/></g>`;
  const sit=g=>{$('#puss').setAttribute('transform',`translate(${Math.max(60,Math.min(820,+g.dataset.x))} ${g.dataset.y})`);$$('#cat .key').forEach(k=>k.setAttribute('fill','#fff'));$('.key',g)?.setAttribute('fill','#f3b9bd')};
  $$('#cat [data-m]').forEach(g=>press(g,()=>{sit(g);tone(+g.dataset.m,0,.9,.8,'piano')}));sit($$('#cat [data-m]')[8]);
}

/* ---------- Sitting at the piano: a jointed figure ---------- */
{ const joint=C.joint;
  const KEY=[430,256];
  $('#sitter').innerHTML=`<g filter="url(#loose)"><ellipse cx="350" cy="230" rx="200" ry="130" fill="#b5d9d8" opacity=".6"/></g>`
   +wc(`<ellipse cx="360" cy="432" rx="280" ry="12" fill="#8fa9c4"/><path fill="url(#lid)" d="M470,120H640V250H470Z"/><path fill="url(#case)" d="M400,268H650V312H414L400,296ZM470,240H650V270H470ZM600,310h30v118h-30zM420,310h20l-5,118h-11z"/><path fill="#d98a35" d="M404,418h34v7h-34z"/><path fill="#f6f2ea" stroke="${INK}" d="M476,172L528,166L532,236L480,240Z"/>`)
   +`<path fill="#fdfcf8" stroke="${INK}" stroke-width="1.5" d="M396,260H470V270H396Z"/><path stroke="${INK}" stroke-width="1.5" opacity=".6" d="M484,186l40,-4M485,198l40,-4M486,210l40,-4M487,222l40,-4"/><g id="body"></g>`;
  const draw=()=>{const v=id=>+$('#'+id).value/100,seat=355-80*v('seat'),x=235+105*v('dist'),a=(-22+52*v('lean'))*Math.PI/180;
    const hip=[x,seat-12],at=d=>[hip[0]+Math.sin(a)*d,hip[1]-Math.cos(a)*d],sh=at(118),neck=at(135),hd=at(170);
    const arm=joint([sh[0],sh[1]+6],[KEY[0]-14,KEY[1]-4],80,104,1),leg=joint(hip,[398,418],108,112,-1),h=arm.end,f=leg.end;
    $('#body').innerHTML=wc(`<path fill="#7d2c22" d="M${x-62},${seat+6}h104v14h-104zM${x-54},${seat+18}h12L${x-46},430h-10zM${x+24},${seat+18}h12L${x+38},430h-10z"/>`+
      limb([hip,leg.j,f],25,'#5f6d8f')+limb([[f[0]-8,f[1]+5],[f[0]+16,f[1]+6]],13,'#231a35')+
      limb([hip,at(60),sh],50,'#b23b5c')+limb([neck,at(150)],19,'#e8b08c')+
      `<g transform="translate(${hd}) rotate(${a*180/Math.PI})"><path fill="#eebc9a" d="M-20,-20C-10,-34 22,-32 25,-10L33,3L25,6C25,22 10,27 -4,23C-22,18 -28,-4 -20,-20Z"/><path fill="#5a2f26" d="M24,-16C10,-14 2,-8 -2,6C-6,18 -20,20 -26,8C-36,-14 -18,-40 6,-37C18,-36 26,-28 24,-16Z"/><circle cx="-30" cy="-10" r="13" fill="#5a2f26"/></g>`+
      limb([[sh[0],sh[1]+6],arm.j],23,'#8c1f45')+limb([arm.j,[(arm.j[0]+h[0]*3)/4,(arm.j[1]+h[1]*3)/4]],18,'#a32a52')+limb([[(arm.j[0]+h[0]*3)/4,(arm.j[1]+h[1]*3)/4],h],11,'#eebc9a')+
      limb([h,[h[0]+12,h[1]-4],[h[0]+17,h[1]+5]],8,'#eebc9a'))+`<circle cx="${hd[0]+17}" cy="${hd[1]-3}" r="2.2" fill="${INK}"/>`;
    const dy=arm.j[1]-h[1],ahead=arm.j[0]-sh[0],deg=a*180/Math.PI,far=Math.hypot(h[0]-KEY[0]+14,h[1]-KEY[1]+4)>3;
    const C=[[Math.abs(dy)<=13,dy>13?'The elbow is below the keys. Raise the bench.':dy<-13?'The elbow is above the keys. Lower the bench.':'Forearms are level with the keys.'],
      [!far&&ahead>8&&ahead<52,far||ahead>=52?'The arms are stretching. Move the bench closer.':ahead<=8?'The elbows are squeezed back. Move the bench away.':'Elbows rest just in front of the body.'],
      [deg>=-4&&deg<=9,deg>9?'The back is leaning into the keys. Sit up.':deg<-4?'The body is falling backwards. Come forward.':'The back is tall and relaxed.']];
    $('#sitchecks').innerHTML=C.map(([ok,t])=>`<li class="${ok?'ok':''}"><i></i>${t}</li>`).join('');
    if(C.every(c=>c[0])){$('#sitchecks').innerHTML+='<li class="ok"><i></i><b>Bravo! Ready to play.</b></li>';finish('piano-position')}};
  for(const id of ['seat','dist','lean'])$('#'+id).oninput=draw;draw();
}

/* ---------- Finger numbers and finding notes ---------- */
C.fingerGame('piano');
{ const w=78;$('#octave').innerHTML=wc(`<path fill="#f3b9bd" d="M4,10H${3*w+4}V262H4Z"/><path fill="#a9d3d6" d="M${3*w+8},10H${7*w+8}V262H${3*w+8}Z"/>`)
   +[0,1,2,3,4,5,6].map(i=>`<rect x="${i*w+8}" y="34" width="${w-4}" height="214" rx="5" fill="#fff" fill-opacity=".78" stroke="${INK}" stroke-width="1.5"/><text x="${i*w+w/2+6}" y="230" font-size="34" text-anchor="middle" fill="${i==0||i==3?'#b02f55':INK}" style="font-family:var(--display)">${'CDEFGAB'[i]}</text>`).join('')
   +wc([1,2,4,5,6].map(i=>`<path fill="url(#case)" d="M${i*w-17},30h46v128h-46z"/>`).join(''))+`<text x="${1.5*w+4}" y="288" font-size="21" text-anchor="middle" fill="${INK}">Two black keys</text><text x="${5*w+8}" y="288" font-size="21" text-anchor="middle" fill="${INK}">Three black keys</text>`;
  C.noteHunt('piano');
}

/* ---------- The shape of the hand, seen from the thumb side ---------- */
{ const TIP=[452,250],SKIN=['#efbb98','#e3a883','#d99a75'],mix=(a,b,c,v)=>v<.5?a+(b-a)*v*2:b+(c-b)*(v-.5)*2,rad=d=>d*Math.PI/180;
  $('#curve').innerHTML=`<g filter="url(#loose)"><ellipse cx="330" cy="190" rx="230" ry="110" fill="#b5d9d8" opacity=".6"/></g>`+wc(`<path fill="url(#case)" d="M560,120H660V330H560Z"/><path fill="#141838" d="M330,292H600V330H330Z"/>`)
    +`<path fill="#fdfcf8" stroke="${INK}" stroke-width="1.5" d="M330,256H572V292H338Q330,292 330,282Z"/><path fill="${INK}" d="M486,238H572V256H480Z"/><g id="thehand"></g>`;
  const draw=()=>{const c=$('#bend').value/100,w=$('#wrist').value/100,A=[mix(8,14,-6,c),mix(10,52,98,c),mix(12,78,146,c)].map(rad),LN=[58,37,27];
    const finger=(dx,dy,k)=>{let p=[TIP[0]+dx,TIP[1]+dy];const o=[p];for(const i of [2,1,0]){p=[p[0]-LN[i]*k*Math.cos(A[i]),p[1]-LN[i]*k*Math.sin(A[i])];o.unshift(p)}return o};
    const F=finger(0,0,1),K=F[0],wy=278-w*165,dy=Math.max(-92,Math.min(92,wy-K[1])),W=[K[0]-Math.sqrt(104*104-dy*dy),K[1]+dy],E=[W[0]-190,218],ok1=c>=.36&&c<=.64,ok2=w>=.4&&w<=.62;
    const th=[[W[0]+30,W[1]+12],[W[0]+66,Math.min(236,W[1]+34)],[W[0]+104,247]];
    $('#thehand').innerHTML=(ok1&&ok2?`<circle cx="${(K[0]+TIP[0])/2-34}" cy="${(K[1]+252)/2+10}" r="25" fill="#e79a45" opacity=".55"/>`:'')+wc(limb(finger(20,0,.86),17,SKIN[2])+limb(finger(12,0,.95),19,SKIN[1])+limb([E,W],46,'#a32a52')+limb([[W[0]-34,W[1]+(E[1]-W[1])*.18],W],33,SKIN[0])+limb([W,K],42,SKIN[0])+limb(F,21,SKIN[0])+limb(th,19,SKIN[1]))
      +`<circle cx="${K[0]}" cy="${K[1]-13}" r="4" fill="#b02f55"/><circle cx="${W[0]}" cy="${W[1]-15}" r="4" fill="#b02f55"/><text x="${K[0]}" y="${K[1]-28}" font-size="19" text-anchor="middle" fill="${INK}">knuckle</text><text x="${W[0]-6}" y="${W[1]-30}" font-size="19" text-anchor="middle" fill="${INK}">wrist</text>`;
    C.checks($('#handchecks'),[[ok1,c<.36?'The fingers are flat, so they slap the keys. Curve them.':c>.64?'The fingers are curled like claws. Your nails would click. Open them a little.':'The fingers curve, and the pads of the fingertips touch the keys.'],[ok2,w<.4?'The wrist is hanging below the keys. Let it float up.':w>.62?'The wrist is arched too high. Let it sink.':'The wrist floats, level with the back of the hand.'],...(ok1&&ok2?[[1,'<b>Bravo! There is room for a small orange under your palm.</b>']]:[])]);
    if(ok1&&ok2)finish('piano-hands')};
  $('#bend').oninput=$('#wrist').oninput=draw;draw()}

/* ---------- A row of keys that can be held down ----------
   on(m, loudness) starts a note and returns nothing; off(m) ends it. */
const holdable=(box,on,off)=>{const P=new Map,go=(id,b,v)=>{end(id);P.set(id,b);b.classList.add('on');on(+b.dataset.m,v)},end=id=>{const b=P.get(id);if(!b)return;P.delete(id);if([...P.values()].includes(b))return;b.classList.remove('on');off(+b.dataset.m)};
  box.addEventListener('pointerdown',e=>{const b=e.target.closest('[data-m]');if(!b||e.button)return;const r=b.getBoundingClientRect();go('p'+e.pointerId,b,Math.max(.2,Math.min(1,(e.clientY-r.top)/r.height)))});
  for(const t of ['pointerup','pointercancel'])addEventListener(t,e=>end('p'+e.pointerId));
  box.addEventListener('click',e=>{const b=e.target.closest('[data-m]');if(b&&e.detail==0){go('k',b,.8);setTimeout(()=>end('k'),450)}});
  const PC='awsedftgyhujk',awake=e=>box.offsetParent&&!e.ctrlKey&&!e.metaKey&&!e.altKey;
  addEventListener('keydown',e=>{const i=PC.indexOf(e.key.toLowerCase());if(!awake(e)||e.repeat||e.key.length>1||i<0||e.target.tagName=='SELECT')return;const b=$(`[data-m="${60+i}"]`,box);if(b)go(e.code,b,.8)});
  addEventListener('keyup',e=>end(e.code));const all=()=>[...P.keys()].forEach(end);addEventListener('blur',all);onHide.push(all)};

/* ---------- Pedals: strings, dampers and three pedals ---------- */
{ const WH=[60,62,64,65,67,69,71,72],X=m=>{const i=WH.indexOf(m);return i>=0?60+i*64:60+WH.findIndex(w=>w>m)*64-32},ALL=Array.from({length:13},(_,i)=>60+i),box=$('#pedalkeys'),PN=[['soft','Left pedal'],['mid','Middle pedal'],['right','Right pedal']];
  const held=new Set,kept=new Set,ring=new Map,P={soft:false,mid:false,right:false},did=new Set;
  $('#pedals').innerHTML=wc(`<path fill="#d98a35" opacity=".35" d="M14,30H556V152H14Z"/><path fill="url(#case)" d="M150,196H420V222H150Z"/>`)+ALL.map(m=>`<path data-s="${m}" fill="none" stroke="#8a6a2c" stroke-width="${3.4-(m-60)*.12}"/>`).join('')+ALL.map(m=>`<g data-d="${m}"><path fill="#b02f55" d="M${X(m)-12},54h24v9h-24z"/><path fill="${INK}" d="M${X(m)-12},36h24v18h-24z"/></g>`).join('')
    +PN.map(([k,n],i)=>`<g role="button" tabindex="0" data-pedal="${k}" aria-label="${n}" aria-pressed="false"><path class="hit" d="M${165+i*85},205h70v105h-70z"/><g class="foot"><path fill="url(#varnish)" d="M${192+i*85},214h16v26c0,14 12,20 12,38c0,16 -40,16 -40,0c0,-18 12,-24 12,-38z"/><path fill="#ffe9b8" opacity=".6" d="M${190+i*85},262q-4,12 2,20l5,-2q-4,-8 -2,-18z"/></g><text x="${200+i*85}" y="322" font-size="19" text-anchor="middle" fill="${INK}">${['Soft','Middle','Sustain'][i]}</text></g>`).join('');
  const TASKS=[['a','Play a key and let go. The sound stops at once.'],['b','Press the right pedal, then play a key and let go. It keeps ringing.'],['c','Leave the pedal down and play three more keys. The notes melt together.'],['d','Lift the right pedal. Every damper falls and the room goes quiet.'],['e','Press the left pedal and play. The sound is softer.']];
  const task=k=>{if(did.has(k))return;did.add(k);list();if(did.size==TASKS.length)finish('piano-pedals')},list=()=>C.checks($('#pedalchecks'),[...TASKS.map(([k,t])=>[did.has(k),t]),...(did.size==TASKS.length?[[1,'<b>Bravo! You know what your feet are for.</b>']]:[])]);
  const free=m=>P.right||held.has(m)||kept.has(m),draw=()=>{for(const m of ALL){const x=X(m),on=ring.has(m);$(`[data-s="${m}"]`).setAttribute('d',on?`M${x},22Q${x-9},90 ${x},158Q${x+9},90 ${x},22`:`M${x},22V158`);$(`[data-s="${m}"]`).setAttribute('stroke',on?'#c92f5d':'#8a6a2c');$(`[data-d="${m}"]`).setAttribute('transform',free(m)?'translate(0 -22)':'translate(0 14)')}
    $$('[data-pedal]').forEach(g=>{g.setAttribute('aria-pressed',P[g.dataset.pedal]);$('.foot',g).setAttribute('transform',P[g.dataset.pedal]?'translate(0 11)':'')})};
  const hush=()=>{for(const [m,r] of ring)if(!free(m)){r.v.stop();clearTimeout(r.t);ring.delete(m)}draw()};
  const say=t=>$('#pedalsay').textContent=t;
  box.innerHTML=pianoHTML(60,72);$('.keys',box).style.minWidth='0';
  holdable(box,m=>{held.add(m);const o=ring.get(m);if(o){o.v.stop();clearTimeout(o.t)}ring.set(m,{v:M.voice(m,'piano',P.soft?.32:.85),t:setTimeout(()=>{ring.delete(m);draw()},4600)});draw();if(P.right&&ring.size>=3)task('c');if(P.soft)task('e');say(P.right?'All the dampers are up, so this string rings on, and its neighbours hum along.':P.soft?'Softer and a little darker.':'One damper lifts for this key only.')},
    m=>{held.delete(m);if(P.right&&ring.has(m))task('b');else if(!kept.has(m)){task('a');say('The damper dropped back onto the string and stopped it.')}hush()});
  const push=(k,v)=>{if(P[k]==v)return;P[k]=v;kept.clear();if(k=='mid'){if(v)held.forEach(m=>kept.add(m));say(v?kept.size?'Only the keys you were holding stay open. New notes stop as usual.':'The middle pedal catches only the keys you are holding when you press it. Hold a letter key such as A on your computer, then press it again.':'The middle pedal is up.')}
    if(k=='right'){if(!v&&[...ring.keys()].some(m=>!held.has(m)))task('d');say(v?'All the dampers have lifted off the strings.':'The dampers are back on the strings.')}if(k=='soft')say(v?'The hammers now strike more gently. Play a key.':'The left pedal is up.');hush()};
  $$('[data-pedal]').forEach(g=>press(g,()=>push(g.dataset.pedal,!P[g.dataset.pedal])));
  const space=(e,v)=>{if(e.code!='Space'||!box.offsetParent||e.target.closest?.('button,[role=button],input,select,a'))return;e.preventDefault();if(!e.repeat)push('right',v)};addEventListener('keydown',e=>space(e,true));addEventListener('keyup',e=>space(e,false));
  onHide.push(()=>{for(const k in P)P[k]=false;kept.clear();held.clear();hush()});list();draw();
  $$('[data-join]').forEach(b=>b.onclick=()=>{const c=audio(),t=c.currentTime+.05,how=b.dataset.join;[[48,60,64,67],[53,60,65,69],[43,59,62,67],[48,60,64,67]].forEach((ch,i)=>ch.forEach(m=>tone(m,t+i*.95,how=='dry'?.5:how=='clean'?.97:3.9-i*.95,.5,'piano')))})}

/* ---------- A digital piano with working buttons ---------- */
{ const box=$('#panelkeys'),VOICES=[['Piano','piano'],['Electric piano','electric'],['Organ','organ'],['Strings','violin']],B={
   power:['Power','Turns the instrument on. Turn the volume down first, so that nothing pops in your ears.'],
   phones:['Headphones','A socket, usually under the keys or at the back. Plug in, and the speakers go silent. Only you can hear yourself.'],
   voice:['Voice','Also called Tone or Sound. It changes the instrument you hear. Practise with the piano voice, and play with the others for fun.'],
   touch:['Touch','Decides how strongly the sound answers your fingers. Keep it on. Without it, every note is equally loud. Here, tap low on a key for loud and high on it for soft.'],
   dual:['Layer','Also called Dual. Two voices sound together on every key, such as piano with strings.'],
   split:['Split','Cuts the keyboard in two. Here the left side becomes a bass, and the right side keeps your voice.'],
   down:['Transpose −','Moves everything down a half step. Your fingers stay on the same keys, but the music sounds lower. Handy for singers.'],
   up:['Transpose +','Moves everything up a half step, while you play the same keys. Set it back to 0 when you finish.'],
   octave:['Octave','Shifts the keys by eight notes. Small keyboards need it to reach very high and very low music.'],
   metro:['Metronome','A steady click to practise with. Begin slowly, and only speed up when it feels easy.'],
   rhythm:['Rhythm','Also called Style. Plays a drum pattern, and on many keyboards a whole band that follows your left-hand chords.'],
   rec:['Record','Press it, play something, and press it again. Listening back shows you what your ears miss while you are busy playing.'],
   play:['Play','Plays back what you recorded.']};
  const S={power:false,phones:false,voice:0,touch:true,dual:false,split:false,tr:0,oct:0,metro:false,rhythm:false,rec:false,play:false},live=new Map;let tape=[],t0=0,timers=[],clock,beat=0,quiz=-1,res=[],missed=false;
  $('#panel').innerHTML=`<div class="lcd" id="lcd" aria-live="polite"></div><div class="knobs">${Object.entries(B).map(([k,[n]])=>`<button data-b="${k}"><i></i>${n}</button>`).join('')}</div><div class="dials"><label>Volume <input type="range" id="pvol" min="0" max="100" value="70"></label><label>Tempo <input type="range" id="ptempo" min="50" max="160" value="90"></label></div>`;box.innerHTML=pianoHTML(48,72);
  const lcd=()=>{$('#lcd').textContent=!S.power?'':[VOICES[S.voice][0]+(S.dual?' + Strings':''),S.split?'Split':'',S.tr?`Transpose ${S.tr>0?'+':'−'}${Math.abs(S.tr)}`:'',S.oct?`Octave ${S.oct>0?'+1':'−1'}`:'',S.metro||S.rhythm?`${$('#ptempo').value} BPM`:'',S.touch?'':'Touch off',S.phones?'Headphones':'',S.rec?'Recording':S.play?'Playing':''].filter(Boolean).join('  ·  ');
    const lit={power:S.power,phones:S.phones,voice:S.voice>0,touch:S.touch,dual:S.dual,split:S.split,down:S.tr<0,up:S.tr>0,octave:S.oct!=0,metro:S.metro,rhythm:S.rhythm,rec:S.rec,play:S.play};$$('#panel [data-b]').forEach(b=>b.classList.toggle('lit',S.power&&!!lit[b.dataset.b]));$('#panel').classList.toggle('off',!S.power)};
  const V=()=>$('#pvol').value/70,kill=m=>{live.get(m)?.forEach(v=>v.stop());live.delete(m)};
  const sound=(m,v)=>{kill(m);const base=m+S.tr+12*S.oct,vol=(S.touch?.15+v*.95:.8)*V(),L=[];if(S.split&&m<60)L.push(M.voice(base-12,'electric',vol*1.3));else{L.push(M.voice(base,VOICES[S.voice][1],vol*(VOICES[S.voice][1]=='violin'?.6:1)));if(S.dual)L.push(M.voice(base,'violin',vol*.35))}live.set(m,L)};
  holdable(box,(m,v)=>{if(!S.power){$('#paneltip').textContent='Nothing happens. Turn it on first.';return}sound(m,v);if(S.rec)tape.push([performance.now()/1000-t0,m,v])},m=>{kill(m);if(S.rec)tape.push([performance.now()/1000-t0,m,0])});
  const hit=(f,d,v,noise)=>{const c=audio(),t=c.currentTime,g=c.createGain();g.gain.setValueAtTime(v*V(),t);g.gain.exponentialRampToValueAtTime(.001,t+d);g.connect(out());if(noise){const b=c.createBuffer(1,c.sampleRate*d,c.sampleRate),x=b.getChannelData(0);for(let i=0;i<x.length;i++)x[i]=Math.random()*2-1;const n=c.createBufferSource(),h=c.createBiquadFilter();h.type='highpass';h.frequency.value=f;n.buffer=b;n.connect(h).connect(g);n.start()}else{const o=c.createOscillator();o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(45,t+d);o.connect(g);o.start();o.stop(t+d)}};
  const pulse=()=>{clearTimeout(clock);if(!S.power||!(S.metro||S.rhythm))return;const i=beat++%8;if(S.metro&&i%2==0)tick(0,i==0);if(S.rhythm){hit(7000,.05,.12,1);if(i==0||i==4||i==5)hit(130,.22,.6);if(i==2||i==6)hit(1800,.16,.28,1)}clock=setTimeout(pulse,30000/$('#ptempo').value)};
  const halt=()=>{timers.forEach(clearTimeout);timers=[];S.play=false;[...live.keys()].forEach(kill)};
  const QUIZ=[['It is late, and your family is asleep.','phones'],['A singer finds the song a little too high.','down'],['You keep speeding up without noticing.','metro'],['Every note comes out equally loud, however gently you press.','touch'],['You want strings under your piano sound on every key.','dual'],['You want a bass for the left hand and a piano for the right.','split'],['You want to hear your own playing as a listener would.','rec'],['You want the sound of a church organ.','voice']];
  const ask=()=>{missed=false;$('#paneltip').textContent=`${QUIZ[quiz][0]} Which button helps?`};
  const act={power(){S.power=!S.power;if(!S.power){halt();S.rec=S.metro=S.rhythm=false}},phones(){S.phones=!S.phones},voice(){S.voice=(S.voice+1)%4},touch(){S.touch=!S.touch},dual(){S.dual=!S.dual},split(){S.split=!S.split},down(){S.tr=Math.max(-6,S.tr-1)},up(){S.tr=Math.min(6,S.tr+1)},octave(){S.oct=S.oct==1?-1:S.oct+1},metro(){S.metro=!S.metro;beat=0;pulse()},rhythm(){S.rhythm=!S.rhythm;beat=0;pulse()},
    rec(){halt();S.rec=!S.rec;if(S.rec){tape=[];t0=performance.now()/1000}},play(){const was=S.play;halt();S.rec=false;if(was||!tape.length)return;S.play=true;const s=tape[0][0];tape.forEach(([t,m,v])=>timers.push(setTimeout(()=>{const b=$(`[data-m="${m}"]`,box);v?sound(m,v):kill(m);b.classList.toggle('on',!!v)},(t-s)*1000)));timers.push(setTimeout(()=>{halt();lcd()},(tape.at(-1)[0]-s)*1000+400))}};
  $('#panel').onclick=e=>{const b=e.target.closest('[data-b]');if(!b)return;const k=b.dataset.b;if(quiz>=0){if(quiz>=QUIZ.length)return;if(k==QUIZ[quiz][1]){res.push(!missed);pips($('#panelpips'),QUIZ.length,res);quiz++;if(quiz==QUIZ.length){$('#paneltip').textContent=`Bravo! ${tally(res)}.`;finish('piano-buttons');quiz=-1;$('#panelquiz').textContent='Test yourself again'}else ask()}else{missed=true;$('#paneltip').textContent=`${B[k][0]}: ${B[k][1].split('. ')[0].replace(/\.$/,'')}. Try another. ${QUIZ[quiz][0]}`}return}
    if(!S.power&&k!='power'){$('#paneltip').innerHTML=`<b>${B[k][0]}.</b> ${B[k][1]} <i>Turn the power on to try it.</i>`;return}act[k]();$('#paneltip').innerHTML=`<b>${B[k][0]}.</b> ${k=='play'&&!tape.length?'There is nothing to play yet. Press Record, play a few notes, and press Record again.':B[k][1]}`;lcd()};
  $('#ptempo').oninput=lcd;$('#panelquiz').onclick=e=>{if(quiz>=0){quiz=-1;e.target.textContent='Test yourself';$('#panelpips').innerHTML='';$('#paneltip').textContent='Press any button to learn what it does.';return}quiz=0;res=[];pips($('#panelpips'),QUIZ.length,res);e.target.textContent='Stop the test';ask()};
  onHide.push(()=>{halt();S.metro=S.rhythm=S.rec=false;clearTimeout(clock);lcd()});lcd()}

C.start([['piano-position','Sitting at the piano','Posture'],['piano-hands','The shape of your hand','Curved fingers, level wrist'],['piano-fingers','Finger numbers','Both hands'],['piano-keys','Finding notes on the keys','Black-key landmarks'],['piano-pedals','What the pedals do','Sustain, soft and middle'],['piano-buttons','Buttons on a digital piano','Try a working panel']]);
}
