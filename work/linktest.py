from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for w in [375,1366]:
  t=b.new_page(viewport={'width':w,'height':800});t.set_default_timeout(4000)
  t.on('pageerror',lambda e:print(e))
  t.goto('http://localhost:3000/Onda.html')
  t.click('text=Guardar video');t.fill('#yurl','https://youtu.be/ca48oMV59LU?si=abc');t.select_option('#ydest','-1');t.fill('#ynew','Mis videos');t.click('#yform button')
  t.wait_for_selector('#rows article');t.reload();t.wait_for_function('lists.length==2');t.evaluate('go(1)')
  print(w,t.inner_text('#rows'),t.evaluate('songs[6]'))
  assert t.is_disabled('#filters button')
  t.evaluate('go(-2);start(0)');assert t.evaluate('!queue.includes(6)')
