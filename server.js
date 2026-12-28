/* Your own server: it shows the site and keeps the pieces everyone edits in library.json, next to this file.
   Start it with start.bat, or "node server.js". It needs nothing but Node. Anyone who can open the site can edit. */
const http=require('http'),fs=require('fs'),path=require('path'),os=require('os');
const PORT=+process.env.PORT||8000,HOST=process.env.HOST||'0.0.0.0',ROOT=__dirname,FILE=path.join(ROOT,'library.json');
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.ico':'image/x-icon'};

let lib=new Map;
if(fs.existsSync(FILE)){try{lib=new Map(Object.entries(JSON.parse(fs.readFileSync(FILE,'utf8'))))}catch{console.error('library.json cannot be read. Repair it or move it away, then start again. Nothing was changed.');process.exit(1)}}
// write beside the old file first, so that a power cut cannot leave half a library
const keep=()=>{fs.writeFileSync(FILE+'.tmp',JSON.stringify(Object.fromEntries(lib),null,1));fs.renameSync(FILE+'.tmp',FILE)};

const open=new Set,send=(r,d)=>r.write('event: put\ndata: '+JSON.stringify(d)+'\n\n');
setInterval(()=>open.forEach(r=>r.write(': still here\n\n')),25000);

function change(q,s,id){
  const no=(c,t)=>{s.writeHead(c,{'content-type':'text/plain'});s.end(t)};
  if(!/^[\w-]{1,80}$/.test(id)||id=='__proto__'||!lib.has(id)&&lib.size>=3000)return no(400,'bad id');
  if(!/^application\/json/.test(q.headers['content-type']||''))return no(415,'json only'); // also keeps other websites from writing here
  let size=0;const parts=[];q.on('data',d=>{size+=d.length;if(size<=300000)parts.push(d)});
  q.on('end',()=>{if(size>300000)return no(413,'too large');let b,v;try{b=JSON.parse(Buffer.concat(parts).toString('utf8'));v={w:String(b.w).slice(0,60)};if(b.p!=null){if(typeof b.p!='string'||JSON.parse(b.p).id!==id)throw 0;v.p=b.p}if(b.x)v.x=true}catch{return no(400,'bad piece')}
    const was=lib.get(id);lib.set(id,v);try{keep()}catch(e){was?lib.set(id,was):lib.delete(id);console.error('Could not write library.json:',e.message);return no(500,'not saved')}
    open.forEach(r=>send(r,{path:'/'+id,data:v}));no(200,'saved')})}

http.createServer((q,s)=>{let p;try{p=decodeURIComponent(new URL(q.url,'http://x').pathname)}catch{s.writeHead(400);return s.end()}
  if(p=='/api/library'&&q.method=='GET'){s.writeHead(200,{'content-type':'text/event-stream','cache-control':'no-store'});send(s,{path:'/',data:Object.fromEntries(lib)});open.add(s);s.on('close',()=>open.delete(s));return}
  if(p.startsWith('/api/library/')&&q.method=='PUT')return change(q,s,p.slice(13));
  if(q.method!='GET'&&q.method!='HEAD'){s.writeHead(405);return s.end()}
  const name=p=='/'?'index.html':p.slice(1),type=TYPES[path.extname(name).toLowerCase()];
  if(!type||!/^[\w-][\w.-]*$/.test(name)||name=='server.js'){s.writeHead(404);return s.end('Not found')} // only plain files of the site itself
  fs.readFile(path.join(ROOT,name),(e,d)=>{if(e){s.writeHead(404);return s.end('Not found')}s.writeHead(200,{'content-type':type,'cache-control':'no-cache'});s.end(q.method=='HEAD'?'':d)})
}).on('error',e=>{console.error(e.code=='EADDRINUSE'?`Port ${PORT} is already in use. The server may be running in another window.`:e.message);process.exit(1)})
.listen(PORT,HOST,()=>{console.log(`\nCantabile is running. Keep this window open.\n\n  On this computer:   http://localhost:${PORT}`);
  for(const [n,L] of Object.entries(os.networkInterfaces()))for(const a of L)if(a.family=='IPv4'&&!a.internal&&!a.address.startsWith('169.254'))console.log(`  On other devices:   http://${a.address}:${PORT}   (${n})`);console.log('\nOther devices must be on the same Wi-Fi.\n')});
