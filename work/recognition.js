// Audio local a 8 kHz. Cada cuadro guarda cambios relativos de energía entre bandas.
const fingerprints=new WeakMap()
function fingerprint(pcm){
 const N=1024,x=new Float32Array(N),y=new Float32Array(N),bits=[],prev=new Float64Array(32)
 const rev=new Uint16Array(N),win=new Float32Array(N),cos=new Float32Array(N),sin=new Float32Array(N)
 for(let i=0;i<N;i++){
  rev[i]=(rev[i>>1]>>1)|((i&1)<<9)
  win[i]=.5-.5*Math.cos(i*2*Math.PI/N);cos[i]=Math.cos(i*2*Math.PI/N);sin[i]=-Math.sin(i*2*Math.PI/N)
 }
 let last=0
 for(let t=0;t+N<=pcm.length;t+=512){
  for(let i=0;i<N;i++)x[rev[i]]=pcm[t+i]*win[i]
  y.fill(0)
  for(let m=1;m<N;m*=2)for(let j=0;j<N;j+=m*2)for(let k=0;k<m;k++){
   let a=j+k,b=a+m,u=k*N/(2*m),r=x[b]*cos[u]-y[b]*sin[u],s=x[b]*sin[u]+y[b]*cos[u]
   x[b]=x[a]-r;y[b]=y[a]-s;x[a]+=r;y[a]+=s
  }
  let code=0,lo=15
  for(let b=0;b<32;b++){
   let hi=Math.round(15*Math.pow(30,(b+1)/32)),sum=1e-10
   for(;lo<hi;lo++)sum+=x[lo]*x[lo]+y[lo]*y[lo]
   let power=Math.log(sum),delta=power-prev[b]
   if(b&&delta>last)code|=1<<(b-1)
   prev[b]=power;last=delta
  }
  bits.push(code)
 }
 return Int32Array.from(bits)
}
function distance(ref,query){
 let min=Infinity
 for(let offset=0;offset<=ref.length-query.length;offset++){
  let sum=0
  for(let i=2;i<query.length-2;i++){
   let v=ref[i+offset]^query[i]
   v-=(v>>>1)&0x55555555;v=(v&0x33333333)+((v>>>2)&0x33333333)
   sum+=(((v+(v>>>4))&0x0f0f0f0f)*0x01010101)>>>24
  }
  min=Math.min(min,sum)
 }
 return min/((query.length-4)*31)
}
async function decodePrint(buf){
 const ctx=new OfflineAudioContext(1,1,8000)
 const decoded=await ctx.decodeAudioData(buf)
 return fingerprint(decoded.getChannelData(0))
}
let attempt=0,activeStream,stopTimer,progressTimer
function endMic(){
 clearTimeout(stopTimer);clearInterval(progressTimer)
 activeStream?.getTracks().forEach(t=>t.stop());activeStream=null
}
box.addEventListener('close',()=>{attempt++;endMic()})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&activeStream){attempt++;endMic();box.close()}})
function externalIdentify(){
 a.pause();sample.pause();box.close()
 if(window.OndaExport?.identify)OndaExport.identify()
 else window.open('https://www.shazam.com/','_blank','noopener')
}
function externalButton(){
 return btn('globe','externalIdentify()',window.OndaExport?.identify?'Buscar con Google':'Abrir Shazam')
}
function identify(){
 popup('<h2>¿Qué está sonando?</h2><p>Para descubrir música nueva, abre el servicio externo. Allí se usa el micrófono y se muestra el resultado.</p>'+externalButton()+'<hr><p>Para identificar tus archivos, acerca el teléfono a la música durante 8 segundos. ONDA procesa la muestra en este dispositivo y la descarta.</p>'+btn('mic','listenHere()','Reconocer en mi biblioteca','solid'))
}
async function listenHere(){
 const id=++attempt
 a.pause();sample.pause()
 popup('<h2 id="micStatus" role="status">Esperando permiso…</h2><small>Al cerrar se cancela la escucha.</small>')
 try{
  const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}})
  if(id!==attempt||document.hidden||!box.open){stream.getTracks().forEach(t=>t.stop());return}
  activeStream=stream
  const rec=new MediaRecorder(stream),parts=[]
  const done=new Promise((ok,fail)=>{rec.ondataavailable=e=>parts.push(e.data);rec.onstop=ok;rec.onerror=fail})
  let n=8
  micStatus.textContent='Escuchando · 8 s'
  rec.start()
  progressTimer=setInterval(()=>{if(id===attempt&&n>1)micStatus.textContent='Escuchando · '+(--n)+' s'},1000)
  stopTimer=setTimeout(()=>{if(rec.state==='recording')rec.stop();endMic()},8000)
  await done
  if(id!==attempt)return
  endMic()
  micStatus.textContent='Analizando…'
  const query=await decodePrint(await new Blob(parts,{type:rec.mimeType}).arrayBuffer())
  if(query.length<80)throw Error()
  const scored=[],local=songs.filter(o=>!o.aid&&!o.yt)
  for(const o of local){
   if(id!==attempt)return
   micStatus.textContent='Comparando · '+(local.indexOf(o)+1)+' de '+local.length
   try{
    if(!fingerprints.has(o)){
     const buf=o.file?await o.file.arrayBuffer():await (await fetch(o.u)).arrayBuffer()
     if(id!==attempt)return
     fingerprints.set(o,await decodePrint(buf))
    }
    scored.push({i:songs.indexOf(o),d:distance(fingerprints.get(o),query)})
   }catch{}
   await new Promise(resolve=>setTimeout(resolve,5))
  }
  if(id!==attempt)return
  scored.sort((a,b)=>a.d-b.d)
  const best=scored[0]
  if(!best||best.d>.37||(scored[1]&&scored[1].d-best.d<.025)){
   popup('<h2>Sin coincidencia clara</h2><p>Prueba con menos ruido. Si la canción no está en tu biblioteca, usa la búsqueda externa.</p>'+externalButton()+btn('mic','listenHere()','Reintentar'));return
  }
  let o=songs[best.i]
  popup('<small>Posible coincidencia local</small><h2>'+esc(o.t)+'</h2><p>'+esc(o.r)+'</p>'+btn('play','box.close();start('+best.i+')','Escuchar','solid')+btn('list-plus','add('+best.i+')','Añadir a playlist'))
 }catch(e){
  if(id!==attempt)return
  endMic()
  popup('<h2>No se pudo identificar</h2><p>Comprueba el permiso del micrófono y que esté disponible.</p>'+externalButton()+btn('mic','listenHere()','Reintentar'))
 }
}
