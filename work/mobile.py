from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 c=b.new_context(is_mobile=True,has_touch=True,viewport={'width':375,'height':812})
 t=c.new_page();t.set_default_timeout(6500);t.on('pageerror',lambda e:print(e))
 t.goto('http://localhost:3000/Onda.html')
 t.wait_for_selector('#offlineStatus:not(:empty)');print(t.inner_text('#offlineStatus'))
 print(c.new_cdp_session(t).send('Page.getInstallabilityErrors'))
 t.set_input_files('#files','1.mp3');t.wait_for_function('songs.length===7')
 c.set_offline(True);t.reload();t.wait_for_function('songs.length===7')
 t.locator('#rows article:last-child button').first.tap();t.wait_for_function('a.currentTime>0');print(t.evaluate('[a.currentTime,document.body.scrollWidth]'))
