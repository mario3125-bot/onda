from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for w in [375,1366]:
  t=b.new_page(viewport={'width':w,'height':800});t.set_default_timeout(4000);ext=[]
  t.on('request',lambda r:ext.append(r.url[:60]) if r.url.startswith('https:') else None)
  t.on('pageerror',lambda e:print(e))
  t.goto('http://localhost:3000/Onda.html');t.fill('#q','Queen');t.press('#q','Enter');assert not ext
  t.click('#mode button');assert t.locator('#online button').count()
  t.evaluate("results=[{aid:'test',u:music[0],t:'Web',r:'Web',s:'Audius',g:'Pop',p:1}];cacheSong(0);lists.push({name:'Mix',ids:[0,6,1]});go(1);start(6)")
  t.click('#mode button');assert t.evaluate("cur===0&&!a.src&&queue.join()==='0,1'&&visible.length===2")
  t.click('#filters button');t.wait_for_function('a.currentTime>0');t.evaluate('step(1)');assert t.evaluate('cur===1')
  t.reload();t.wait_for_function('songs.length===7');assert t.evaluate('localOnly&&visible.length===6');print(w,ext)
