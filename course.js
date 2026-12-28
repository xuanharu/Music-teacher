/* The lesson shell for theory, piano and violin: contents, progress, and the two games each instrument has its own version of. */
const C=(()=>{
const {$,$$,store,LET,SEMI,nameOf,parseSeq,FING,OPEN,audio,tone,tick,engrave,pianoHTML,violinHTML,out}=M;
const INK='#1d2147', rnd=n=>Math.floor(Math.random()*n);
const midiOf=s=>12*(Math.floor(s/7)+1)+SEMI[s%7];
const wc=s=>`<g filter="url(#wc)">${s}</g>`;
const limb=(p,w,c)=>`<path d="M${p.map(q=>q.map(v=>v.toFixed(1)).join()).join('L')}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
// two-bone joint: returns the elbow or knee between a and b
const joint=(a,b,l1,l2,side)=>{let dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy),end=b;if(d>l1+l2-1){const k=(l1+l2-1)/d;end=[a[0]+dx*k,a[1]+dy*k];dx*=k;dy*=k;d=l1+l2-1}
    const m=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-m*m));return {j:[a[0]+dx*m/d-side*dy*h/d,a[1]+dy*m/d+side*dx*h/d],end}};
const checks=(el,L)=>el.innerHTML=L.map(([ok,t])=>`<li class="${ok?'ok':''}"><i></i>${t}</li>`).join('');
const press=(el,f)=>{el.addEventListener('click',f);el.addEventListener('keydown',e=>{if(e.key=='Enter'||e.key==' '){e.preventDefault();f(e)}})};
const sel=(attr,v)=>$$(`[data-${attr}]`).forEach(b=>b.setAttribute('aria-pressed',b.dataset[attr]==v));
const pips=(el,n,r)=>el.innerHTML=Array.from({length:n},(_,i)=>`<i class="${r[i]==null?'':r[i]?'ok':'miss'}"></i>`).join('');
const tally=r=>`${r.filter(Boolean).length} of ${r.length} right first time`;


/* ---------- Lessons and progress ---------- */
let done;try{done=JSON.parse(store.get('theory'))||{}}catch{done={}}
for(const [old,now] of [['fingers',['piano-fingers','violin-fingers']],['finding',['piano-keys','violin-strings']],['rhythm',['note-values']],['scales',['major-scales']],['moods',['triads']]])if(done[old]){now.forEach(k=>done[k]=true);delete done[old]}  // progress from before the pages were split
const onShow={},onHide=[];let L=[],now=0;
const contents=()=>$('.contents').innerHTML=L.map(([id,t,d],i)=>`<a href="#${id}" ${i==now?'aria-current="page"':''}>${t}<small>${done[id]?'✓ Finished':`Lesson ${i+1} · ${d}`}</small></a>`).join('');
const finish=id=>{if(done[id])return;done[id]=true;store.set('theory',JSON.stringify(done));C.refresh()};
const show=scroll=>{const i=L.findIndex(l=>'#'+l[0]==location.hash);now=Math.max(0,i);onHide.forEach(f=>f());
  L.forEach(([id],k)=>$('#'+id).hidden=k!=now);contents();
  $('#prev').hidden=!now;$('#prev').textContent=now?'Back to '+L[now-1][1].toLowerCase():'';
  $('#next').hidden=now==L.length-1;$('#next').textContent=L[now+1]?'Next: '+L[now+1][1].toLowerCase():'';$('#after').hidden=now<L.length-1;
  onShow[L[now][0]]?.();if(scroll&&i>=0)$('#'+L[now][0]).scrollIntoView()};
const start=lessons=>{L=lessons;$('.contents').style.setProperty('--cols',L.length>4?Math.ceil(L.length/2):L.length);
  $('#prev').onclick=()=>location.hash=L[now-1][0];$('#next').onclick=()=>location.hash=L[now+1][0];
  addEventListener('hashchange',()=>show(true));show(true)};

/* ---------- Finger numbers ---------- */
function fingerGame(kind){ const V=kind=='violin',F=[[[-34,84],[-72,54],[-98,16]],[[-36,30],[-46,-70]],[[-12,20],[-15,-94]],[[13,22],[18,-84]],[[36,34],[50,-52]]],W=[27,25,26,25,21],NAMES=['thumb','index finger','middle finger','ring finger','little finger'];
  $('#hands').innerHTML=(V?[['left',-1]]:[['left',-1],['right',1]]).map(([h,s])=>`<g transform="translate(${V?-10:s*118} 18)"><g transform="scale(${s} 1)">${wc(`<path fill="#efbb98" d="M-50,34C-50,14 50,14 50,38C52,70 44,100 34,124H-32C-44,100 -50,70 -50,34Z"/>`+F.map((p,i)=>limb(p,W[i],i%2?'#efbb98':'#eab18c')).join('')+`<path fill="#c98264" opacity=".35" d="M50,38C52,70 44,100 34,124H8C30,96 34,60 26,30Z"/>`)}</g>
    ${F.map((p,i)=>{const e=p.at(-1),b=p[0];return `<g role="button" tabindex="0" data-h="${h}" data-f="${i}" aria-label="${h} ${NAMES[i]}"><path class="hit" d="M${s*b[0]-15},${b[1]}L${s*e[0]-17},${e[1]-14}h34L${s*b[0]+15},${b[1]}Z"/><ellipse cx="${s*(e[0]+(i?0:-3))}" cy="${e[1]-4}" rx="${W[i]*.27}" ry="8" fill="#fbe3d6" transform="rotate(${s*(i?0:-35)} ${s*e[0]} ${e[1]})"/><text x="${s*e[0]}" y="${e[1]+32}" text-anchor="middle" font-size="25" font-weight="600" fill="#8c1f45"></text></g>`}).join('')}
    <text x="0" y="98" text-anchor="middle" font-size="20" fill="${INK}">${h=='left'?'Left':'Right'}</text></g>`).join('');
  const N=8;let q,res,missed,nums=false,ended;
  const label=()=>$$('#hands [data-f]').forEach(g=>{const f=+g.dataset.f;$('text',g).textContent=nums?V?f||'':f+1:''});
  const D=['','E','F♯','G','A'],same=(a,b)=>a&&a.h==b.h&&a.f==b.f&&a.n==b.n;
  const ask=()=>{const last=q;do q=V?{h:'left',f:1+rnd(4),n:rnd(2)}:{h:rnd(2)?'left':'right',f:rnd(5)};while(same(last,q));missed=false;
    $('#fingersay').textContent=V?q.n?`On the D string, which finger plays ${D[q.f]}?`:`Tap finger ${q.f}.`:`Tap finger ${q.f+1} of the ${q.h} hand.`;label()};
  const start=()=>{res=[];ended=false;pips($('#fingerpips'),N,res);ask()};
  $$('#hands [data-f]').forEach(g=>press(g,()=>{if(ended)return;const f=+g.dataset.f;
    if(g.dataset.h==q.h&&f==q.f){tone((V?[62,64,66,67,69]:[60,62,64,65,67])[f],0,.5,.7,kind);res.push(!missed);pips($('#fingerpips'),N,res);if(res.length==N){ended=true;$('#fingersay').textContent=`Bravo! ${tally(res)}.`;finish(kind+'-fingers')}else ask()}
    else{missed=true;$('#fingersay').textContent=V?f?`That is finger ${f}, which plays ${D[f]} on the D string. You need ${q.n?D[q.f]:'finger '+q.f}.`:'The thumb has no number on the violin. Start counting at the index finger.'
      :g.dataset.h!=q.h?`That is the ${g.dataset.h} hand. Find finger ${q.f+1} of the ${q.h} hand.`:`That is the ${NAMES[f]}. Count from the thumb to find ${q.f+1}.`}}));
  $('#shownum').onclick=e=>{nums=!nums;e.target.textContent=nums?'Hide the numbers':'Show the numbers';label()};$('#fingernew').onclick=start;start();
}

/* ---------- Finding notes ---------- */
function noteHunt(kind){ const N=10,box=$('#huntboard');let q=-1,res,missed,ended;
  const ask=()=>{const l=q;do q=rnd(7);while(q==l);missed=false;$$('.found',box).forEach(b=>b.classList.remove('found'));$('#huntsay').textContent=kind=='piano'?`Find any ${LET[q]} on the keyboard.`:`Find any ${LET[q]} on the fingerboard.`};
  const start=()=>{box.innerHTML=kind=='piano'?pianoHTML():violinHTML();box.firstChild.classList.add('blank');if(kind=='violin')$$('.open',box).forEach(b=>{b.classList.add('found');b.firstChild.style.background='#2c2541';b.firstChild.style.color='#fff'});
    $$('[data-m]',box).forEach(b=>b.setAttribute('aria-label',b.dataset.k?`${b.getAttribute('aria-label').split(':')[0]}`:SEMI.includes(b.dataset.m%12)?'White key':'Black key'));
    res=[];ended=false;pips($('#huntpips'),N,res);ask();if(kind=='violin')names()};
  const names=()=>$$('.open',box).forEach(b=>b.classList.add('found'));
  box.onclick=e=>{const b=e.target.closest('[data-m]');if(!b)return;const m=+b.dataset.m;tone(m,0,.7,.8,kind);if(ended)return;
    if(m%12==SEMI[q]){res.push(!missed);pips($('#huntpips'),N,res);b.classList.add('found');
      if(res.length==N){ended=true;$('#huntsay').textContent=`Bravo! ${tally(res)}.`;finish(kind=='piano'?'piano-keys':'violin-strings')}
      else{const was=LET[q];ask();if(kind=='violin')names();b.classList.add('found');$('#huntsay').textContent=`Yes, that is ${was}. ${$('#huntsay').textContent}`}}
    else{missed=true;$('#huntsay').textContent=`That was ${nameOf(m)}. `+(kind=='violin'?`The strings are E, A, D and G from the top. Count up to ${LET[q]}.`:q<3?`${LET[q]} is beside a pair of black keys.`:`${LET[q]} is beside a group of three black keys.`)}};
  $('#huntnew').onclick=start;start();
}

return {done,refresh:contents,INK,rnd,midiOf,wc,limb,joint,checks,press,sel,pips,tally,onShow,onHide,finish,start,fingerGame,noteHunt};
})();
