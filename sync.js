/* Sharing the library between devices, through a Firebase Realtime Database (see sync-config.js).
   localStorage stays the working copy, so the pages work offline; this file keeps it equal to the shared one.
   Shared: library/<piece id> = {p: the piece as JSON, x: true when deleted, w: who wrote it}. With neither p nor x, the original is back.
   sync-wait lists the pieces changed here and not sent yet: 1 = a new change, 0 = made before sharing was set up (the shared version wins). */
const SYNC=(()=>{
const {store}=M,on=!!(typeof CLOUD!='undefined'&&CLOUD.url&&CLOUD.key),base=on?CLOUD.url.trim().replace(/\/+$/,''):'';
const read=(k,d)=>{try{return JSON.parse(store.get(k))??d}catch{return d}},write=(k,v)=>store.set(k,JSON.stringify(v));
const tell=()=>dispatchEvent(new Event('sync')),api={on,signedIn:()=>!!read('sync-user',null),waiting:()=>Object.keys(read('sync-wait',{})).length,error:'',signIn,signOut,discard};
if(!on)return api;
const me=store.get('sync-id')||Math.random().toString(36).slice(2,10);store.set('sync-id',me);
const entry=(s,id)=>JSON.stringify([s.pieces[id]||null,s.removed.includes(id)]),ids=s=>[...Object.keys(s.pieces),...s.removed];
if(!store.get('sync-wait')){const s=LIB.load();if(ids(s).length)store.set('library-before-sync',JSON.stringify(s));write('sync-wait',Object.fromEntries(ids(s).map(id=>[id,0])))}

/* ---------- Coming in ---------- */
let remote=null,es=null,again=0;
function apply(){if(!remote)return;const old=LIB.load(),wait=read('sync-wait',{}),sent=read('sync-sent',{}),s={pieces:{},removed:[]},copy=id=>{if(old.pieces[id])s.pieces[id]=old.pieces[id];if(old.removed.includes(id))s.removed.push(id)};let fewer=false;
  for(const id of new Set([...ids(old),...Object.keys(remote)])){const r=remote[id];if(id in wait&&(wait[id]||!r)){copy(id);continue}
    if(!r)continue;const [who,n]=String(r.w).split('.');if(who==me&&+n<(sent[id]||0)){copy(id);continue} // an echo of something older than what is here
    if(id in wait){delete wait[id];fewer=true}
    let p=null;try{p=r.p?LIB.clean(JSON.parse(r.p)):null}catch{}if(p&&p.id==id){s.pieces[id]=p;const q=old.pieces[id]||LIB.BUILTIN.find(b=>b.id==id);if(q&&(q.k!=p.k||q.vi?.k!=p.vi?.k))store.set('key-'+id,'')}if(r.x)s.removed.push(id)}
  if(fewer)write('sync-wait',wait);if([...new Set([...ids(old),...ids(s)])].some(id=>entry(old,id)!=entry(s,id))){store.set('library',JSON.stringify(s));dispatchEvent(new Event('library'))}tell()}
function take(e){const {path,data}=JSON.parse(e.data),[,id,...rest]=path.split('/');if(!id)remote=e.type=='put'?data||{}:{...remote,...data};else if(rest.length)return connect(true);else if(data)(remote??={})[id]=e.type=='put'?data:{...remote[id],...data};else delete (remote??={})[id];api.offline=false;apply();push()}
function connect(fresh){clearTimeout(again);if(es&&es.readyState!=2&&!fresh)return;es?.close();es=new EventSource(base+'/library.json');es.addEventListener('put',take);es.addEventListener('patch',take);
  es.addEventListener('cancel',()=>{es.close();again=setTimeout(connect,30000)});es.onerror=()=>{api.offline=true;tell();if(es.readyState==2){clearTimeout(again);again=setTimeout(connect,15000)}}}
document.addEventListener('visibilitychange',()=>{if(document.hidden){es?.close();es=null;clearTimeout(again)}else connect()});

/* ---------- Going out ---------- */
LIB.hook.before=(old,s)=>{const wait=read('sync-wait',{});for(const id of new Set([...ids(old),...ids(s)]))if(entry(old,id)!=entry(s,id))wait[id]=1;write('sync-wait',wait)};
LIB.hook.after=()=>push();
let busy=false,retry=0;
async function push(){if(busy||!api.signedIn()||!remote)return tell();busy=true;clearTimeout(retry);
  try{for(;;){const wait=read('sync-wait',{}),id=Object.keys(wait)[0];if(!id)break;tell();const s=LIB.load(),was=entry(s,id),sent=read('sync-sent',{}),n=(+store.get('sync-n')||0)+1;store.set('sync-n',n);sent[id]=n;write('sync-sent',sent);
      const body={w:me+'.'+n};if(s.pieces[id])body.p=JSON.stringify(s.pieces[id]);if(s.removed.includes(id))body.x=true;
      let r=await put(id,body,await token());if(r.status==401)r=await put(id,body,await token(true));if(!r.ok)throw Error(r.status==401||r.status==403?'This account is not allowed to change the shared library. Check the user UID in the database rules.':'The shared library answered with error '+r.status+'.');
      const now=read('sync-wait',{});if(entry(LIB.load(),id)==was){delete now[id];write('sync-wait',now)}}
    api.error=''}catch(e){api.error=e instanceof TypeError?'No connection. Your changes will be sent when it is back.':e.message;retry=setTimeout(push,15000)}
  busy=false;tell()}
const put=(id,b,t)=>fetch(`${base}/library/${encodeURIComponent(id)}.json?auth=${encodeURIComponent(t)}`,{method:'PUT',body:JSON.stringify(b),keepalive:true});
addEventListener('online',()=>{connect();push()});

/* ---------- Signing in ---------- */
let pass=null;
async function token(force){if(pass&&!force&&pass.till>Date.now())return pass.t;const u=read('sync-user',null);if(!u)throw Error('Sign in to share your changes.');
  const r=await fetch(`${CLOUD.token||'https://securetoken.googleapis.com/v1/token'}?key=${CLOUD.key}`,{method:'POST',body:new URLSearchParams({grant_type:'refresh_token',refresh_token:u.r})}),j=await r.json().catch(()=>({}));
  if(!r.ok){if(r.status==400||r.status==403)signOut();throw Error('Please sign in again.')}write('sync-user',{r:j.refresh_token});pass={t:j.id_token,till:Date.now()+(j.expires_in-120)*1000};return pass.t}
async function signIn(email,password){let r;try{r=await fetch(`${CLOUD.login||'https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword'}?key=${CLOUD.key}`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email,password,returnSecureToken:true})})}catch{return 'No connection. Try again in a moment.'}
  const j=await r.json().catch(()=>({}));if(!r.ok){const c=j.error?.message||'';return /PASSWORD|EMAIL|CREDENTIAL/.test(c)&&!/NOT_ALLOWED/.test(c)?'That email and password do not match.':/TOO_MANY/.test(c)?'Too many tries. Wait a few minutes.':'Signing in did not work ('+(c||r.status)+').'}
  write('sync-user',{r:j.refreshToken});pass={t:j.idToken,till:Date.now()+(j.expiresIn-120)*1000};api.error='';push();return ''}
function signOut(){store.set('sync-user','null');pass=null;tell()}
// forget what was changed here and was never shared
function discard(){const sent=read('sync-sent',{});for(const id in read('sync-wait',{}))delete sent[id];write('sync-sent',sent);write('sync-wait',{});api.error='';apply()}
addEventListener('storage',e=>{if(e.key=='sync-user'||e.key=='sync-wait')tell();if(e.key=='sync-user')push()});
connect();return api})();
