const CACHE = 'voj-work-demo-v4.5.0'
const root = new URL('./', self.location.href)
const shell = ['', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png']
self.addEventListener('install', event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE)
    await cache.addAll(shell.map(path=>new Request(new URL(path, root), {cache:'reload'})))
    await self.skipWaiting()
  })())
})
self.addEventListener('activate', event=>{
  event.waitUntil((async()=>{
    for(const name of await caches.keys()){
      if(name.startsWith('voj-work-demo-')&&name!==CACHE)await caches.delete(name)
    }
    await self.clients.claim()
  })())
})
self.addEventListener('fetch', event=>{
  const url=new URL(event.request.url)
  if(event.request.method!=='GET'||!url.href.startsWith(root.href))return
  const path=url.pathname.slice(root.pathname.length)
  // Fetch one city on demand. Only versioned public artwork is cached here.
  if(path==='panorama/community-4.webp'||/^panorama\/(?:topolya|obecse|zenta|ada|szabadka|together|neighbors)-1\.webp$/.test(path)){
    event.respondWith((async()=>{
      const cache=await caches.open(CACHE)
      const key=new URL(path,root)
      const stored=await cache.match(key)
      if(stored)return stored
      const response=await fetch(event.request)
      if(response.ok)await cache.put(key,response.clone()).catch(()=>{})
      return response
    })())
    return
  }
  if(!shell.includes(path)&&path!=='index.html')return
  const key=new URL(path==='index.html'?'':path,root)
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE)
    const stored=await cache.match(key)
    if(path&&path!=='index.html'&&stored)return stored
    try{
      const response=await fetch(event.request,{cache:'no-cache'})
      if(response.ok){
        await cache.put(key,response.clone()).catch(()=>{})
        return response
      }
      return stored||response
    }catch{
      return stored||Response.error()
    }
  })())
})
