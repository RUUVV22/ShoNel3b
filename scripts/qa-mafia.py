"""Only local isolated fixture clients. Run with QA_WEB_DIR pointing to a :3197 export."""
import subprocess,os,re,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
base='http://127.0.0.1:'+os.getenv('QA_PORT','3197')
webkit=os.getenv('MAFIA_WEBKIT')=='1'
out=Path('output/mafia/webkit' if webkit else 'output/mafia/screens')
out.mkdir(exist_ok=True,parents=True)
def button(label):
 return p.get_by_role('button',name=label,exact=True)
def click(label):
 button(label).click()
 p.wait_for_timeout(240)
def shot(label):
 p.wait_for_timeout(400)
 p.screenshot(path=out/(label+'.png'))
 print(label,flush=True)
with subprocess.Popen(['node','scripts/qa-party.cjs'],stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True) as server:
 assert server.stdout.readline().strip()=='ready'
 with sync_playwright() as pw:
  b=pw.webkit.launch(executable_path=os.getenv('WEBKIT_BINARY')) if webkit else pw.chromium.launch(channel='chrome',args=['--enable-unsafe-swiftshader'])
  errors=[]
  for n in ([int(v) for v in sys.argv[1:]] or [5,8,16,17,18,19,20]):
   p=b.new_page(viewport=dict(width=390,height=844),has_touch=True,is_mobile=True)
   p.set_default_timeout(10500)
   p.on('pageerror',lambda e:errors.append(str(e)))
   p.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
   p.add_init_script("window.played=[];window.mediaPlayers=new Set();const play=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){mediaPlayers.add(this);played.push(this.src);return play.call(this)}")
   try:
    p.goto(base)
    click('مافيا')
    click('أنشئ غرفة للّمة')
    p.get_by_role('textbox').first.fill('نور')
    click('أنشئ الغرفة!')
    code=p.get_by_role('button',name=re.compile('رمز الغرفة ')).first.get_attribute('aria-label').split()[-1]
    if n==5:
     guest=b.new_page(viewport=dict(width=375,height=812),has_touch=True,is_mobile=True)
     guest.set_default_timeout(15000)
     guest.on('pageerror',lambda e:errors.append(str(e)))
     guest.on('response',lambda r:errors.append((r.status,r.url)) if r.status>=400 else None)
     guest.add_init_script("window.played=[];const play=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){played.push(this.src);return play.call(this)}")
     guest.goto(base)
     guest.get_by_role('button',name='English',exact=True).click()
     guest.get_by_role('button',name='Join your friends',exact=True).click()
     guest.get_by_placeholder('A7K92').fill(code)
     guest.get_by_placeholder('e.g. Sara').fill('Rana')
     guest.get_by_role('button',name='JOIN THE ROOM!',exact=True).click()
     guest.get_by_role('button',name='Mafia',exact=True).wait_for()
     p.bring_to_front()
    server.stdin.write(f'{code} {n-1 if n==5 else n}\n');server.stdin.flush()
    assert server.stdout.readline().strip()=='joined'
    if not button('Mafia').count():raise Exception('missing game')
    if n==5:shot('lobby')
    click('يلا نلعب!')
    button('فعّل صوت الراوي').wait_for()
    if n==5:
     shot('setup-portrait')
     click('القوانين');shot('rules');click('الحكاية');shot('stories')
    p.set_viewport_size(dict(width=844,height=390))
    p.wait_for_timeout(450)
    if n==8:shot('setup')
    if n==5:
     p.get_by_role('button',name=re.compile('آخر رحلة')).first.click()
     p.get_by_text('الافتتاحية مسجّلة بصوت الراوي',exact=True).wait_for()
    click('فعّل صوت الراوي')
    p.get_by_test_id('mafia-deal').click()
    p.get_by_test_id('mafia-table').wait_for()
    if n==5:shot('deal')
    button('شوف كرْتك').wait_for()
    assert p.get_by_test_id('chair').count()==n
    assert p.locator('[data-testid^="mafia-seat-"]').count()==n
    assert p.evaluate("played.some(u=>u.includes('/mafia-audio/room-'))")
    shot('seats-'+str(n))
    if n==5:
     p.wait_for_function("Array.from(mediaPlayers).some(a=>a.src.includes('voice-')&&!a.paused&&a.currentTime>0)")
     guest.get_by_test_id('mafia-table').wait_for()
     guest.screenshot(path=out/'guest-ltr.png')
     assert not guest.evaluate("played.some(u=>u.includes('/mafia-audio/'))")
     click('قائمة اللعب');click('كتم الصوت')
     p.wait_for_function("Array.from(mediaPlayers).filter(a=>a.src.includes('/mafia-audio/')).every(a=>a.paused)")
     click('إلغاء الكتم');click('كمّل اللعب')
     p.wait_for_function("Array.from(mediaPlayers).some(a=>a.src.includes('room-')&&!a.paused)")
     assert not guest.evaluate("played.some(u=>u.includes('/mafia-audio/'))")
     guest.close()
    if n==8:
     click('شوف كرْتك');shot('private')
     p.evaluate("window.dispatchEvent(new Event('blur'))")
     button('خبّي الكرت').wait_for(state='hidden')
     p.evaluate("window.dispatchEvent(new Event('focus'))")
     button('شوف كرْتك').wait_for()
     p.set_viewport_size(dict(width=1366,height=768));shot('desktop')
    if n==20:
     p.set_viewport_size(dict(width=568,height=320));shot('small')
     p.set_viewport_size(dict(width=390,height=844));shot('portrait')
   except Exception:
    shot('failure')
    print(errors,p.locator('body').inner_text()[-520:])
    raise
   finally:p.close()
  b.close()
 server.stdin.close()
 assert not errors,errors
 print('Verified Mafia screens, audio and privacy',flush=True)
