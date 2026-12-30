const BOX='training-guillotine-3',FILES=['./','rubik.ttf','heebo.ttf','poster.jpg','video.mp4'];
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k.startsWith('training-guillotine-')&&k!==BOX)await caches.delete(k);
  await self.clients.claim()})()));
let work;
const keep=async()=>{const box=await caches.open(BOX);
  for(const f of FILES)if(!await box.match(f))await box.add(new Request(f,{cache:'no-cache'}))};
// A new version is fetched whole before it takes over, so a phone that kept the old one always has a film that works.
self.addEventListener('install',e=>e.waitUntil(keep().then(()=>self.skipWaiting())));
self.addEventListener('message',e=>{if(e.data!=='keep')return;
  work=work||keep().finally(()=>{work=null});
  e.waitUntil(work.then(()=>e.source.postMessage('kept'),()=>e.source.postMessage('failed')))});
const part=async(r,range)=>{const all=await r.blob(),m=/bytes=(\d*)-(\d*)/.exec(range);
  if(!m)return r;
  const from=m[1]?+m[1]:Math.max(0,all.size-+m[2]),to=m[1]&&m[2]?Math.min(+m[2],all.size-1):all.size-1;
  if(from>=all.size)return new Response(null,{status:416,headers:{'Content-Range':`bytes */${all.size}`}});
  return new Response(all.slice(from,to+1,'video/mp4'),{status:206,headers:{'Content-Type':'video/mp4','Accept-Ranges':'bytes','Content-Length':String(to-from+1),'Content-Range':`bytes ${from}-${to}/${all.size}`}})};
self.addEventListener('fetch',e=>{const q=e.request,u=new URL(q.url);
  if(q.method!=='GET'||u.origin!==location.origin)return;
  e.respondWith((async()=>{const box=await caches.open(BOX);
    if(q.mode==='navigate'){                       // the page itself: newest when there is a connection, the kept one when not
      try{const r=await fetch(q.url,{cache:'no-cache'});if(r.ok)await box.put('./',r.clone());return r}catch{return await box.match('./')||Response.error()}}
    const have=await box.match(q.url);
    if(!have)return fetch(q);
    const range=q.headers.get('range');return range?part(have,range):have})())});
