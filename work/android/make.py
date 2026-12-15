import re
s=open('../../output/Onda.html').read()
s=re.sub('<link rel="manifest".*?<title>',"""<meta http-equiv="Content-Security-Policy" content="default-src 'none';script-src 'unsafe-inline';style-src 'unsafe-inline';img-src data: blob:;media-src https: data: blob:;connect-src data: https: blob: data:;worker-src blob:"><title>""",s,count=1)
s=s.replace("const hosted=location.protocol.startsWith('http')","const hosted=false").replace('if(standalone)installBtn.hidden=true','installBtn.hidden=true')
s=s.replace('<a href="Onda.html" download style="color:var(--m)">Descargar ONDA</a>','')
s=s.replace("function watch(i){","function watch(i){window.open('https://www.youtube.com/watch?v='+videos[i][2],'_blank');return;").replace('Ver aquí','YouTube ↗')
s=re.sub(r'function download\(blob,name\).*?\n',"""async function download(blob,name){
if(!OndaExport.begin())return alert('No se puede iniciar la descarga')
for(let j=0;j<blob.size;j+=120000){
let data=new Uint8Array(await blob.slice(j,j+120000).arrayBuffer()),v=''
for(let k=0;k<data.length;k+=8000)v+=String.fromCharCode(...data.subarray(k,k+8000))
if(!OndaExport.append(btoa(v)))return alert('Error al guardar')
}
OndaExport.finish(name.endsWith('.zip'))
}
""",s)
open('assets/Onda.html','w').write(s)
s=s.replace("+'<small>PLAYLISTS", """+btn('share-2','sendInstaller()','Compartir ONDA')+'<small>PLAYLISTS""")
s=s.replace("function shareMenu(all=false){","""function sendInstaller(){
 popup('<h2>Compartir ONDA</h2><p>ONDA 1.4 · Android 8 o posterior</p><p>Solo se enviará el instalador ONDA.apk. Tu música, tus enlaces y tus playlists se quedan en tu dispositivo.</p><small>Elige Quick Share o una aplicación que acepte archivos APK.</small>'+btn('send','box.close();OndaExport.shareApp()','Elegir destino','solid'))
}
function shareMenu(all=false){""")
assert 'Compartir ONDA' in s and 'sendInstaller()' in s
open('assets/Onda.html','w').write(s)
