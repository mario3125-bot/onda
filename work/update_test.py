from playwright.sync_api import sync_playwright
from pathlib import Path
from zipfile import ZipFile
import sys
old=ZipFile(sys.argv[1]).read('assets/Onda.html')
new=ZipFile(sys.argv[2]).read('assets/Onda.html')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 t=b.new_page(viewport={'width':360,'height':740},is_mobile=True)
 errors=[]
 t.on('pageerror',lambda e:errors.append(str(e)))
 t.on('dialog',lambda d:d.accept())
 t.set_default_timeout(6000)
 def wait(expr):
  for _ in range(70):
   if t.evaluate(expr):return
   t.wait_for_timeout(100)
  raise AssertionError((expr,errors))
 url='https://appassets.androidplatform.net/Onda.html'
 source=old
 t.route(url,lambda r:r.fulfill(body=source,content_type='text/html'))
 t.goto(url);wait('db!=null')
 t.set_input_files('#files','work/1.mp3')
 wait('songs.length===7')
 t.evaluate("""()=>{songs.push({t:"YouTube",r:"Cantante",p:1,yt:"ca48oMV59LU",g:"Video",s:"YouTube"},{t:"Pista",r:"Autor",p:1,aid:"abcd",g:"Pop",s:"Audius"})
 lists=[{name:'Favoritos',ids:[6,7]},{name:'Viaje',ids:[8,7,6,1]},{name:'Vacía',ids:[]}];save()}""")
 t.wait_for_timeout(300)
 source=new
 t.add_init_script("""window.checks=0;window.downloads=0;window.OndaUpdates={check(){checks++;setTimeout(()=>ondaUpdate('current','{"code":5,"version":"1.4"}'),10)},download(){downloads++}}""")
 t.reload();wait('window.checks===1')
 wait('snapInfo&&libraryLoaded&&!checking')
 state=t.evaluate('JSON.stringify(lists)');print(state)
 assert t.evaluate('songs.length===9&&lists[1].ids.join()==="8,7,6,1"&&songs[6].file.size>100&&songs[7].yt&&songs[8].aid==="abcd"')
 t.click('#mobile button');t.click('dialog button:has-text("Actualizaciones")');assert 'última versión' in t.inner_text('dialog')
 t.click('text=Exportar biblioteca ZIP');assert t.locator('#pick input').count()==9
 t.keyboard.press('Escape')
 t.evaluate("""ondaUpdate('available',JSON.stringify({code:6,version:'1.5',notes:'Test'}))""")
 t.click('#updateNotice button')
 t.evaluate("window.good=backup;backup=async()=>{throw Error()};void 0")
 t.click('text=Actualizar ahora');t.wait_for_selector("text=Actualización detenida",strict=False)
 assert t.evaluate('downloads===0')
 t.evaluate('backup=window.good;void 0')
 t.click('text=Actualizar ahora');wait('downloads===1')
 t.evaluate("""ondaUpdate('saved','Abre el APK')""")
 t.evaluate("lists[1].ids=[];save()")
 t.click('text=Recuperar copia');t.wait_for_timeout(800);wait('libraryLoaded&&snapInfo&&lists[1].ids.length===4')
 assert t.evaluate('JSON.stringify(lists)')==state
 t.evaluate('start(6)');wait('a.currentTime>0')
 print("migration, rollback, playback OK",errors);assert not errors
