from playwright.sync_api import sync_playwright
import json,zipfile
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for w in (320,375,1366):
  t=b.new_page(viewport={'width':w,'height':720});t.set_default_timeout(4000);t.on('pageerror',lambda e:print(e))
  t.goto('http://localhost:3000/Onda.html')
  assert t.is_visible('#seek') and t.is_visible('#elapsed') and t.evaluate('document.body.scrollWidth')==w
  t.fill('#q','cafe');assert t.locator('article').count()==1
  t.click('article button:nth-of-type(2)');assert t.evaluate("document.activeElement.title==='Favoritos'")
  t.evaluate('go(0)');t.click('article button:first-child');t.wait_for_function('a.currentTime>0')
  assert t.get_attribute('#play','aria-label')=='Pausar'
  t.click('article button:nth-of-type(2)');assert t.evaluate('!queue.length&&a.paused') and t.is_disabled('[data-key=skip-forward]')
  t.evaluate('go(-2)');t.select_option('select:first-child','Chill');t.select_option('select:nth-child(2)','Luma');assert t.is_disabled('#filters button')
  t.click('text=Limpiar filtros');t.fill('#q','Bruma');t.click('text=Compartir');assert t.locator('#pick input').count()==2
  t.locator('#pick input').first.uncheck();t.click('text=Preparar ZIP')
  with t.expect_download() as d:t.click('text=Descargar ZIP')
  tracks=json.loads(zipfile.ZipFile(d.value.path()).read('onda.json'))['tracks'];assert len(tracks)==1
  print(w,tracks[0]['t']);t.close()
