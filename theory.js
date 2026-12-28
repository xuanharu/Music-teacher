{
const {$,$$,store,LET,tone}=M,{INK,midiOf,wc,press,done,finish}=C;

// Addresses from before the course grew, and lessons that moved to the instrument pages.
const MOVED={'#piano-position':'piano.html#piano-position','#violin-position':'violin.html#violin-position','#fingers':'piano.html#piano-fingers','#finding':'piano.html#piano-keys','#rhythm':'#note-values','#scales':'#major-scales','#moods':'#triads'};
if(MOVED[location.hash])location.replace(MOVED[location.hash]);

/* ---------- The birds: lines are perched, spaces are flying ---------- */
{ const wy=(i,x)=>92+46*i+16*Math.sin(Math.PI*x/900);
  const perch=c=>`<path fill="${INK}" d="M-8,-2v12M4,-2v12" stroke="${INK}" stroke-width="2.5"/><path fill="#27406e" d="M-20,-16L-60,2L-52,9L-16,-3Z"/><path fill="#3f6396" d="M-28,-8C-24,-34 6,-46 20,-37C36,-36 37,-20 26,-15C16,2 -14,6 -28,-8Z"/><path fill="${c}" d="M31,-22C28,-4 6,4 -10,1C6,-6 12,-18 20,-22Z"/><path fill="#1f2b57" d="M-14,-22C0,-30 12,-24 10,-16C0,-4 -20,-2 -42,2Z"/><path fill="#d98a35" d="M33,-29l13,5-14,3z"/><circle cx="25" cy="-29" r="2.6" fill="#fff"/>`;
  const fly=c=>`<path fill="#27406e" d="M-22,-1L-60,-13L-44,0L-58,12L-20,5Z"/><path fill="#3f6396" d="M-28,1C-10,-10 14,-12 30,-6C38,-4 36,4 26,7C10,13 -12,10 -28,1Z"/><path fill="${c}" d="M34,0C22,14 2,12 -10,8C8,6 20,2 34,0Z"/><path fill="#1f2b57" d="M10,-4C4,-24 -14,-34 -38,-36C-28,-22 -22,-8 -12,2Z"/><path fill="#5d7fa8" d="M12,-5C22,-20 20,-30 14,-40C4,-30 -2,-18 0,-5Z"/><path fill="#d98a35" d="M34,-5l12,3-12,4z"/><circle cx="27" cy="-3" r="2.4" fill="#fff"/>`;
  const B=[[30,4,226],[31,3.5,302],[32,3,378],[33,2.5,454],[34,2,530],[35,1.5,606],[36,1,682],[37,.5,758],[38,0,834]];
  $('#birds').innerHTML=wc(`<path fill="#8a5a3c" d="M6,40h14V366H6zM880,40h14V366h-14z"/>`)+[0,1,2,3,4].map(i=>`<path d="M12,${92+46*i}Q450,${92+46*i+32} 888,${92+46*i}" fill="none" stroke="${INK}" stroke-width="2.5"/>`).join('')
   +`<text x="48" y="282" font-size="184" fill="${INK}" style="font-family:var(--music)">\u{1D11E}</text>`
   +B.map(([s,i,x],k)=>{const line=s%2==0,y=wy(i,x);return `<g role="button" tabindex="0" data-s="${s}" aria-label="${line?'Perched':'Flying'} bird, ${line?'line':'space'} note ${LET[s%7]}" transform="translate(${x} ${y})"><rect class="hit" x="-42" y="-46" width="84" height="62" rx="8"/><g transform="scale(${line?.74:.64}) translate(0 ${line?-8:4})">${wc((line?perch:fly)(['#e58ba0','#f0b4a4','#d4557a'][k%3]))}</g><text class="nm" x="0" y="${line?28:26}" text-anchor="middle" font-size="25" font-weight="600" fill="#8c1f45" stroke="#e3efea" stroke-width="5" paint-order="stroke"></text></g>`}).join('');
  $$('#birds [data-s]').forEach(g=>press(g,()=>{const s=+g.dataset.s;$('.nm',g).textContent=LET[s%7];tone(midiOf(s)+12,0,.7,.7,'piano')}));
}

/* ---------- Books and chapters ---------- */
const ALL=BOOKS.flatMap((b,i)=>b.ch.map(c=>({...c,book:i}))),root=$('#lesson');let now=0,halts=[];
const menu=()=>{const cur=ALL[now].book;
  $('.books').innerHTML=BOOKS.map((b,i)=>{const n=b.ch.filter(c=>done[c.id]).length;return `<a href="#${(b.ch.find(c=>!done[c.id])||b.ch[0]).id}" class="b${i}" ${i==cur?'aria-current="true"':''}><b>${b.t}</b><small>${b.d}</small><small>${n==b.ch.length?'✓ Finished':n?`${n} of ${b.ch.length} finished`:`${b.ch.length} chapters`}</small></a>`}).join('');
  $('.contents').innerHTML=BOOKS[cur].ch.map((c,i)=>`<a href="#${c.id}" ${c.id==ALL[now].id?'aria-current="page"':''}>${c.t}<small>${done[c.id]?'✓ Finished':`Chapter ${i+1} · ${c.d}`}</small></a>`).join('')};
C.refresh=menu;

/* ---------- One chapter: text, picture, listening, activities ---------- */
const open=()=>{G.stop();halts.forEach(f=>f());halts=[];G.redraws.length=0;const c=ALL[now],cards=typeof c.cards=='function'?c.cards():c.cards||[],pv=c.pv?`<li><b>${G.kind=='piano'?'At the piano':'On the violin'}</b> ${c.pv[G.kind=='piano'?0:1]}</li>`:'';
  root.innerHTML=`<div class="read"><div><h2>${c.t}</h2>${c.p.map(x=>`<p>${x}</p>`).join('')}<ul class="terms">${(c.li||[]).map(([a,b])=>`<li><b>${a}</b> ${b}</li>`).join('')}${pv}</ul></div>
    <div><svg class="pic" viewBox="0 0 560 260" role="img" aria-label="Picture for ${c.t}">${typeof c.pic=='function'?c.pic():c.pic}</svg>${c.ex?`<div class="sheet game listen"><h3>Look and listen</h3><div class="bar ex">${c.ex.map(([n],i)=>`<button data-x="${i}">${n}</button>`).join('')}</div><svg class="score" role="img"></svg><div class="bar"><button class="go">Listen</button></div></div>`:''}</div></div>${cards.length?`<div class="cards">${cards.map(([s,n,d,p],i)=>`<${p?`button data-card="${i}"`:'div'}><svg viewBox="0 0 180 100" aria-hidden="true">${s}</svg><b>${n}</b><span>${d}</span>${p?'<small>Tap to hear</small>':''}</${p?'button':'div'}>`).join('')}</div>`:''}${c.act.map((_,i)=>`<div class="sheet game wide" data-act="${i}"></div>`).join('')}`;
  $$('[data-card]',root).forEach(b=>b.onclick=()=>{b.classList.add('now');G.playIt(cards[b.dataset.card][3],null,()=>b.classList.remove('now'))});
  if(c.ex){let x=0,on=false;const box=$('.listen',root),svg=$('.score',box),go=$('.go',box),lab=()=>c.ex[x][1].n?n=>n.ps.length==1?n.ps[0].name:'':()=>'';
  const draw=()=>{G.score(svg,c.ex[x][1],lab());svg.setAttribute('aria-label',c.ex[x][0]);$$('[data-x]',box).forEach(b=>b.setAttribute('aria-pressed',+b.dataset.x==x))};
  const play=()=>{G.playIt(c.ex[x][1],svg,()=>{on=false;go.textContent='Listen'},c.ex[x][1].click);on=true;go.textContent='Stop'};
  box.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.x){G.stop();x=+b.dataset.x;draw();play()}else on?G.stop():play()};
  G.redraws.push(draw);draw()}
  const left=new Set(c.act.keys());c.act.forEach(([k,s],i)=>{const el=$(`[data-act="${i}"]`,root);G.act[k](el,s,()=>{left.delete(i);if(!left.size)finish(c.id)});halts.push(()=>el.halt?.())})};
