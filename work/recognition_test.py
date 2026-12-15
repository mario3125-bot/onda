from playwright.sync_api import sync_playwright
from pathlib import Path
import zipfile,sys
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--use-fake-device-for-media-stream','--use-file-for-fake-audio-capture='+str(Path(sys.argv[1]).resolve())])
 t=b.new_page(viewport={'width':375,'height':800},permissions=['microphone'])
 t.on('pageerror',lambda e:print(e.stack[:240]))
 t.on('console',lambda m:print(m.text[:150]) if m.type=='error' else None)
 url='https://appassets.androidplatform.net/Onda.html'
 t.route(url,lambda r:r.fulfill(body=zipfile.ZipFile('output/ONDA.apk').read('assets/Onda.html'),content_type='text/html'))
 t.goto(url);t.click('text=Identificar canción');t.click('text=Reconocer en mi biblioteca')
 t.wait_for_timeout(11000);print(t.inner_text('#box'));assert sys.argv[2] in t.inner_text('#box');assert t.evaluate('activeStream===null')
