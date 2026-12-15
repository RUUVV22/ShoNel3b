"""Run after Expo web export to .qa_tmp/web with EXPO_PUBLIC_SERVER_URL=http://127.0.0.1:3197."""
import os
import re
import subprocess
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

OUT = Path('output/playwright/party') if 'webkit' not in sys.argv else Path('.qa_tmp/webkit')
OUT.mkdir(parents=True, exist_ok=True)
BASE = 'http://127.0.0.1:3197'
errors = []


def button(p, title):
    return p.get_by_role('button', name=title, exact=True)


def click(p, title):
    button(p, title).click()
    p.wait_for_timeout(260)


def check_scene(p):
    # Sample the displayed frame after layout. The DOM can remain interactive
    # while the browser discards the entire 3D surface during a resize.
    count=p.locator('canvas[data-board]').evaluate("""canvas => {
        const c=document.createElement('canvas');
        c.width=24; c.height=16;
        const ctx=c.getContext('2d');
        ctx.drawImage(canvas,0,0,c.width,c.height);
        return new Set(new Uint32Array(ctx.getImageData(0,0,c.width,c.height).data.buffer)).size;
    }""")
    assert count > 8, f'Empty 3D scene at {p.viewport_size}, {count} colours'


def shot(p, name):
    p.wait_for_timeout(400)
    p.screenshot(path=OUT/(name+'.png'))
    print('screenshot', name, flush=True)
    if name in ['manor','manor-wide','focus','village-portrait','village-landscape','full-table']:
        check_scene(p)


def wide_shot(p,name):
    original=p.viewport_size
    p.set_viewport_size({'width':1366,'height':768})
    p.wait_for_timeout(450)
    shot(p,name+'-desktop')
    p.set_viewport_size(original)
    p.wait_for_timeout(280)


def compare(p, name):
    click(p,'العرض المختصر')
    button(p,'العرض المسرحي').wait_for()
    shot(p,name+'-compact')
    click(p,'العرض المسرحي')
    button(p,'العرض المختصر').wait_for()


def track_errors(page):
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('response',lambda r:errors.append(f'{r.status} {r.url}') if r.status >= 400 else None)


def create(browser, n):
    p = browser.new_page(viewport={'width':390,'height':844}, has_touch=True, is_mobile=True)
    p.set_default_timeout(6000)
    track_errors(p)
    p.on('dialog', lambda dialog: dialog.accept())
    p.on('console',lambda msg: print(msg.text[:250]) if msg.type=='error' else None)
    p.goto(BASE)
    button(p,'أنشئ غرفة للّمة').wait_for()
    if n==20:
        shot(p,'home')
        wide_shot(p,'home')
        click(p,'العرض المختصر')
        p.reload()
        button(p,'العرض المسرحي').wait_for()
        shot(p,'home-compact')
        click(p,'العرض المسرحي')
        p.get_by_text('كيف نلعب كود نيمز؟',exact=True).click()
        button(p,'العودة').wait_for()
        shot(p,'help')
        compare(p,'help')
        click(p,'العودة')
        click(p,'انضم للشِلّة')
        shot(p,'join')
        compare(p,'join')
        click(p,'العودة')
        p.set_viewport_size({'width':320,'height':568})
        for item in ['كود نيمز','ليلة العقارب','ارسمها','مين وراها']:
            image=p.get_by_role('img',name=item,exact=True).first
            if image.count():
                bounds=image.bounding_box()
                assert 0<=bounds['x'] and bounds['x']+bounds['width']<=321
        p.set_viewport_size({'width':390,'height':844})
    click(p,'أنشئ غرفة للّمة')
    p.get_by_role('textbox').first.fill('نور')
    if n==20:
        shot(p,'create')
        compare(p,'create')
        expect(p.get_by_role('textbox').first).to_have_value('نور')
    click(p,'أنشئ الغرفة!')
    code=p.get_by_role('button',name=re.compile('رمز الغرفة ')).first.get_attribute('aria-label').split()[-1]
    if n==20:
        p.go_back()
        click(p,'كمّل مع شِلّتك')
        shot(p,'invite')
        click(p,'العرض المختصر')
        button(p,'Draw It!').scroll_into_view_if_needed()
        shot(p,'lobby-compact')
        click(p,'العرض المسرحي')
        button(p,'Draw It!').scroll_into_view_if_needed()
        shot(p,'lobby')
    server.stdin.write(f'{code} {1 if n==2 else n}\n')
    server.stdin.flush()
    assert server.stdout.readline().strip()=='joined'
    return p,code


