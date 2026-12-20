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
audio_probe='''window.played=[];
const play=HTMLMediaElement.prototype.play;
HTMLMediaElement.prototype.play=function(){return play.call(this).then(()=>played.push(this.currentSrc))};
if(window.AudioContext){
 const labels=new WeakMap(),read=Response.prototype.arrayBuffer,decode=AudioContext.prototype.decodeAudioData,start=AudioBufferSourceNode.prototype.start;
 Response.prototype.arrayBuffer=async function(){const bytes=await read.call(this);labels.set(bytes,this.url);return bytes};
 AudioContext.prototype.decodeAudioData=async function(bytes){const audio=await decode.call(this,bytes);labels.set(audio,labels.get(bytes));return audio};
 AudioBufferSourceNode.prototype.start=function(...args){start.apply(this,args);played.push(labels.get(this.buffer)||'buffer')};
}'''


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


def check_edges(p,name):
    original=p.viewport_size
    safe=p.add_style_tag(content='body > div[style*="safe-area-inset"] {padding:0 59px 21px !important}')
    p.set_viewport_size(dict(width=852,height=393))
    p.wait_for_timeout(520)
    shot(p,'edges-'+name)
    assert p.evaluate('''()=>Array.from(document.querySelectorAll('[data-testid=party-scene]')).some(img=>{
        const r=img.getBoundingClientRect();
        return getComputedStyle(img).backgroundImage.includes("radial-gradient") && r.left<=1 && r.top<=1 && r.right>=innerWidth-1 && r.bottom>=innerHeight-1
    })'''),name
    safe.evaluate("el=>el.remove()")
    p.set_viewport_size(original)
    p.wait_for_timeout(350)

def wide_shot(p,name):
    original=p.viewport_size
    p.set_viewport_size({'width':1366,'height':768})
    p.wait_for_timeout(450)
    shot(p,name+'-desktop')
    p.set_viewport_size(original)
    p.wait_for_timeout(280)


def compare(p, name):
    assert p.get_by_test_id('layout-choice').count()==0


def track_errors(page):
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('response',lambda r:errors.append(f'{r.status} {r.url}') if r.status >= 400 else None)


def create(browser, n):
    p = browser.new_page(viewport={'width':390,'height':844}, has_touch=True, is_mobile=True)
    p.set_default_timeout(6000)
    track_errors(p)
    p.on('dialog', lambda dialog: dialog.accept())
    p.on('console',lambda msg: print(msg.text[:250]) if msg.type=='error' else None)
    p.add_init_script(audio_probe)
    p.goto(BASE)
    button(p,'أنشئ غرفة للّمة').wait_for()
    if n==20:
        shot(p,'home')
        wide_shot(p,'home')
        compare(p,'home')
        assert not p.get_by_text('كيف نلعب كود نيمز؟',exact=True).count()
        click(p,'انضم للشِلّة')
        shot(p,'join')
        compare(p,'join')
        click(p,'العودة')
        p.set_viewport_size({'width':320,'height':568})
        for item in ['كود نيمز','ليلة العقارب','أُرسمها','مين وراها','سباق الصور','مافيا']:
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
        button(p,'Draw It!').scroll_into_view_if_needed()
        shot(p,'lobby')
        p.get_by_role('button',name=re.compile('اعزم أصحابك')).first.click()
        shot(p,'invite-sheet')
        click(p,'رجوع للغرفة')
    server.stdin.write(f'{code} {1 if n==2 else n}\n')
    server.stdin.flush()
    assert server.stdout.readline().strip()=='joined'
    return p,code


def community(p,code):
    click(p,'العودة')
    click(p,'الإعدادات')
    shot(p,'settings')
    slider=p.get_by_test_id('volume-slider')
    box=slider.bounding_box()
    slider.click(position={'x':12+.6*(box['width']-24),'y':22})
    expect(slider).to_have_attribute('aria-valuenow','60')
    p.get_by_role('switch',name='تقليل الحركة').click()
    expect(p.get_by_role('switch',name='تقليل الحركة')).to_be_checked()
    click(p,'فريق العمل')
    button(p,'@shonel3b').wait_for()
    click(p,'إغلاق')
    click(p,'صوّت للّمة')
    button(p,'سباق الصور').last.click()
    click(p,'5 / 5')
    click(p,'سرعة')
    p.get_by_placeholder('عندك لعبة ببالك؟ اختياري').fill('تحدي المدن')
    shot(p,'vote')
    click(p,'ثبّت صوتي')
    p.get_by_text('وصل صوتك!',exact=True).wait_for()
    click(p,'رجوع للألعاب')
    admin=p.context.browser.new_page()
    admin.set_viewport_size(dict(width=1200,height=860))
    admin.goto(BASE+'/admin')
    admin.locator('#key').fill('qa-only-fixture')
    click(admin,'دخول')
    admin.locator('#votes').get_by_text('تحدي المدن').wait_for(timeout=5000)
    shot(admin,'owner')
    admin.locator('#exit').click()
    admin.locator('#key').wait_for()
    admin.close()

