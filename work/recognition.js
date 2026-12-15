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
let attempt=0,activeStream=null,currentCapture
function endMic(){
 const c=currentCapture
 currentCapture=null
 activeStream?.getTracks().forEach(t=>t.stop());activeStream=null
 if(c){
  clearTimeout(c.timer);clearInterval(c.tick);c.resolve?.()
  c.node?.disconnect();c.source?.disconnect()
  c.ctx.close().catch(()=>{})
 }
}
function cancelListen(){attempt++;endMic()}
box.addEventListener('close',()=>{if(!box.open)cancelListen()})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&activeStream){cancelListen();box.close()}})
function externalIdentify(manual=false){
 a.pause();sample.pause()
 if(manual&&window.OndaExport?.openGoogle)OndaExport.openGoogle()
 else if(window.OndaExport?.identify)OndaExport.identify()
 else window.open('https://www.shazam.com/','_blank','noopener')
}
function externalButton(){
 return btn('globe','externalIdentify()',window.OndaExport?.identify?'Identificar con Google':'Abrir Shazam','solid')
}
function identify(){
 const n=songs.filter(o=>o.file).length
 popup('<h2>¿Qué está sonando?</h2><p>Para música nueva, el servicio que elijas usa su micrófono y muestra el título y el artista.</p>'+externalButton()+
 (window.OndaExport?.openGoogle?'<small>Si Google no empieza a escuchar, abre Google y toca el micrófono y «Buscar canción».</small>'+btn('external-link','externalIdentify(true)','Abrir Google manualmente'):'')+
 (window.OndaExport?.shazam?btn('audio-lines','a.pause();sample.pause();OndaExport.shazam()','Abrir Shazam'):'')+
 '<hr><b>Solo archivos de ONDA</b><small>'+n+' archivos importados y 6 pistas incluidas. Los enlaces de YouTube y Audius quedan fuera. La muestra de 8 segundos se procesa aquí y se descarta.</small>'+btn('mic','listenHere()','Reconocer en mi biblioteca'))
}
function micFailure(title,tip,settings=false){
 popup('<h2>'+title+'</h2><p>'+tip+'</p>'+externalButton()+
 (settings&&window.OndaExport?.micSettings?btn('settings','OndaExport.micSettings()','Ajustes de ONDA'):'')+
 btn('mic','listenHere()','Reintentar en mi biblioteca'))
}
async function listenHere(){
 endMic()
 const id=++attempt
 a.pause();sample.pause()
 popup('<h2 id="micStatus" role="status">Esperando permiso…</h2><progress id="levelMeter" aria-label="Nivel del micrófono" hidden max="1" value="0" style="width:100%;accent-color:var(--m)"></progress><small id="micHint">Al cerrar se cancela la escucha.</small>')
 try{
  if(!navigator.mediaDevices?.getUserMedia)return micFailure('Micrófono no disponible','En Android actualiza Android System WebView. En la web usa una conexión HTTPS.')
  const ctx=new AudioContext()
  const c=currentCapture={ctx}
  ctx.resume().catch(()=>{})
  c.timer=setTimeout(()=>{
   if(id!==attempt)return
   cancelListen()
   micFailure('Sin respuesta del micrófono','Comprueba el permiso de ONDA y el acceso general al micrófono de Android.',true)
  },20000)
  const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}})
  if(id!==attempt||document.hidden||!box.open){stream.getTracks().forEach(t=>t.stop());if(id===attempt){endMic();box.close()}return}
  clearTimeout(c.timer);activeStream=stream
  const pcm=new Float32Array(8*ctx.sampleRate)
  let pos=0,energy=0
  c.source=ctx.createMediaStreamSource(stream)
  c.node=ctx.createScriptProcessor(2048,1,1)
  const done=new Promise(resolve=>{c.resolve=resolve})
  c.node.onaudioprocess=e=>{
   if(id!==attempt||!activeStream)return
   const data=e.inputBuffer.getChannelData(0).subarray(0,pcm.length-pos)
   pcm.set(data,pos);pos+=data.length
   let rms=0
   for(let j=0;j<data.length;j++)rms+=data[j]*data[j]
   energy+=rms
   levelMeter.value=Math.min(1,Math.sqrt(rms/data.length)*14)
   if(pos>=pcm.length)c.resolve()
  }
  c.source.connect(c.node);c.node.connect(ctx.destination)
  ctx.resume().catch(()=>{})
  levelMeter.hidden=false;micHint.textContent='Acerca el teléfono a la música. Cerrar detiene el micrófono.'
  const update=()=>{if(id===attempt)micStatus.textContent='Escuchando · '+Math.ceil((pcm.length-pos)/ctx.sampleRate)+' s'}
  update();c.tick=setInterval(update,250);c.timer=setTimeout(c.resolve,11000)
  await done
  if(id!==attempt)return
  const rate=ctx.sampleRate
  endMic();levelMeter.hidden=true
  if(pos<rate*6)return micFailure('La captura se interrumpió','Cierra otras aplicaciones que usen el micrófono y mantén ONDA en pantalla.')
  if(Math.sqrt(energy/pos)<.00025)return micFailure('No se escucha música','Acerca el teléfono al altavoz y comprueba que el acceso al micrófono de Android esté activo.',true)
  micStatus.textContent='Analizando…';micHint.textContent='El micrófono ya está apagado.'
  const offline=new OfflineAudioContext(1,Math.floor(8000*pos/rate),8000)
  const input=offline.createBuffer(1,pos,rate)
  input.copyToChannel(pcm.subarray(0,pos),0)
  const src=offline.createBufferSource();src.buffer=input;src.connect(offline.destination);src.start()
  const raw=(await offline.startRendering()).getChannelData(0)
  const queries=[0,128,256,384].map(offset=>fingerprint(raw.subarray(offset)))
  const scored=[],local=songs.filter(o=>!o.aid&&!o.yt)
  for(const [index,o] of local.entries()){
   if(id!==attempt)return
   micStatus.textContent='Comparando · '+(index+1)+' de '+local.length
   try{
    if(!fingerprints.has(o)){
     const buf=o.file?await o.file.arrayBuffer():await (await fetch(o.u)).arrayBuffer()
     if(id!==attempt)return
     fingerprints.set(o,await decodePrint(buf))
    }
    const ref=fingerprints.get(o)
    scored.push({i:songs.indexOf(o),d:Math.min(...queries.map(query=>distance(ref,query)))})
   }catch{}
   await new Promise(resolve=>setTimeout(resolve,5))
  }
  if(id!==attempt)return
  scored.sort((a,b)=>a.d-b.d)
  const best=scored[0]
  if(!best)return micFailure('Sin archivos compatibles','No se pudieron decodificar las pistas. Prueba importando un MP3.')
  if(best.d>.40||(scored[1]&&scored[1].d-best.d<.025)){
   micFailure('Sin coincidencia clara','Se compararon '+scored.length+' de '+local.length+' pistas locales. Si no tienes la grabación, usa la opción externa.');return
  }
  let o=songs[best.i]
  popup('<small>Posible coincidencia local</small><h2>'+esc(o.t)+'</h2><p>'+esc(o.r)+'</p>'+btn('play','box.close();start('+best.i+')','Escuchar','solid')+btn('list-plus','add('+best.i+')','Añadir a playlist'))
 }catch(e){
  if(id!==attempt)return
  endMic()
  if(['NotAllowedError','SecurityError'].includes(e.name))micFailure('Permiso de micrófono denegado','En Ajustes de ONDA revisa Permisos y Micrófono.',true)
  else if(['NotReadableError','NotFoundError'].includes(e.name))micFailure('Micrófono ocupado o desconectado','Comprueba la entrada de audio o cierra otras aplicaciones que usen el micrófono.')
  else micFailure('Error al procesar el audio','Vuelve a intentarlo con ONDA en primer plano o usa el servicio externo.')
 }
}