def agent(p,code):
    click(p,'Codenames')
    click(p,'دور Guest 2')
    click(p,'يلا نلعب!')
    button(p,'إعادة توزيع الفرق').wait_for()
    server.stdin.write(code+' clue\n')
    server.stdin.flush()
    assert server.stdout.readline().strip()=='played'
    p.get_by_text('التلميح الحالي',exact=True).wait_for()
    p.wait_for_timeout(1600)
    wide_shot(p,'agent')


def teams(p,code):
    click(p,'Codenames')
    for team in ['RED','BLUE']:
        box=p.get_by_test_id('team-'+team)
        box.scroll_into_view_if_needed()
        assert box.evaluate('el=>el.scrollHeight>el.clientHeight')
        box.evaluate('el=>el.scrollTop=el.scrollHeight')
        assert box.evaluate('el=>el.scrollTop>0')
        expect(box.get_by_text('Guest '+('18' if team=='RED' else '19'),exact=True)).to_be_in_viewport()
    shot(p,'teams')
    click(p,'يلا نلعب!')
    button(p,'إعادة توزيع الفرق').wait_for()
    p.wait_for_timeout(1650)
    shot(p,'codenames')
    wide_shot(p,'codenames')
    compare(p,'codenames')
    click(p,'العودة')
    click(p,'كمّل مع شِلّتك')
    click(p,'إعادة توزيع الفرق')
    p.get_by_test_id('team-RED').wait_for()
    p.reload()
    p.get_by_test_id('team-BLUE').wait_for()
    p.goto(BASE+'/?room='+code)
    p.get_by_test_id('team-RED').wait_for()
    print('restored teams', flush=True)


def mystery(p,code):
    click(p,'WHO DID IT?')
    click(p,'اتجاه شاشتي • أفقي')
    button(p,'اتجاه شاشتي • تلقائي').wait_for()
    click(p,'اتجاه شاشتي • تلقائي')
    button(p,'اتجاه شاشتي • أفقي').wait_for()
    p.get_by_text('سالم',exact=True).first.click()
    click(p,'يلا نلعب!')
    board=p.locator('canvas[data-board=manor]')
    board.wait_for()
    board_area=p.get_by_test_id('manor-board')
    expect(board_area.get_by_role('button',name=re.compile('^مربع '))).to_have_count(69)
    expect(board_area.get_by_role('button')).to_have_count(77)
    shot(p,'manor')
    wide_shot(p,'manor')
    click(p,'بطاقاتي')
    shot(p,'cards')
    click(p,'إغلاق')
    click(p,'دفتري')
    p.get_by_role('tab',name='الأغراض').click()
    shot(p,'notes')
    click(p,'إغلاق')
    click(p,'ارمِ النردين')
    click(p,'مربع 2,3')
    button(p,'تأكيد الحركة').wait_for()
    shot(p,'tiles')
    click(p,'حمّام الحارة')
    shot(p,'focus')
    if button(p,'قرّبني ضمن الرمية').is_visible():
        click(p,'قرّبني ضمن الرمية')
    click(p,'تأكيد الحركة')
    p.set_viewport_size({'width':1366,'height':980})
    shot(p,'manor-wide')
    wide_shot(p,'manor-wide')
    compare(p,'manor-wide')
    click(p,'اتهام نهائي')
    shot(p,'accuse')
    click(p,'إغلاق')
    p.reload()
    board.wait_for()
    click(p,'العودة')
    click(p,'كمّل مع شِلّتك')
    board.wait_for()