def race(p,code):
    import json
    click(p,'Picture Race')
    shot(p,'picture-race-lobby')
    server.stdin.write(code+' spy\n')
    server.stdin.flush()
    assert server.stdout.readline().strip()=='ready'
    click(p,'يلا نلعب!')
    server.stdin.write(code+' reset-random\n')
    server.stdin.flush()
    assert server.stdout.readline().strip()=='ready'
    p.get_by_test_id('race-picture').wait_for()
    expect(p.get_by_test_id('answer-0')).to_be_enabled(timeout=6500)
    def active():
        server.stdin.write(code+' race\n')
        server.stdin.flush()
        return json.loads(server.stdout.readline())
    first=active()
    assert first['team']=='RED'
    shot(p,'race')
    p.get_by_test_id('answer-'+str((first['correct']+1)%4)).click()
    p.get_by_text(re.compile('خصم ٣ ثواني')).first.wait_for()
    p.get_by_test_id('answer-'+str(active()['correct'])).click()
    p.get_by_text(re.compile('دور الفريق الأزرق')).first.wait_for()
    p.set_viewport_size(dict(width=844,height=390))
    shot(p,'race-wide')
    p.reload()
    p.get_by_text(re.compile('دور الفريق الأزرق')).first.wait_for()
    server.stdin.write(code+' return\n')
    server.stdin.flush()
    assert server.stdout.readline().strip()=='returned'
    p.get_by_text('غرفة الشِلّة',exact=True).wait_for()

def spy(p,code):
    click(p,'Codenames')
    server.stdin.write(code+' spy\n')
    server.stdin.flush()
    assert server.stdout.readline().strip()=='ready'
    click(p,'يلا نلعب!')
    server.stdin.write(code+' reset-random\n')
    server.stdin.flush()
    assert server.stdout.readline().strip()=='ready'
    word=p.get_by_placeholder('الكلمة الدالة')
    word.wait_for()
    p.wait_for_timeout(1800)
    count=p.get_by_label('عدد الكلمات',exact=True)
    for n in ['٣','۳','3']:
        count.fill(n)
        expect(count).to_have_value('3')
    count.blur()
    p.wait_for_timeout(300)
    for width,height in [(320,568),(844,390),(390,844)]:
        p.set_viewport_size(dict(width=width,height=height))
        p.wait_for_timeout(450)
        assert p.evaluate('''()=>{
          const cards=[...document.querySelectorAll('[data-testid=word-card]')];
          return cards.length===25 && cards.every(el=>[...el.querySelectorAll('[data-testid=word-label]')].every(txt=>txt.scrollWidth<=txt.clientWidth+1 && txt.clientWidth<=el.clientWidth-6 && txt.scrollHeight<=el.clientHeight));
        }'''), f'word label overflow at {width}'
    assert p.evaluate('played.length')>0, 'no sound playback'
    word.fill('Sky')
    p.set_viewport_size(dict(width=390,height=440))
    p.wait_for_timeout(400)
    expect(word).to_be_in_viewport()
    p.set_viewport_size(dict(width=390,height=260))
    p.wait_for_timeout(400)
    expect(word).to_be_focused()
    expect(word).to_be_in_viewport()
    expect(count).to_be_in_viewport()
    expect(word).to_have_value('Sky')
    shot(p,'clue-keyboard')
    click(p,'إعطاء التلميح')
    p.set_viewport_size(dict(width=390,height=844))
    p.get_by_text('Sky — 3').first.wait_for()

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
    card=p.locator('[data-testid="word-card"]:not([aria-disabled=true])').first
    if card.count() and card.is_enabled():
        card.click()
        p.get_by_role('button',name=re.compile('^أكّد التخمين')).click()
        shot(p,'confirm-guess')
        click(p,'إلغاء')
        expect(card).to_have_attribute('aria-pressed','true')