const show=scroll=>{const i=ALL.findIndex(c=>'#'+c.id==location.hash);now=Math.max(0,i);open();menu();
  const p=ALL[now-1],n=ALL[now+1];$('#prev').hidden=!p;$('#prev').textContent=p?'Back to '+p.t.toLowerCase():'';$('#next').hidden=!n;$('#next').textContent=n?(n.book!=ALL[now].book?`Next book: ${BOOKS[n.book].t.toLowerCase()}`:'Next: '+n.t.toLowerCase()):'';$('#after').hidden=!!n;
  document.title=(i>=0?ALL[now].t+', ':'')+'Theory course';if(scroll&&i>=0)root.scrollIntoView()};
$('#prev').onclick=()=>location.hash=ALL[now-1].id;$('#next').onclick=()=>location.hash=ALL[now+1].id;
addEventListener('hashchange',()=>show(true));
for(const t of ['keydown','keyup'])addEventListener(t,e=>{if(e.key==' ')$$('[data-act]',root).forEach(el=>el.spaceKey?.(e))});
const kinds=()=>$$('[data-kind]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.kind==G.kind));
$$('[data-kind]').forEach(b=>b.onclick=()=>{G.kind=b.dataset.kind;kinds();open()});kinds();
let width=0;new ResizeObserver(()=>{if(root.clientWidth!=width){width=root.clientWidth;G.redraws.forEach(f=>f())}}).observe(root);
document.fonts?.ready.then(()=>G.redraws.forEach(f=>f()));
show(false);
}