def village(p,code):
    click(p,'Scorpion Night')
    click(p,'يلا نلعب!')
    button(p,'اعتمد البطاقات ووزّعها').wait_for()
    shot(p,'setup')
    compare(p,'setup')
    for title in ['العقرب','العقربة','المساعد','العرّافة','الحرامي','المقلّد','القلّاب']:
        click(p,title)
    p.set_viewport_size({'width':844,'height':390})
    button(p,'اعتمد البطاقات ووزّعها').click()
    p.get_by_test_id('deal').wait_for()
    p.wait_for_timeout(430)
    p.screenshot(path=OUT/'deal.png')
    expect(p.get_by_test_id('chair')).to_have_count(4)
    p.get_by_test_id('deal').wait_for(state='detached')
    p.set_viewport_size({'width':390,'height':844})
    p.locator('canvas[data-board=village]').wait_for()
    p.wait_for_timeout(1900)
    shot(p,'village-portrait')
    p.set_viewport_size({'width':844,'height':390})
    shot(p,'village-landscape')
    wide_shot(p,'village-landscape')
    compare(p,'village-landscape')
    click(p,'خيارات الغرفة')
    click(p,'الرئيسية وحفظ مقعدي')
    click(p,'كمّل مع شِلّتك')
    p.locator('canvas[data-board=village]').wait_for()


def full_table(p,code):
    check_chairs(p,16)


def check_chairs(p,n):
    needed=n+3
    click(p,'Scorpion Night')
    click(p,'يلا نلعب!')
    cards=p.locator('[data-testid^="role-"]')
    cards.first.wait_for()
    if n==16: expect(cards).to_have_count(19)
    assert cards.count()>=needed
    for i in range(needed):
        cards.nth(i).click()
        p.get_by_text(f'{i+1} من {needed}', exact=True).wait_for()
        p.wait_for_timeout(100)
    click(p,'اعتمد البطاقات ووزّعها')
    seats=p.locator('[data-testid^="seat-"]')
    expect(seats).to_have_count(n)
    expect(p.get_by_test_id('chair')).to_have_count(n)
    p.wait_for_timeout(1500)
    sizes=[(390,844),(568,320),(844,390),(1366,840)] if n==16 else [(568,320),(844,390)]
    for w,h in sizes:
        p.set_viewport_size({'width':w,'height':h})
        p.wait_for_timeout(550)
        bounds=seats.evaluate_all("els=>els.map(e=>e.getBoundingClientRect().toJSON())")
        for i,a in enumerate(bounds):
            assert a['left']>=0 and a['top']>=0 and a['right']<=w and a['bottom']<=h, (w,h,i,a)
            for b in bounds[:i]:
                assert (a['left']>=b['right'] or a['right']<=b['left'] or
                        a['bottom']<=b['top'] or a['top']>=b['bottom']), (w,h,a,b)
        if w==844 and n==16: shot(p,'full-table')
        elif w==844 and n in (5,9,13): shot(p,'table-'+str(n))
        else: check_scene(p)
        if w==1366: shot(p,'banquet')
    print('verified seats',n,flush=True)
    click(p,'شوف بطاقتك')
    button(p,'حفظت دوري • جاهز').wait_for()
    p.get_by_text('بطاقتك السرّية',exact=True).wait_for()