def teams(p,code):
    click(p,'Codenames')
    for team in ['RED','BLUE']:
        box=p.get_by_test_id('team-'+team)
        box.scroll_into_view_if_needed()
        assert box.evaluate('el=>el.scrollHeight>el.clientHeight')
        box.evaluate('el=>el.scrollTop=el.scrollHeight')
        assert box.evaluate('el=>el.scrollTop>0')
        expect(box.get_by_text('Guest '+('18' if team=='RED' else '19'),exact=True)).to_be_in_viewport()
    click(p,'كيف نلعب كود نيمز؟')
    shot(p,'help')
    click(p,'فهمت')
    shot(p,'teams')
    click(p,'يلا نلعب!')
    button(p,'إعادة توزيع الفرق').wait_for()
    p.wait_for_timeout(1650)
    shot(p,'codenames')
    check_edges(p,'codenames')
    wide_shot(p,'codenames')
    compare(p,'codenames')
    click(p,'قائمة اللعب')
    click(p,'العودة')
    click(p,'كمّل مع شِلّتك')
    click(p,'إعادة توزيع الفرق')
    click(p,'تأكيد')
    p.get_by_test_id('team-RED').wait_for()
    p.reload()
    p.get_by_test_id('team-BLUE').wait_for()
    p.goto(BASE+'/?room='+code)
    p.get_by_test_id('team-RED').wait_for()
    print('restored teams', flush=True)


