from playwright.sync_api import sync_playwright
import time
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 def click(s): t.locator(s).first.click()
 def act(a):click('[data-do="'+a+'"]')
 def close():click('dialog>button')
 def submit(): click('dialog form button')
 def login(width):
  global t
  t=b.new_page(viewport=dict(width=width,height=810))
  t.set_default_timeout(2500)
  t.on('pageerror',lambda e:print(e))
  t.on('dialog',lambda d:(print(d.message),d.dismiss()))
  t.goto('http://127.0.0.1:3099')
  t.wait_for_selector('article')
  assert t.evaluate('document.body.scrollWidth<=innerWidth')
  act('account');act('register')
  t.fill('[name=name]','u'+str(time.time_ns()))
  t.fill('[name=password]','testonly123')
  submit();t.wait_for_selector('[data-do=logout]');close()
  return t
 seller=login(375)
 act('toggle');act('compare');click('dialog [data-do=finance]');assert 'Total mensal' in t.inner_text('output');close()
 act('advisor');submit();assert 'mês' in t.inner_text('output');close()
 act('sell')
 for k,v in dict(brand='Test',model='Auto',version='X',price='85000',km='500',consumption='12',phone='11999999999').items():t.fill('[name='+k+']',v)
 t.set_input_files('[name=photo]','public/cars/Polo.webp')
 submit();t.wait_for_selector('dialog',state='hidden')
 buyer=login(1280)
 act('details');submit();t.wait_for_selector('text=aberta')
 t=seller
 act('garage');t.fill('[name=amount]','88000');submit();t.wait_for_selector('text=88.000')
 t=buyer
 close();act('garage');act('act-aceita');t.wait_for_selector('text=aceita')
 print('OK')
