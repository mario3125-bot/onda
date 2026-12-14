from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for w,v in [(320,'Luis Miguel'),(375,'Karol G'),(1366,'Shakira')]:
  t=b.new_page(viewport={'width':w,'height':800});t.set_default_timeout(7000)
  t.on('pageerror',lambda e:print(e))
  t.goto('http://localhost:3000/Onda.html');t.fill('#q',v);t.click('#online button')
  t.wait_for_selector('.track');print(w,t.locator('#hits article').first.inner_text(),t.evaluate('document.body.scrollWidth'),t.locator('.track').count())
  t.locator('#hits article button').nth(1).click()
  print(t.locator('iframe').get_attribute('src'))
  t.wait_for_timeout(1200);print(t.frames[-1].url[:90])
  t.click('#box button');t.wait_for_selector('iframe',state='detached');t.close()
