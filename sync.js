/* Sharing the library between devices, through server.js.
   localStorage stays the working copy; this file keeps it equal to the server's library.json.
   Shared: <piece id> = {p: the piece as JSON, x: true when deleted, w: who wrote it}. With neither p nor x, the original is back.
   On GitHub Pages there is no server: the pages read the copy that server.js sends to the "library" branch, and look again every
   two minutes (GitHub allows 60 looks an hour). Changes made there stay in that browser.
   sync-wait lists the pieces changed here and not sent yet: 1 = a new change, 0 = made before sharing existed (the shared version wins). */
const SYNC=(()=>{
const {store}=M,read=(k,d)=>{try{return JSON.parse(store.get(k))??d}catch{return d}},write=(k,v)=>store.set(k,JSON.stringify(v));
const tell=()=>dispatchEvent(new Event('sync')),api={on:false,waiting:()=>Object.keys(read('sync-wait',{})).length,error:''},[,owner]=location.hostname.match(/^([\w-]+)\.github\.io$/)||[],repo=owner&&(location.pathname.match(/^\/([^/]+)\//)?.[1]||owner+'.github.io');api.github=!!owner;
const me=store.get('sync-id')||Math.random().toString(36).slice(2,10);store.set('sync-id',me);
const entry=(s,id)=>JSON.stringify([s.pieces[id]||null,s.removed.includes(id)]),ids=s=>[...Object.keys(s.pieces),...s.removed];
if(!store.get('sync-wait')){const s=LIB.load();if(ids(s).length)store.set('library-before-sync',JSON.stringify(s));write('sync-wait',Object.fromEntries(ids(s).map(id=>[id,0])))}

/* ---------- Coming in ---------- */
let remote=null,es=null,again=0,alone=location.protocol=='file:'||!!owner,looked=0;
function apply(){const old=LIB.load(),wait=read('sync-wait',{}),sent=read('sync-sent',{}),s={pieces:{},removed:[]},copy=id=>{if(old.pieces[id])s.pieces[id]=old.pieces[id];if(old.removed.includes(id))s.removed.push(id)};let fewer=false;
  for(const id of new Set([...ids(old),...Object.keys(remote)])){const r=remote[id];if(id in wait&&(wait[id]||!r)){copy(id);continue}
    if(!r)continue;const [who,n]=String(r.w).split('.');if(who==me&&+n<(sent[id]||0)){copy(id);continue} // an echo of something older than what is here
    if(id in wait){delete wait[id];fewer=true}
    let p=null;try{p=r.p?LIB.clean(JSON.parse(r.p)):null}catch{}if(p&&p.id==id){s.pieces[id]=p;const q=old.pieces[id]||LIB.BUILTIN.find(b=>b.id==id);if(q&&(q.k!=p.k||q.vi?.k!=p.vi?.k))store.set('key-'+id,'')}if(r.x)s.removed.push(id)}
  if(fewer)write('sync-wait',wait);if([...new Set([...ids(old),...ids(s)])].some(id=>entry(old,id)!=entry(s,id))){store.set('library',JSON.stringify(s));dispatchEvent(new Event('library'))}tell()}
function take(e){const {path,data}=JSON.parse(e.data),id=path.slice(1);if(id)remote[id]=data;else remote=data;api.on=true;apply();push()}
async function published(){alone=true;const j=await get('library.json');if(j){remote=j;apply()}}
const get=async(u,o)=>{try{const r=await fetch(u,{cache:'no-cache',...o}),j=r.ok?await r.json():null;return j&&typeof j=='object'?j:null}catch{return null}};
async function look(){looked=Date.now();const j=await get(`https://api.github.com/repos/${owner}/${repo}/contents/library.json?ref=library`,{headers:{accept:'application/vnd.github.raw+json'}})
    ||(!remote&&await get(`https://raw.githubusercontent.com/${owner}/${repo}/library/library.json`)); // the second one can be five minutes old
  if(j){remote=j;apply()}}
if(owner){look();setInterval(()=>{if(!document.hidden&&Date.now()-looked>115000)look()},5000)}
function connect(){clearTimeout(again);if(alone||es&&es.readyState!=2)return;es=new EventSource('api/library');es.addEventListener('put',take);es.onerror=()=>{if(es?.readyState!=2)return;if(!api.on)return published();again=setTimeout(connect,5000)}}
document.addEventListener('visibilitychange',()=>{if(document.hidden){es?.close();es=null;clearTimeout(again)}else connect()});

/* ---------- Going out ---------- */
LIB.hook.before=(old,s)=>{const wait=read('sync-wait',{});for(const id of new Set([...ids(old),...ids(s)]))if(entry(old,id)!=entry(s,id))wait[id]=1;write('sync-wait',wait)};
LIB.hook.after=()=>push();
let busy=false,retry=0;
async function push(){if(busy||!api.on)return tell();busy=true;clearTimeout(retry);
  try{for(;;){const wait=read('sync-wait',{}),id=Object.keys(wait)[0];if(!id)break;tell();const s=LIB.load(),was=entry(s,id),sent=read('sync-sent',{}),n=(+store.get('sync-n')||0)+1;store.set('sync-n',n);sent[id]=n;write('sync-sent',sent);
      const body={w:me+'.'+n};if(s.pieces[id])body.p=JSON.stringify(s.pieces[id]);if(s.removed.includes(id))body.x=true;const t=JSON.stringify(body);
      const r=await fetch('api/library/'+encodeURIComponent(id),{method:'PUT',headers:{'content-type':'application/json'},body:t,keepalive:t.length<60000});if(!r.ok)throw Error(r.status==413?'This piece is too large to share.':'The server could not save it (error '+r.status+').');
      const now=read('sync-wait',{});if(entry(LIB.load(),id)==was){delete now[id];write('sync-wait',now)}}
    api.error=''}catch(e){api.error=e instanceof TypeError?'The server is not answering. Your changes will be sent when it is back.':e.message;retry=setTimeout(push,5000)}
  busy=false;tell()}
addEventListener('online',()=>{connect();push()});addEventListener('storage',e=>{if(e.key=='sync-wait')tell()});
connect();return api})();