def mystery(p,code):
    click(p,'WHO DID IT?')
    assert not p.get_by_text(re.compile('اتجاه شاشتي')).count()
    p.get_by_text('سالم',exact=True).first.click()
    click(p,'يلا نلعب!')
    board=p.locator('canvas[data-board=manor]')
    board.wait_for()
    board_area=p.get_by_test_id('manor-board')
    expect(board_area.get_by_role('button',name=re.compile('^مربع '))).to_have_count(69)
    expect(board_area.get_by_role('button')).to_have_count(77)
    tile=button(p,'مربع 2,3').bounding_box()
    assert abs(tile['width']-tile['height'])<1
    shot(p,'manor')
    check_edges(p,'manor')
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
    click(p,'الحمّام')
    shot(p,'focus')
    if button(p,'قرّبني ضمن الرمية').is_visible():
        click(p,'قرّبني ضمن الرمية')
    p.set_viewport_size({'width':1366,'height':980})
    button(p,'تأكيد الحركة').click()
    p.get_by_test_id('piece-trail-0').wait_for(timeout=3000)
    shot(p,'manor-motion')
    p.get_by_test_id('piece-trail-0').wait_for(state='detached')
    p.wait_for_timeout(150)
    assert p.evaluate("played.some(url=>url.includes('/woodLand.'))")
    assert p.evaluate("played.some(url=>url.includes('/woodA.'))")
    shot(p,'manor-wide')
    wide_shot(p,'manor-wide')
    compare(p,'manor-wide')
    click(p,'اتهام نهائي')
    shot(p,'accuse')
    click(p,'إغلاق')
    p.reload()
    board.wait_for()
    click(p,'قائمة اللعب')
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
    check_edges(p,'village-landscape')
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
    guest.add_init_script(audio_probe)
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
    # Check touch coordinates when a portrait webview is rendering a rotated board.
    pad.evaluate("e=>e.style.transform='rotate(90deg) scale(.68)'")
    rot=pad.bounding_box()
    p.touchscreen.tap(rot['x']+.75*rot['width'],rot['y']+.2*rot['height'])
    dot=pad.locator('polyline').first
    dot.wait_for(state='attached')
    xy=dot.evaluate("el=>[el.points[0].x,el.points[0].y]")
    assert abs(xy[0]-120)<6 and abs(xy[1]-100)<6,xy
    pad.evaluate("e=>e.style.transform=''")
    guest.get_by_test_id('sketchpad').locator('polyline').first.wait_for(state='attached')
    click(p,'تراجع')
    expect(pad.locator('polyline')).to_have_count(0)
    # A tap must paint before the pointer is released or any network echo.
    p.mouse.move(x+30,y+85)
    p.mouse.down()
    pad.locator('polyline').first.wait_for(state='attached',timeout=500)
    point=pad.locator('polyline').first.evaluate('el=>[el.points[0].x,el.points[0].y]')
    assert abs(point[0]-30*600/box['width'])<2 and abs(point[1]-85*400/box['height'])<2
    p.mouse.up()
    guest.get_by_test_id('sketchpad').locator('polyline').first.wait_for(state='attached')
    click(p,'تراجع')
    expect(pad.locator('polyline')).to_have_count(0)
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
    remote=guest.get_by_test_id('sketchpad').locator('polyline')
    assert not button(guest,'مربع').count()
    for i,shape in enumerate(['مربع','مثلث','دائرة']):
        click(p,shape)
        px=x+15+i*box['width']*.32
        p.mouse.move(px,y+20)
        p.mouse.down()
        p.mouse.move(px+72,y+84,steps=8)
        expect(pad.locator('polyline')).to_have_count(len(before)+i+1)
        expect(remote).to_have_count(len(before)+i)
        p.mouse.up()
        expect(remote).to_have_count(len(before)+i+1)
        assert paths(p)==paths(guest)
        w,h=remote.last.evaluate('e=>[e.getBBox().width,e.getBBox().height]')
        assert w>80 and h>80 and (shape=='مثلث' or abs(w-h)<2)
    shot(p,'shapes')
    for i in reversed(range(3)):
        click(p,'تراجع')
        expect(remote).to_have_count(len(before)+i)
    assert paths(guest)==before
    if p.context.browser.browser_type.name=='chromium':
        session=p.context.new_cdp_session(p)
        def touch(event,points):
            session.send('Input.dispatchTouchEvent',{'type':event,'touchPoints':points})
        touch('touchStart',[{'x':x+180,'y':y+160}])
        touch('touchMove',[{'x':x+80,'y':y+60}])
        touch('touchCancel',[])
        expect(pad.locator('polyline')).to_have_count(len(before))
        touch('touchStart',[{'x':x+180,'y':y+160}])
        touch('touchMove',[{'x':x+80,'y':y+60}])
        touch('touchEnd',[])
        expect(remote).to_have_count(len(before)+1)
        assert abs(remote.last.evaluate('e=>e.getBBox().width')-100*600/box['width'])<3
        session.detach()
        click(p,'تراجع')
        expect(remote).to_have_count(len(before))
    click(p,'رسم حر')
    click(p,'أعطِ تلميح (2/2)')
    click(p,'شارك التلميح')
    guest.get_by_test_id('hints').wait_for()
    click(p,'أعطِ تلميح (1/2)')
    click(p,'شارك التلميح')
    expect(button(p,'استخدمت التلميحين')).to_be_disabled()
    expect(guest.get_by_test_id('hints')).to_contain_text('عدد الحروف')
    shot(p,'draw')
    check_edges(p,'draw')
    wide_shot(p,'draw')
    compare(p,'draw')
    pad.locator('polyline').first.wait_for()
    p.reload()
    pad.locator('polyline').first.wait_for()
    expect(p.get_by_test_id('hints')).to_contain_text('عدد الحروف')
    shot(p,'restored-sketch')
    guest.get_by_test_id('sketchpad').locator('polyline').first.wait_for(state='attached')
    field=guest.get_by_role('textbox',name='تخمينك')
    field.fill('تخمين بعيد')
    click(guest,'خمّن')
    p.get_by_text('ليلى • تخمين بعيد').wait_for()
    field.fill(word+'ا')
    click(guest,'خمّن')
    guest.get_by_text('قرّبت! جرّب كمان مرة').wait_for()
    shot(guest,'close-guess')
    assert guest.evaluate("played.some(url=>url.includes('/close.'))")
    assert not p.get_by_text(word+'ا',exact=True).count()
    field.fill(word)
    click(guest,'خمّن')
    p.get_by_text('ليلى عرف الكلمة').wait_for()
    shot(guest,'guess')
    assert guest.evaluate("played.some(url=>url.includes('/correct.'))")
    guest.context.close()


with subprocess.Popen(['node','scripts/qa-party.cjs'],stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True) as server:
    assert server.stdout.readline().strip()=='ready'
    with sync_playwright() as pw:
        browser=pw.webkit.launch(executable_path=os.getenv('WEBKIT_BINARY')) if 'webkit' in sys.argv else pw.chromium.launch(channel='chrome',args=['--enable-unsafe-swiftshader'])
        scenarios=[(teams,20),(agent,6),(mystery,3),(village,4),(draw,2),(full_table,16),(spy,4),(race,3),(community,2)]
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

