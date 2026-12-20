"""Verify real drag, language-aware back navigation and fresh names on a local PWA."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import os
out=Path('output/playwright/menu-controls')
out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 for engine in ['chrome','webkit']:
  b=pw.chromium.launch(channel='chrome') if engine=='chrome' else pw.webkit.launch(executable_path=os.getenv('WEBKIT_BINARY'))
  p=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
  p.set_default_timeout(6500)
  def button(name):return p.get_by_role('button',name=name,exact=True)
  def click(name):
   button(name).click()
   p.wait_for_timeout(400)
  def shot(name):p.screenshot(path=out/(engine+'-'+name+'.png'))
  p.on('pageerror',lambda e:print(e))
  p.add_init_script("localStorage.setItem('@arabic-codenames/last-name','Old')")
  p.goto('http://127.0.0.1:3001/')
  click('الإعدادات')
  v=p.get_by_test_id('volume-slider')
  v.wait_for()
  r=v.bounding_box()
  y=r['y']+r['height']/2
  x=r['x']
  p.mouse.move(x+24,y)
  p.mouse.down()
  p.mouse.move(x+r['width']*.8,y,steps=12)
  p.wait_for_timeout(200)
  print(engine,v.get_attribute('aria-valuenow'))
  assert 78<=int(v.get_attribute('aria-valuenow'))<=86
  p.mouse.move(x+r['width']*.35,y,steps=12)
  p.mouse.up()
  p.wait_for_timeout(200)
  assert 30<=int(v.get_attribute('aria-valuenow'))<=36
  shot('slider')
  if engine=='chrome':
   session=p.context.new_cdp_session(p)
   for i,f in enumerate([.35,.44,.56,.70,.86,.95]):
    session.send('Input.dispatchTouchEvent',dict(type='touchStart' if not i else 'touchMove',touchPoints=[dict(x=x+r['width']*f,y=y)]))
    p.wait_for_timeout(32)
   session.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
   p.wait_for_timeout(120)
   assert int(v.get_attribute('aria-valuenow'))>=94
   session.detach()
   print('Touch drag OK')
  click('إغلاق')
  click('أنشئ غرفة للّمة')
  shot('ar')
  assert button('العودة').bounding_box()['x']>300
  assert p.get_by_role('textbox').first.input_value()==''
  p.get_by_role('textbox').first.fill('Test')
  click('العودة')
  click('English')
  click('Create a party room')
  shot('en')
  assert button('Back').bounding_box()['x']<70
  assert p.get_by_role('textbox').first.input_value()==''
  click('Back')
  click('Join your friends')
  assert p.get_by_placeholder('e.g. Sara').input_value()==''
  b.close()
  print(engine,'OK')
