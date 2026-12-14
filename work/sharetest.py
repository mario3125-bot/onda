from playwright.sync_api import sync_playwright
import zipfile
z=zipfile.ZipFile('output/ONDA.apk')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 t=b.new_page(viewport={'width':360,'height':780});t.set_default_timeout(5000)
 t.on('pageerror',lambda e:print(e.stack[:280]))
 url='https://appassets.androidplatform.net/Onda.html'
 t.route('**/*',lambda r:r.fulfill(body=z.read('assets/Onda.html'),content_type='text/html') if r.request.url==url else r.abort())
 t.add_init_script("window.OndaExport={shareApp(){window.shared=true}}")
 t.goto(url);t.click('#mobile button');t.click('dialog button:has-text("Compartir ONDA")');t.click('text=Elegir destino');assert t.evaluate('window.shared')
 assert zipfile.ZipFile('output/ONDA-Android.zip').read('ONDA.apk')==open('output/ONDA.apk','rb').read()
 print("OK")
