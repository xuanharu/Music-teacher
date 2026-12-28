/* Your own server: it shows the site and keeps the pieces everyone edits in library.json, next to this file.
   Start it with start.bat, or "node server.js". It needs nothing but Node. Anyone who can open the site can edit.
   If this folder comes from GitHub, every change is also sent there, to a branch called "library", and the GitHub site shows it. */
const http=require('http'),fs=require('fs'),path=require('path'),os=require('os'),{execFile}=require('child_process');
const PORT=+process.env.PORT||8000,HOST=process.env.HOST||'0.0.0.0',ROOT=__dirname,FILE=path.join(ROOT,'library.json');
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.ico':'image/x-icon'};

let lib=new Map;
if(fs.existsSync(FILE)){try{lib=new Map(Object.entries(JSON.parse(fs.readFileSync(FILE,'utf8'))))}catch{console.error('library.json cannot be read. Repair it or move it away, then start again. Nothing was changed.');process.exit(1)}}
// write beside the old file first, so that a power cut cannot leave half a library
const keep=()=>{fs.writeFileSync(FILE+'.tmp',JSON.stringify(Object.fromEntries(lib),null,1));fs.renameSync(FILE+'.tmp',FILE)};

/* ---------- Sending library.json to GitHub ----------
   It goes on a branch of its own, so your code, your commits and the files you are working on are never touched. */
const git=(args,input)=>new Promise((ok,no)=>{const c=execFile('git',args,{cwd:ROOT,timeout:60000,windowsHide:true,maxBuffer:1e8,env:{...process.env,GIT_TERMINAL_PROMPT:'0'}},(e,out,err)=>e?no(Error((err||e.message).trim().split('\n').find(l=>/^(fatal|error| !)/.test(l))||'git '+args[0]+' did not finish.')):ok(out.trim()));c.stdin.on('error',()=>{});c.stdin.end(input||'')});
const TIP='refs/remotes/origin/library',tip=async()=>{await git(['fetch','--quiet','origin','+refs/heads/library:'+TIP]).catch(()=>{});return git(['rev-parse','--verify','--quiet',TIP]).catch(()=>'')};
let linked=false,timer=0,sending=false,more=false;
const later=ms=>{if(linked){clearTimeout(timer);timer=setTimeout(publish,ms)}};
async function publish(){if(sending){more=true;return}sending=true;more=false;
  try{if(fs.existsSync(FILE)){const old=await tip(),blob=await git(['hash-object','-w','--stdin'],fs.readFileSync(FILE));
      if(!old||await git(['rev-parse','--verify','--quiet',old+':library.json']).catch(()=>'')!=blob){const tree=await git(['mktree'],'100644 blob '+blob+'\tlibrary.json\n'),c=await git(['commit-tree',tree,...(old?['-p',old]:[]),'-m','Update the shared pieces']);await git(['push','--quiet','origin',c+':refs/heads/library']);console.log(new Date().toLocaleTimeString()+'  Sent the pieces to GitHub.')}}
  }catch(e){console.log('Could not send the pieces to GitHub yet ('+e.message+'). Trying again in a minute.');later(60000)}
  sending=false;if(more)later(1000)}
async function link(){try{await git(['remote','get-url','origin']);linked=true}catch{return}
  if(!fs.existsSync(FILE)){const t=await tip();if(t)try{lib=new Map(Object.entries(JSON.parse(await git(['show',t+':library.json']))));keep()}catch(e){linked=false;console.log('Could not read the pieces kept on GitHub, so nothing will be sent there: '+e.message)}}
  later(500)} // send what an earlier run did not get to

const open=new Set,send=(r,d)=>r.write('event: put\ndata: '+JSON.stringify(d)+'\n\n');
setInterval(()=>open.forEach(r=>r.write(': still here\n\n')),25000);

function change(q,s,id){
  const no=(c,t)=>{s.writeHead(c,{'content-type':'text/plain'});s.end(t)};
  if(!/^[\w-]{1,80}$/.test(id)||id=='__proto__'||!lib.has(id)&&lib.size>=3000)return no(400,'bad id');
  if(!/^application\/json/.test(q.headers['content-type']||''))return no(415,'json only'); // also keeps other websites from writing here
  let size=0;const parts=[];q.on('data',d=>{size+=d.length;if(size<=300000)parts.push(d)});
  q.on('end',()=>{if(size>300000)return no(413,'too large');let b,v;try{b=JSON.parse(Buffer.concat(parts).toString('utf8'));v={w:String(b.w).slice(0,60)};if(b.p!=null){if(typeof b.p!='string'||JSON.parse(b.p).id!==id)throw 0;v.p=b.p}if(b.x)v.x=true}catch{return no(400,'bad piece')}
    const was=lib.get(id);lib.set(id,v);try{keep()}catch(e){was?lib.set(id,was):lib.delete(id);console.error('Could not write library.json:',e.message);return no(500,'not saved')}
    open.forEach(r=>send(r,{path:'/'+id,data:v}));later(5000);no(200,'saved')})}

link().then(()=>http.createServer((q,s)=>{let p;try{p=decodeURIComponent(new URL(q.url,'http://x').pathname)}catch{s.writeHead(400);return s.end()}
  if(p=='/api/library'&&q.method=='GET'){s.writeHead(200,{'content-type':'text/event-stream','cache-control':'no-store'});send(s,{path:'/',data:Object.fromEntries(lib)});open.add(s);s.on('close',()=>open.delete(s));return}
  if(p.startsWith('/api/library/')&&q.method=='PUT')return change(q,s,p.slice(13));
  if(q.method!='GET'&&q.method!='HEAD'){s.writeHead(405);return s.end()}
  const name=p=='/'?'index.html':p.slice(1),type=TYPES[path.extname(name).toLowerCase()];
  if(!type||!/^[\w-][\w.-]*$/.test(name)||name=='server.js'){s.writeHead(404);return s.end('Not found')} // only plain files of the site itself
  fs.readFile(path.join(ROOT,name),(e,d)=>{if(e){s.writeHead(404);return s.end('Not found')}s.writeHead(200,{'content-type':type,'cache-control':'no-cache'});s.end(q.method=='HEAD'?'':d)})
}).on('error',e=>{console.error(e.code=='EADDRINUSE'?`Port ${PORT} is already in use. The server may be running in another window.`:e.message);process.exit(1)})
.listen(PORT,HOST,()=>{console.log(`\nCantabile is running. Keep this window open.\n\n  On this computer:   http://localhost:${PORT}`);
  for(const [n,L] of Object.entries(os.networkInterfaces()))for(const a of L)if(a.family=='IPv4'&&!a.internal&&!a.address.startsWith('169.254'))console.log(`  On other devices:   http://${a.address}:${PORT}   (${n})`);console.log('\nOther devices must be on the same Wi-Fi.'+(linked?' The GitHub site shows changes a few minutes later.':'')+'\n')}));