def draw(p,code):
    guest=p.context.browser.new_page(viewport={'width':360,'height':780},has_touch=True,is_mobile=True)
    guest.set_default_timeout(6500)
    track_errors(guest)
    guest.goto(BASE+'/?room='+code)
    guest.get_by_placeholder('مثال: سارة').fill('ليلى')
    click(guest,'يلا فوت!')
    guest.get_by_text('غرفة الشِلّة',exact=True).wait_for()
    click(p,'Draw It!')
    click(p,'يلا نلعب!')
    p.get_by_text('اختار كلمة وارسمها بدون حروف').wait_for()
    choice=p.get_by_role('button').filter(has_text=re.compile('^[ء-ي]+$')).last
    word=choice.get_attribute('aria-label')
    choice.click()
    pad=p.get_by_test_id('sketchpad')
    pad.wait_for()
    box=pad.bounding_box()
    x,y=box['x'],box['y']
    p.mouse.move(x+30,y+85)
    p.mouse.down()
    for a,b in [(90,25),(150,85),(150,150),(30,150),(30,85),(150,85)]:
        p.mouse.move(x+a,y+b,steps=12)
    p.mouse.up()
    pad.locator('polyline').first.wait_for()
    # Wait for both browsers to receive the end of the gesture.
    def paths(page):
        return page.get_by_test_id('sketchpad').locator('polyline').evaluate_all(
            "els=>els.map(e=>e.getAttribute('points'))")
    def wait_for_end(page,x,y):
        page.wait_for_function("""([x,y])=>{
          const pad=document.querySelector('[data-testid="sketchpad"]')
          const last=Array.from(pad?.querySelectorAll('polyline')||[]).pop()
          if(!last)return false
          const points=last.points
          const pt=points.getItem(points.numberOfItems-1)
          return Math.abs(pt.x-x)<4 && Math.abs(pt.y-y)<4
        }""",arg=[x*600/box['width'],y*600/box['width']],timeout=4000)
    wait_for_end(guest,150,85)
    wait_for_end(p,150,85)
    before=paths(guest)
    assert paths(p)==before
    p.mouse.move(x+12,y+20)
    p.mouse.down()
    p.mouse.move(x+32,y+25,steps=10)
    p.mouse.up()
    wait_for_end(guest,32,25)
    assert len(paths(guest))>len(before)
    click(p,'تراجع')
    for client in [p,guest]:
        expect(client.get_by_test_id('sketchpad').locator('polyline')).to_have_count(len(before))
        assert paths(client)==before
    shot(p,'draw')
    wide_shot(p,'draw')
    compare(p,'draw')
    pad.locator('polyline').first.wait_for()
    p.reload()
    pad.locator('polyline').first.wait_for()
    shot(p,'restored-sketch')
    guest.get_by_test_id('sketchpad').locator('polyline').first.wait_for()
    field=guest.get_by_role('textbox',name='تخمينك')
    field.fill('دائرة')
    click(guest,'خمّن')
    p.get_by_text('ليلى • دائرة').wait_for()
    field.fill(word)
    click(guest,'خمّن')
    p.get_by_text('ليلى عرف الكلمة').wait_for()
    shot(guest,'guess')
    guest.context.close()


with subprocess.Popen(['node','scripts/qa-party.cjs'],stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True) as server:
    assert server.stdout.readline().strip()=='ready'
    with sync_playwright() as pw:
        browser=pw.webkit.launch(executable_path=os.getenv('WEBKIT_BINARY')) if 'webkit' in sys.argv else pw.chromium.launch(channel='chrome',args=['--enable-unsafe-swiftshader'])
        scenarios=[(teams,20),(agent,6),(mystery,3),(village,4),(draw,2),(full_table,16)]
        if 'check_chairs' in sys.argv:
            scenarios.extend((check_chairs,i) for i in range(4,17))
        for test,n in scenarios:
            if set(sys.argv[1:])-{'webkit'} and test.__name__ not in sys.argv: continue
            page,room=create(browser,n)
            try:
                test(page,n if test==check_chairs else room)
            except Exception as e:
                shot(page,'failed-'+test.__name__)
                print(str(e)[:600], page.locator('body').inner_text()[-400:], flush=True)
                errors.append(test.__name__+': '+str(e)[:180])
            page.context.close()
        browser.close()
    server.stdin.close()
assert not errors,errors

