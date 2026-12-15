from playwright.sync_api import sync_playwright
from pathlib import Path
import zipfile,sys
url='https://appassets.androidplatform.net/Onda.html'
ht=zipfile.ZipFile(sys.argv[1]).read('assets/Onda.html')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--use-fake-device-for-media-stream','--use-file-for-fake-audio-capture='+str(Path('silent.wav').resolve())])
 t=b.new_page(viewport=dict(width=360,height=720),permissions=['microphone'],is_mobile=True,has_touch=True)
 t.on('pageerror',lambda e:print(e.stack[:250]))
 t.add_init_script("window.calls=[];window.OndaExport={shazam(){calls.push('shazam')},identify(){calls.push('google')},openGoogle(){calls.push('manual')},micSettings(){calls.push('settings')}}")
 t.route(url,lambda r:r.fulfill(body=ht,content_type='text/html'));t.goto(url)
 t.set_default_timeout(3500)
 t.click('text=Identificar canción');t.screenshot(path='v13start.png');print('dialog dimensions',t.evaluate('[box.clientWidth,box.scrollWidth,box.clientHeight,box.scrollHeight]'))
 t.click('text=Identificar con Google');t.click('text=Abrir Google manualmente');t.click('text=Abrir Shazam');assert t.evaluate('calls')==['google','manual','shazam']
 t.evaluate("""()=>{window.original=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);navigator.mediaDevices.getUserMedia=async()=>{throw new DOMException('permission denied','NotAllowedError')}}""")
 t.click('text=Reconocer en mi biblioteca');t.get_by_role('button',name='Ajustes de ONDA').click();print('denial',t.inner_text('#box'),t.evaluate('calls'));t.screenshot(path='v13denied.png')
 t.evaluate("()=>{navigator.mediaDevices.getUserMedia=original}");t.click('text=Reintentar en mi biblioteca');t.wait_for_selector('#levelMeter:visible');t.screenshot(path='v13listen.png')
 t.wait_for_selector('text=No se escucha música',timeout=14000);print('silent',t.inner_text('#box'),t.evaluate('!!activeStream'));t.screenshot(path='v13silent.png')
 t.click('text=Reintentar en mi biblioteca');t.wait_for_selector('#levelMeter:visible');t.click('#box button:has-text("Cerrar")');t.wait_for_timeout(200);print('cancel',t.evaluate('[box.open,!!activeStream,!!currentCapture]'))
