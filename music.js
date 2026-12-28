/* Shared by every page: notes, sound, sheet music and the on-screen instruments. */
const M=(()=>{
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const LET='CDEFGAB', SEMI=[0,2,4,5,7,9,11], SHARPS=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
const store={get(k){try{return localStorage.getItem(k)}catch{return null}},set(k,v){try{localStorage.setItem(k,v)}catch{}}};

/* ---------- Notes ---------- */
const parseNote=s=>{const [,l,a,o]=s.match(/([A-G])([#b]?)(\d)/),i=LET.indexOf(l),alt=a=='#'?1:a=='b'?-1:0;
  return {l,alt,step:+o*7+i,m:12*(+o+1)+SEMI[i]+alt,name:l+(a=='#'?'♯':a=='b'?'♭':'')}};
// terms sit in braces after the slash, written like a web address: {y=mf&w=dolce}. y dynamic, w words, h hairpin (H its end), S slur (E its end), o fermata, e tenuto, r trill
const parseSeq=s=>{let pos=0;return s.split(' ').filter(Boolean).map(tok=>{
  const [,p,d,all='']=tok.match(/^([^:]+):([\d.T]+)(?:\/(.*))?$/),q=all.match(/\{(.*)\}/),x=q?all.replace(q[0],''):all,n={pos,k:q?Object.fromEntries(new URLSearchParams(q[1])):null,d:d=='T'?1/3:+d,t:/t/.test(x),a:/a/.test(x),ps:p=='r'?[]:p.split('+').map(parseNote),
    f:x.match(/^\d/)?.[0],s:/s/.test(x),v:+(x.match(/v(\d)/)?.[1]||6),x:x.match(/x(\w)/)?.[1]};pos+=n.d;return n})};
const raw=p=>p.l+(p.alt>0?'#':p.alt<0?'b':'')+Math.floor(p.step/7);
const toSeq=notes=>notes.map(n=>{const x=(n.f||'')+(n.s?'s':'')+(n.t?'t':'')+(n.a?'a':'')+(n.v!=6?'v'+n.v:'')+(n.x?'x'+n.x:'')+(n.k&&Object.keys(n.k).length?`{${new URLSearchParams(n.k)}}`:'');return (n.ps.length?n.ps.map(raw).join('+'):'r')+':'+(Math.abs(n.d-1/3)<1e-6?'T':n.d)+(x?'/'+x:'')}).join(' ');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const nameOf=m=>SHARPS[m%12].replace('#','♯');
const OPEN=[['E',76],['A',69],['D',62],['G',55]], FING=['open','low 1','1','low 2','2','3','high 3','4'];
const violinAt=m=>{const s=OPEN.find(o=>m>=o[1]);return s&&m-s[1]<8?{s:s[0],k:m-s[1]}:null};

/* ---------- Sound ---------- */
let ac,bus;
const audio=()=>{if(!ac){ac=new (window.AudioContext||window.webkitAudioContext)();bus=ac.createDynamicsCompressor();bus.connect(ac.destination)}if(ac.state=='suspended')ac.resume();return ac};
function tone(m,t,dur,v,inst){
  const c=audio(),f=440*2**((m-69)/12),g=c.createGain();t=Math.max(t,c.currentTime);g.connect(bus);
  if(inst=='violin'){
    const o=c.createOscillator(),lp=c.createBiquadFilter(),lfo=c.createOscillator(),lg=c.createGain(),end=t+Math.max(dur,.12);
    o.type='sawtooth';o.frequency.value=f;lp.type='lowpass';lp.frequency.value=Math.min(f*5,5200);lp.Q.value=.8;
    lfo.frequency.value=5.4;lg.gain.setValueAtTime(0,t);lg.gain.linearRampToValueAtTime(f*.006,t+.4);
    lfo.connect(lg).connect(o.frequency);o.connect(lp).connect(g);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.2*v,t+.07);g.gain.setValueAtTime(.2*v,Math.max(t+.07,end-.04));g.gain.linearRampToValueAtTime(0,end+.1);
    for(const x of [o,lfo]){x.start(t);x.stop(end+.15)}
  }else{
    const end=t+dur;g.gain.setValueAtTime(1,t);g.gain.setValueAtTime(1,end);g.gain.exponentialRampToValueAtTime(.001,end+.22);
    [1,.42,.2,.12,.05].forEach((a,i)=>{const o=c.createOscillator(),e=c.createGain();o.frequency.value=f*(i+1)*(1+.0004*i*i);
      e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(a*.42*v**(1+i*.35),t+.006);e.gain.exponentialRampToValueAtTime(.0008,t+3.2/(1+i*.6));
      o.connect(e).connect(g);o.start(t);o.stop(end+.25)});
  }
}
// a note that sounds until you let go: const v=voice(60,'piano'); later v.stop()
function voice(m,inst,vol=1){const c=audio(),t=c.currentTime,f=440*2**((m-69)/12),g=c.createGain(),O=[];g.gain.value=vol;g.connect(bus);const osc=(type,freq,to,vol,decay)=>{const o=c.createOscillator(),e=c.createGain();o.type=type;o.frequency.value=freq;e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(vol,t+(decay?.006:.03));if(decay)e.gain.exponentialRampToValueAtTime(.0008,t+decay);o.connect(e).connect(to);o.start(t);O.push(o);return o};let off=.2;
  if(inst=='violin'){const lp=c.createBiquadFilter(),lfo=c.createOscillator(),lg=c.createGain();lp.type='lowpass';lp.frequency.value=Math.min(f*5,5200);lp.Q.value=.8;lp.connect(g);const o=osc('sawtooth',f,lp,.17);lfo.frequency.value=5.4;lg.gain.setValueAtTime(0,t);lg.gain.linearRampToValueAtTime(f*.006,t+.5);lfo.connect(lg).connect(o.frequency);lfo.start(t);O.push(lfo);off=.12}
  else if(inst=='organ'){[.5,1,2,3,4,8].forEach((k,i)=>osc('sine',f*k,g,[.05,.08,.06,.03,.03,.015][i]));off=.06}
  else if(inst=='electric'){osc('triangle',f,g,.2,2.4);osc('sine',f*2,g,.06,1.2);off=.1}
  else [1,.42,.2,.12,.05].forEach((a,i)=>osc('sine',f*(i+1)*(1+.0004*i*i),g,a*.36,4.5/(1+i*.6)));
  let done=false;const stop=()=>{if(done)return;done=true;const n=c.currentTime;g.gain.setValueAtTime(vol,n);g.gain.linearRampToValueAtTime(0,n+off);O.forEach(o=>o.stop(n+off+.05))};return {stop}}
function tick(t,strong){const c=audio(),o=c.createOscillator(),g=c.createGain();t=Math.max(t,c.currentTime);o.frequency.value=strong?1500:1050;
  g.gain.setValueAtTime(.16,t);g.gain.exponentialRampToValueAtTime(.001,t+.05);o.connect(g).connect(bus);o.start(t);o.stop(t+.06)}

/* ---------- Engraving ---------- */
const SHARPKEY=[['F',38],['C',35],['G',39],['D',36],['A',33],['E',37],['B',34]], FLATKEY=[['B',34],['E',37],['A',33],['D',36],['G',32],['C',35],['F',31]]; // positions on the treble staff
const beams=n=>n.d<.2?3:n.d<.3?2:1;
const glyph=(x,y,s,c,a='middle')=>`<text x="${x}" y="${y}" font-size="${s}" text-anchor="${a}" style="font-family:var(--music)">${c}</text>`;
const HEADPATH=(x,y,open,whole)=>`<ellipse cx="${x}" cy="${y}" rx="${whole?7.4:6.2}" ry="4.4" transform="rotate(${whole?0:-22} ${x} ${y})" ${open?'fill="#fff" stroke-width="2"':'stroke-width=".5"'}/>`;
/* it.parts = [{clef,notes,brace}] draws several staves in time with each other; otherwise it.notes is a single staff. */
const GO={DC:'D.C.',DCF:'D.C. al Fine',DCC:'D.C. al Coda',DS:'D.S.',DSF:'D.S. al Fine',DSC:'D.S. al Coda'};
function engrave(svg,it,label){
  const P=it.parts||[{clef:it.clef,notes:it.notes}],multi=P.length>1,GAP=108,pad=P.some(p=>p.brace)?15:0,W=(svg.clientWidth||600)-pad,ks=(it.key||0)<0?-1:1,per=it.time[0]*4/it.time[1],MK=it.marks||{},CY=60+(P[0].notes.some(n=>n.k?.o||n.k?.r)?26:0),wd=P[0].notes.some(n=>n.k?.w),WY=CY+(wd?21:0),EX=Math.max(0,(Object.keys(MK).length?WY+44:WY+(wd||CY>60?18:0))-86),TB=86+EX,H=(multi?158:150)+EX+GAP*(P.length-1);
  const barOf=p=>it.up?Math.floor((p-it.up)/per+1+1e-6):Math.floor(p/per+1e-6),key=(ks>0?SHARPKEY:FLATKEY).slice(0,Math.abs(it.key||0));
  // every bar collects the moments at which any staff has a note
  const bars=[];P.forEach((p,pi)=>p.notes.forEach((n,i)=>{const b=bars[barOf(n.pos)]??={at:new Set,p:P.map(()=>[]),end:0};b.at.add(n.pos.toFixed(3));b.p[pi].push(i);b.end=Math.max(b.end,n.pos+n.d)}));
  for(let i=0;i<bars.length;i++)(bars[i]??={at:new Set,p:P.map(()=>[]),end:0}).i=i;
  const sym=[];if(it.ch&&!it.hide){let p=0;for(const [c,b] of it.ch){if(c!='N')sym.push([p,c]);p+=b}}
  for(const b of bars){b.at=[...b.at].map(Number).sort((a,c)=>a-c);b.w=b.at.map((t,i)=>22+26*Math.sqrt((b.at[i+1]??b.end)-t))}
  const bw=b=>b.w.reduce((a,x)=>a+x,16),head=first=>48+key.length*11+(first&&!it.notime?28:0);
  const sys=[];let cur=[],w=head(1);
  for(const b of bars){if(cur.length&&w+bw(b)>W-6){sys.push(cur);cur=[];w=head(0)}cur.push(b);w+=bw(b)}sys.push(cur);
  let out='',volta=false;const XY=P.map(()=>[]),ENDX=[];
  sys.forEach((bs,si)=>{
    const h=head(!si),sum=bs.reduce((a,b)=>a+bw(b),0),k=Math.min((W-4-h)/(sum||1),si==sys.length-1&&si?1.35:9),xe=bars.length?h+sum*k:W-4,top=si*H+TB,low=top+GAP*(P.length-1);
    ENDX[si]=xe;let x=h;const xs=bs.map(b=>{const start=x;x+=10*k;const at={};b.at.forEach((t,i)=>{at[t.toFixed(3)]=x+10;x+=b.w[i]*k});x+=6*k;return {at,end:x,start}});
    for(const [t,c] of sym)xs.forEach(q=>{const X=q.at[t.toFixed(3)];if(X!=null)out+=`<text x="${X}" y="${top-CY}" font-size="19" font-weight="600" text-anchor="middle">${c}</text>`});
    if(multi)out+=`<path d="M0,${top-40}V${low}" stroke="#1d2147" stroke-width="1.5"/>`;
    const br=P.map((p,i)=>p.brace?i:-1).filter(i=>i>=0);
    if(br.length>1){const a=top+GAP*br[0]-40,z=top+GAP*br.at(-1),c=(a+z)/2;out+=`<path d="M-3,${a}C-16,${a+26} -3,${c-14} -12,${c}C-3,${c+14} -16,${z-26} -3,${z}" fill="none" stroke="#1d2147" stroke-width="3.5"/>`}
    P.forEach((pt,pi)=>{const bass=pt.clef=='bass',bl=bass?18:30,y0=top+GAP*pi,Y=s=>y0-(s-bl)*5,kp=key.map(([l,s])=>[l,s-(bass?14:0)]),notes=pt.notes;
      for(let i=0;i<5;i++)out+=`<path d="M0,${y0-i*10}H${xe}" stroke="#1d2147" stroke-width="1" opacity=".55"/>`;
      out+=glyph(4,y0,40,bass?'\u{1D122}':'\u{1D11E}','start');
      kp.forEach(([,s],i)=>out+=glyph(50+i*11,Y(s)+8,27,ks>0?'♯':'♭'));
      if(!si&&!it.notime)it.time.forEach((t,i)=>out+=`<text x="${h-14}" y="${y0-21+i*20}" font-size="27" font-weight="600" text-anchor="middle">${t}</text>`);
      bs.forEach((b,bi)=>{
        const acc={},Q=b.p[pi].map(i=>{const n=notes[i];return {n,i,x:xs[bi].at[n.pos.toFixed(3)],y:n.ps.map(p=>Y(p.step))}});
        const groups=[];Q.forEach(o=>{const g=Math.floor((o.n.pos-(it.up||0))/(it.grp||1)+1e-6),l=groups.at(-1);
          if(o.n.d<1&&o.n.ps.length&&l&&l.g===g&&l.beam)l.a.push(o);else groups.push({g,beam:o.n.d<1&&o.n.ps.length>0,a:[o]})});
        for(const G of groups){
          const ys=G.a.flatMap(o=>o.y),dn=ys.length&&ys.reduce((a,c)=>a+c,0)/ys.length<=y0-20,sg=dn?1:-1,A=G.a[0],Z=G.a.at(-1),sx=o=>o.x+(dn?-5.6:5.6);
          const base=o=>dn?Math.max(...o.y):Math.min(...o.y),from=o=>dn?Math.min(...o.y):Math.max(...o.y);
          let e=o=>base(o)+sg*34;
          if(G.a.length>1){const d=Math.max(-10,Math.min(10,base(Z)-base(A))),L=(o)=>base(A)+sg*34+d*(o.x-A.x)/(Z.x-A.x);
            const sh=Math.max(0,...G.a.map(o=>28-sg*(L(o)-base(o))));e=o=>L(o)+sg*sh}
          G.a.forEach((o,j)=>{const n=o.n;let g='';
            if(!n.ps.length){g+=glyph(o.x,y0,40,n.d>=per-1e-6?'\u{1D13B}':({4:'\u{1D13B}',2:'\u{1D13C}',1:'\u{1D13D}',1.5:'\u{1D13D}',.25:'\u{1D13F}',.125:'\u{1D140}'})[n.d]||'\u{1D13E}');if(n.d==1.5&&n.d<per-1e-6)g+=`<circle cx="${o.x+10}" cy="${y0-25}" r="1.8"/>`}
            XY[pi][o.i]={x:o.x,y:o.y[0],si,dn,ys:o.y,hi:Math.min(...o.y,n.ps.length&&n.d<4?e(o):1e9),lo:Math.max(...o.y,n.ps.length&&n.d<4?e(o):-1e9)};
            let sh=0,ac=0;n.ps.forEach((p,q)=>{const yy=o.y[q],def=kp.some(a=>a[0]==p.l)?ks:0,was=acc[p.step]??def;
              if(p.alt!=was){g+=glyph(o.x-15-(ac++%2)*11,yy+8,27,p.alt==1?'♯':p.alt?'♭':'♮');acc[p.step]=p.alt}
              for(let s=bl-2;s>=p.step;s-=2)g+=`<path d="M${o.x-11},${Y(s)}h22" stroke-width="1.2"/>`;
              for(let s=bl+10;s<=p.step;s+=2)g+=`<path d="M${o.x-11},${Y(s)}h22" stroke-width="1.2"/>`;
              sh=q&&p.step-n.ps[q-1].step==1&&!sh?12:0;g+=HEADPATH(o.x+sh,yy,n.d>=2,n.d==4);
              if([.75,1.5,3].includes(n.d))g+=`<circle cx="${o.x+12+sh}" cy="${yy-(p.step%2?0:5)}" r="1.8"/>`});
            if(n.ps.length&&n.d<4)g+=`<path d="M${sx(o)},${from(o)}V${e(o)}" stroke-width="1.5"/>`;
            if(G.beam&&G.a.length==1)for(let f=0;f<beams(n);f++)g+=`<path fill="none" stroke-width="2" d="M${sx(o)},${e(o)-sg*f*8}c2,${-sg*8} 11,${-sg*9} 7,${-sg*20}"/>`;
            if(n.s)g+=`<circle cx="${o.x}" cy="${from(o)-sg*11}" r="2"/>`;
            if(n.a)g+=`<path d="M${o.x-6},${from(o)-sg*13-4}l12,4l-12,4" fill="none" stroke-width="2"/>`;
            const t=label(n,pi);if(t)g+=`<text x="${o.x}" y="${y0+(multi&&pi<P.length-1?49:52)}" font-size="16" text-anchor="middle">${t}</text>`;
            if(n.x)g+=`<text x="${o.x-14}" y="${y0+30}" font-size="23" font-style="italic" font-weight="600" text-anchor="middle">${n.x}</text>`;
            const K=n.k;if(K){let u=Math.min(y0-40,...o.y,n.ps.length&&n.d<4?e(o):y0)-9;
              if(K.e&&n.ps.length)g+=`<path d="M${o.x-7},${from(o)-sg*(n.s||n.a?19:11)}h14" stroke-width="2.4"/>`;
              if(K.r){g+=`<text x="${o.x}" y="${u}" font-size="21" font-style="italic" font-weight="600" text-anchor="middle">tr</text>`;u-=18}
              if(K.o)g+=`<path d="M${o.x-10},${u}a10,10 0 0 1 20,0" fill="none" stroke-width="2.4"/><circle cx="${o.x}" cy="${u-2}" r="2"/>`;
              if(K.y)g+=`<text x="${o.x-(Math.max(...o.y,0)>y0+9?19:0)}" y="${y0+(multi&&pi<P.length-1?29:34)}" font-size="24" font-style="italic" font-weight="600" text-anchor="middle">${esc(K.y)}</text>`;
              if(K.w)g+=`<text x="${o.x-8}" y="${pi?y0-52:y0-WY}" font-size="19" font-style="italic" font-weight="600">${esc(K.w)}</text>`}
            if(it.pedal)g+=`<text x="${o.x}" y="${y0+32}" font-size="17" font-style="italic" text-anchor="middle">Ped.</text>`;
            out+=`<g class="n" data-i="${o.i}" data-p="${pi}">${g}</g>`});
          const beam=(x1,y1,x2,y2,q)=>out+=`<path fill="#1d2147" d="M${x1-.7},${y1+q}L${x2+.7},${y2+q}v${-sg*4.5}L${x1-.7},${y1+q-sg*4.5}Z"/>`;
          if(G.a.length>1){beam(sx(A),e(A),sx(Z),e(Z),0);
            for(const f of [2,3])G.a.forEach((o,j)=>{if(beams(o.n)<f)return;const r=G.a[j+1],l=G.a[j-1],q=-sg*8*(f-1);if(r&&beams(r.n)>=f)beam(sx(o),e(o),sx(r),e(r),q);else if(!(l&&beams(l.n)>=f))l?beam(sx(o)-9,e(o),sx(o),e(o),q):beam(sx(o),e(o),sx(o)+9,e(o),q)});
            if(G.a.every(o=>o.n.d>.3&&o.n.d<.4))out+=`<text x="${(sx(A)+sx(Z))/2}" y="${(e(A)+e(Z))/2+(dn?19:-9)}" font-size="17" font-style="italic" text-anchor="middle">3</text>`}
        }
        const mk=MK[b.i]||{},X0=xs[bi].start+3;
        if(mk.rs)out+=`<path d="M${X0},${y0}v-40" stroke="#1d2147" stroke-width="4"/><path d="M${X0+5},${y0}v-40" stroke="#1d2147" stroke-width="1.2"/><circle cx="${X0+10}" cy="${y0-15}" r="2.2"/><circle cx="${X0+10}" cy="${y0-25}" r="2.2"/>`;
        if(!pi){if(mk.end)volta=true;if(volta)out+=`<path d="M${X0},${y0-(mk.end?WY+20:WY+38)}V${y0-WY-38}H${xs[bi].end-3}" fill="none" stroke="#1d2147" stroke-width="1.5"/>`+(mk.end?`<text x="${X0+5}" y="${y0-WY-20}" font-size="17" font-weight="600">${mk.end}.</text>`:'');if(mk.re||mk.end==2)volta=false;
          if(mk.seg)out+=glyph(X0+(mk.end?34:8),y0-WY-20,26,'\u{1D10B}');if(mk.coda)out+=glyph(X0+(mk.end?34:8)+(mk.seg?28:0),y0-WY-20,28,'\u{1D10C}');
          const say=[mk.toc?'To Coda':'',mk.fine?'Fine':'',GO[mk.go]||''].filter(Boolean).join('  ');if(say)out+=`<text x="${xs[bi].end-2}" y="${y0-WY-20}" font-size="19" font-style="italic" font-weight="600" text-anchor="end">${say}</text>`}
        const X=xs[bi].end,last=!!mk.re||si==sys.length-1&&bi==bs.length-1,join=pt.brace&&P[pi+1]?.brace?GAP:0;
        out+=`<path d="M${X-(last?6:0)},${y0+join}V${y0-40}" stroke="#1d2147" stroke-width="1.2"/>`+(last?`<path d="M${X-1.5},${y0+join}V${y0-40}" stroke="#1d2147" stroke-width="3.5"/>`:'')+(mk.re?`<circle cx="${X-11}" cy="${y0-15}" r="2.2"/><circle cx="${X-11}" cy="${y0-25}" r="2.2"/>`:'');
      })});
  });
  P.forEach((pt,pi)=>pt.notes.forEach((n,i)=>{const a=XY[pi][i],b=XY[pi][i+1];if(!n.t||!a||!b)return;const s=a.dn?-1:1,arc=(x1,x2,y)=>out+=`<path fill="none" stroke="#1d2147" stroke-width="2" d="M${x1},${y+s*9}Q${(x1+x2)/2},${y+s*20} ${x2},${y+s*9}"/>`;
    a.si==b.si?arc(a.x+3,b.x-3,a.y):(arc(a.x+3,W-4,a.y),arc(head(0)-8,b.x-3,b.y))}));
  // slurs and hairpins run from the note that starts them to the next one that ends them
  P.forEach((pt,pi)=>{const N=pt.notes,X=XY[pi],base=si=>si*H+TB+GAP*pi,upto=(i,f)=>{let j=i+1;while(j<N.length&&!N[j].k?.[f])j++;return j<N.length?j:-1};N.forEach((n,i)=>{const a=X[i];if(!n.k||!a)return;
    if(n.k.S){const j=upto(i,'E'),b=X[j];if(b){const up=a.dn||X.slice(i,j+1).some(q=>q.dn&&q.ys.length),s=up?-1:1,edge=q=>q.ys.length?up?Math.min(q.hi,...q.ys):Math.max(...q.ys):q.y??base(q.si)-20,arc=(x1,y1,x2,y2,M)=>{const m=M.map(edge),far=up?Math.min(...m)-20:Math.max(...m)+20,c=2*far-(y1+y2)/2;out+=`<path fill="none" stroke="#1d2147" stroke-width="2" d="M${x1},${y1}Q${(x1+x2)/2},${up?Math.max(c,far-22):Math.min(c,far+22)} ${x2},${y2}"/>`};
      if(a.si==b.si)arc(a.x,edge(a)+s*8,b.x,edge(b)+s*8,X.slice(i,j+1));else{const A=X.slice(i,j+1);arc(a.x,edge(a)+s*8,ENDX[a.si],edge(a)+s*10,A.filter(q=>q.si==a.si));arc(head(0)-6,edge(b)+s*10,b.x,edge(b)+s*8,A.filter(q=>q.si==b.si))}}}
    if(n.k.h){const j=upto(i,'H'),b=X[j];if(b){const pin=(x1,x2,y,o1,o2)=>out+=`<path fill="none" stroke="#1d2147" stroke-width="1.8" d="M${x1},${y-o1}L${x2},${y-o2}M${x1},${y+o1}L${x2},${y+o2}"/>`,cr=n.k.h=='<',x1=a.x+(n.k.y?16:-4),x2=b.x-(b&&N[j].k.y?16:-6);
      if(a.si==b.si)pin(x1,x2,base(a.si)+28,cr?0:6,cr?6:0);else{pin(x1,ENDX[a.si],base(a.si)+28,cr?0:6,cr?4:2);pin(head(0)-6,x2,base(b.si)+28,cr?2:4,cr?6:0)}}}})});
  svg.geo={H,TB,GAP,pad,XY,rows:sys.length,sys};
  const hh=sys.length*H-6;svg.setAttribute('viewBox',`${-pad} 0 ${W+pad} ${hh}`);svg.style.height=hh+'px';svg.innerHTML=out;
}

/* ---------- Instruments ---------- */
function pianoHTML(LO=55,HI=79){let w=0,s='';const N=[...Array(HI-LO+1).keys()].filter(i=>!SHARPS[(i+LO)%12][1]).length;
  for(let m=LO;m<=HI;m++){const b=SHARPS[m%12][1];if(!b)w++;
    s+=`<button class="${b?'b':'w'}" data-m="${m}" aria-label="${nameOf(m)}${Math.floor(m/12)-1}" ${b?`style="left:${w*100/N}%;width:${60/N}%"`:''}><span></span>${b?'':nameOf(m)}</button>`}
  return `<div class="keys" style="min-width:${N*34}px">${s}</div>`}
function violinHTML(){return `<div class="neck">${FING.map(f=>`<span>${f}</span>`).join('')}${OPEN.map(([n,o],r)=>FING.map((f,k)=>
  `<button ${k?'':'class="open"'} style="--s:${1.5+r*.8}px" data-m="${o+k}" data-k="${k}" aria-label="${n} string, ${f}: ${nameOf(o+k)}"><i>${nameOf(o+k)}</i></button>`).join('')).join('')}</div>`}

return {raw,toSeq,esc,$,$$,store,LET,SEMI,nameOf,parseNote,parseSeq,violinAt,FING,OPEN,audio,tone,voice,tick,glyph,engrave,pianoHTML,violinHTML,out:()=>(audio(),bus)};
})();
