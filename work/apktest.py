from playwright.sync_api import sync_playwright
import zipfile
z=zipfile.ZipFile('output/ONDA.apk')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 t=b.new_page(viewport={'width':360,'height':780});t.set_default_timeout(5000)
 t.on('pageerror',lambda e:print(e.stack[:280]))
 url='https://appassets.androidplatform.net/Onda.html'
 t.route('**/*',lambda r:r.fulfill(body=z.read('assets/Onda.html'),content_type='text/html') if r.request.url==url else r.abort())
 t.goto(url);t.click('#hero button');t.wait_for_timeout(600);print(t.evaluate('[a.currentTime,hosted,installBtn.hidden,typeof jsmediatags,typeof JSZip]'))
 t.set_input_files('#files','work/0.mp3');t.wait_for_timeout(700);print(t.evaluate('songs.length'))
