from playwright.sync_api import sync_playwright
import zipfile
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 def page(w):
  t=b.new_page(viewport={'width':w,'height':800});t.on('pageerror',lambda e:print(e));t.set_default_timeout(4500);t.goto('http://localhost:3000/Onda.html');return t
 t=page(1300);t.set_input_files('#files','work/1.mp3');t.wait_for_selector('article:nth-child(7)');t.click('article:last-child button:last-child');t.click('dialog button:nth-of-type(2)');t.fill('#nm','Viaje');t.click('form button');t.click('aside button:nth-of-type(2)')
 for n in [7,1]:
  t.click('text=Compartir');t.click('text=Preparar ZIP')
  with t.expect_download() as d:t.click('text=Descargar ZIP')
  d.value.save_as('work/test.zip');assert len(zipfile.ZipFile('work/test.zip').namelist())==n+1
  u=page(375);u.set_input_files('#zipfile','work/test.zip');u.wait_for_selector('dialog[open]');print(u.inner_text('dialog'));u.reload();u.wait_for_function('lists.length===2');print(u.evaluate('[songs.length,lists]'));u.click('article:last-child button');u.wait_for_function('a.currentTime>0');u.close()
  t.keyboard.press('Escape');t.click('aside button:last-child')
