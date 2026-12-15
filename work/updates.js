const currentVersion=5
let available=null,checking=false,updating=false,updateText='Busca nuevas versiones sin enviar tu biblioteca.',snapInfo=null,backupBusy=false,libraryLoaded=false
const changes=[['1.4','Avisos de actualización, descarga verificada y recuperación de biblioteca.'],['1.3','Medidor de audio y permisos del micrófono.'],['1.2','Identificación de canciones.'],['1.1','Compartir ONDA desde Android.'],['1.0','Reproductor y playlists locales.']]
function transaction(run){
 return new Promise((ok,fail)=>{
  if(!libraryLoaded||!db)return fail(Error())
  const tx=db.transaction('data','readwrite')
  tx.oncomplete=()=>ok();tx.onabort=()=>fail(Error())
  try{run(tx.objectStore('data'),tx)}catch(e){tx.abort();fail(e)}
 })
}
function rememberPlayback(){try{localStorage.ondaPlayback=JSON.stringify({random,loop,volume:a.volume})}catch{}}
function snapshot(){
 return {l:lists,x:songs.slice(6),prefs:{localOnly,random,loop,volume:a.volume}}
}
function stamp(data){return {date:Date.now(),count:data.l.length-1,items:data.x.length+6}}
async function backup(){
 const data=snapshot(),meta=stamp(data)
 await transaction(s=>{s.put(data,'snapshot');s.put(meta,'snapshotInfo');s.put(data,'library')})
 snapInfo=meta
}
async function restore(){
 if(!snapInfo||backupBusy||updating||!confirm('¿Recuperar esta copia? Se guardará la biblioteca actual para poder deshacer el cambio.'))return
 backupBusy=true
 const before=snapshot();let restored
 try{
  await transaction((s,tx)=>{
   const read=s.get('snapshot')
   read.onsuccess=()=>{
    const v=read.result
    if(!v||!Array.isArray(v.x)||!v.l?.length||v.l.some(l=>!Array.isArray(l.ids)||l.ids.some(i=>!Number.isInteger(i)||i<0||i>=6+v.x.length))){tx.abort();return}
    restored=v.prefs;s.put(v,'library');s.put(before,'snapshot');s.put(stamp(before),'snapshotInfo')
   }
  })
  try{if(restored){localStorage.ondaSources=restored.localOnly?'local':'web';localStorage.ondaPlayback=JSON.stringify(restored)}}catch{}
  location.reload()
 }catch{backupBusy=false;alert('No se pudo recuperar la copia. La biblioteca anterior se conserva.')}
}
function updatesMenu(){
 const status=snapInfo?new Date(snapInfo.date).toLocaleString('es')+' · '+snapInfo.count+' playlists · '+snapInfo.items+' pistas':'Aún no hay copia interna.'
 popup('<div id=updatesPanel><small>ONDA 1.4 · Android</small><h2>Actualizaciones</h2><p role=status>'+esc(updateText)+'</p>'+
 (available&&!updating&&!checking?btn('download','beginUpdate()','Actualizar ahora','solid'):'')+
 (!updating&&!checking?btn('refresh-cw','checkVersion()','Buscar actualizaciones'):'')+
 '<label style="width:100%;font-size:14px"><input id=autoCheck type=checkbox style="width:auto" '+(localStorage.ondaCheck==='off'?'':'checked')+'>Consultar al abrir, una vez al día</label><small>Solo se consulta la versión pública. Android te pedirá confirmar la instalación.</small><h2>Respaldo local</h2><p>'+esc(status)+'</p><small>Antes de descargar, ONDA guarda todas las listas, favoritos, archivos, enlaces y preferencias. La copia interna se borra si desinstalas la app.</small>'+
 (backupBusy?'<p>Guardando…</p>':!updating?btn('save','manualBackup()','Guardar copia interna')+(snapInfo?btn('history','restore()','Recuperar copia'):'')+btn('archive','exportAll()','Exportar biblioteca ZIP'):'')+
 '<details><summary>Historial de versiones</summary>'+changes.map(([v,t])=>'<p><b>'+v+'</b> '+t+'</p>').join('')+'</details></div>')
 autoCheck.onchange=()=>{localStorage.ondaCheck=autoCheck.checked?'on':'off'}
}
function refreshUpdates(){
 const banner=document.getElementById('updateNotice')
 if(banner)banner.innerHTML=updating||available||updateText.startsWith('Abre el APK')?btn('download','updatesMenu()',updating?'Actualizando…':updateText.startsWith('Abre el APK')?'APK guardado · Ver pasos':'ONDA '+available.version+' disponible','on'):''
 if(box.open&&document.getElementById('updatesPanel'))updatesMenu()
 icons()
}
function checkVersion(){
 if(updating||checking)return
 checking=true;updateText='Comprobando versión…';refreshUpdates()
 OndaUpdates.check()
}
function ondaUpdate(type,msg){
 checking=false
 if(type==='current'||type==='available'){
  const info=JSON.parse(msg)
  available=Number.isInteger(info.code)&&info.code>currentVersion?info:null
  updateText=available?'Nueva versión '+info.version+' · '+info.notes:'Tienes la última versión.'
  localStorage.ondaCheckedAt=Date.now()
  localStorage.ondaOffer=JSON.stringify(available)
 }else{
  updating=false;updateText=msg
 }
 refreshUpdates()
}
async function manualBackup(){
 if(backupBusy||updating)return
 backupBusy=true;refreshUpdates()
 try{await backup();updateText='Copia interna guardada.'}
 catch{updateText='No se guardó la copia. Comprueba el espacio libre.'}
 finally{backupBusy=false;refreshUpdates()}
}
async function beginUpdate(){
 if(!available||backupBusy||checking||updating)return
 updating=true;backupBusy=true;updateText='Respaldando la biblioteca completa…';refreshUpdates()
 try{
  await backup()
  backupBusy=false;updateText='Respaldo listo. Descargando y verificando el APK…';refreshUpdates()
  OndaUpdates.download()
 }catch{
  updating=false;backupBusy=false;updateText='Actualización detenida. No se pudo guardar el respaldo. Revisa el espacio libre.';refreshUpdates()
 }
}
function exportAll(){
 if(!libraryLoaded)return
 if(songs.reduce((sum,o)=>sum+(o.file?.size||0),0)>505*1024*1024)return alert('La biblioteca supera el límite de importación ZIP. Exporta selecciones más pequeñas desde Biblioteca.')
 shareMenu(true)
}
async function initUpdates(existing){
 libraryLoaded=true
 if(!window.OndaUpdates)return
 const meta=db.transaction('data').objectStore('data').get('snapshotInfo')
 meta.onsuccess=async()=>{
  snapInfo=meta.result||null
  if(existing&&!snapInfo){
   backupBusy=true
   try{await backup()}catch{updateText='No se pudo crear la primera copia. Comprueba el espacio libre.'}
   backupBusy=false
  }
  if(localStorage.ondaCheck==='off')return
  let last=Number(localStorage.ondaCheckedAt)||0
  let old=JSON.parse(localStorage.ondaOffer||'null')
  if(old?.code>currentVersion){available=old;updateText='Nueva versión '+old.version+' · '+old.notes;refreshUpdates()}
  if(available||Date.now()-last>=86400000||last>Date.now())checkVersion()
 }
}
