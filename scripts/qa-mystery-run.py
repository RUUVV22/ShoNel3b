"""Full browser playthrough for mystery (default), --scorpion or --drawing. Use the web export in README's Playwright section first.
Run with --record for a multi-perspective MP4 (ffmpeg and ffprobe on PATH).
"""
import json
import re
import subprocess
import sys
import time
from pathlib import Path
from tempfile import TemporaryDirectory

from playwright.sync_api import sync_playwright, expect

BASE = 'http://127.0.0.1:3197'
GAME='scorpion' if '--scorpion' in sys.argv else 'drawing' if '--drawing' in sys.argv else 'mystery'
OUT = Path('output/playwright')/(GAME+'-run')
TITLE={'scorpion':'ليلة العقارب','drawing':'أُرسمها','mystery':'مين وراها؟  •  سر القصر'}[GAME]
SIX = GAME=='mystery' and '--six-models' in sys.argv
LIVE = '--live' in sys.argv
RECORD = '--record' in sys.argv
SIZE = {'width': 1280, 'height': 1024}
# Dependency injection in this loopback-only fixture keeps the deal and dice repeatable.
# No access to the running game's private state or extra endpoints.
FIXTURE = """
const {createGameServer}=require('./server/src/createServer');
let seed=1187;
function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
const server=createGameServer({insights:{memory:true},roomManager:{random}});
server.app.use(require('express').static('.qa_tmp/web',{etag:false,lastModified:false}));
server.start(3197,'127.0.0.1').then(()=>{
  console.log('ready');
  process.stdin.resume();
  process.stdin.on('end',()=>server.stop());
});
"""


if GAME!='mystery':
    SIZE={'width':1280,'height':760}
    FIXTURE=FIXTURE.replace('seed=1187','seed=142' if GAME=='scorpion' else 'seed=2663')


def wait(p,ms=800):
    p.wait_for_timeout(round(ms*1.68) if LIVE else ms if RECORD else min(220,ms))


def press(p,name,ms=760,role='button'):
    p.get_by_role(role,name=name,exact=True).click()
    wait(p,ms)


def see(p,name):
    p.get_by_text(name,exact=True).first.wait_for()


def snap(p,filename):
    p.screenshot(path=OUT/(filename+'.png'))


def check_board(p):
    # Calibration measured at the diamond intersections of palace.jpg (630 px).
    board=p.get_by_test_id('manor-board')
    for width,height in [(1280,1024),(844,390),(390,844)]:
        p.set_viewport_size({'width':width,'height':height})
        p.wait_for_timeout(680)
        rect=board.bounding_box()
        assert abs(rect['width']-rect['height'])<1
        tiles=board.get_by_role('button',name=re.compile('^مربع '))
        expect(tiles).to_have_count(69)
        for t in tiles.all():
            x,y=map(int,t.get_attribute('aria-label').split()[-1].split(','))
            box=t.bounding_box()
            assert abs(box['width']-box['height'])<1
            assert t.evaluate('(e)=>getComputedStyle(e).backgroundColor')=='rgba(0, 0, 0, 0)'
            if width>height:
                for axis,size,expected in [('x','width',205+28.2*(x-1)),('y','height',141+27.85*(y-3))]:
                    center=box[axis]+box[size]/2-rect[axis]
                    assert abs(center-expected*rect[size]/630)<rect[size]*.004+1,(x,y,box)
        board.screenshot(path=OUT/f'palace-{width}.png')
    p.set_viewport_size(SIZE)
    p.wait_for_timeout(600)
    press(p,'موقعي')
    p.wait_for_timeout(600)
    board.screenshot(path=OUT/'detective.png')
    press(p,'الخريطة')


def walk(p,place):
    press(p,'ارمِ النردين',1150)
    press(p,place,1330)
    expect(p.get_by_role('button',name='الخريطة',exact=True)).to_have_count(0)
    press(p,'تأكيد الحركة',1300)
    see(p,'المكان الحالي: '+place)


def propose(p,who,item):
    press(p,who,630,'radio')
    press(p,item,970,'radio')
    press(p,'قدّم الاقتراح',1350)


def play(pages,cuts):
    host,second,third=pages[:3]

    def cut(p,title):
        if LIVE:
            p.bring_to_front()
        print(title,flush=True)
        cuts.append((pages.index(p),time.monotonic(),title))
        wait(p,790)

    def evidence(asked,holder,card):
        see(holder,'عندك دليل مطابق! اختر بطاقة واحدة لإظهارها فقط لصاحب الاقتراح.')
        cut(holder,'كشف دليل خاص من '+names[pages.index(holder)])
        press(holder,'اكشف الدليل: '+card)
        wait(holder,480)
        see(asked,'الدليل الخاص: '+card)
        for other in pages:
            if other is not asked:
                expect(other.get_by_text('الدليل الخاص: '+card,exact=True)).to_have_count(0)
        cut(asked,'استلام الدليل عند '+names[pages.index(asked)])
        wait(asked,870)

    names=['نور','ليلى','آدم','عمر','جود','رامي']
    if LIVE:
        host.bring_to_front()
    host.goto(BASE)
    host.get_by_role('button',name='أنشئ غرفة للّمة',exact=True).wait_for()
    cut(host,'إنشاء اللمّة')
    press(host,'أنشئ غرفة للّمة')
    host.get_by_role('textbox').first.fill(names[0])
    wait(host,590)
    press(host,'أنشئ الغرفة!')
    code=host.get_by_role('button',name=re.compile('رمز الغرفة ')).first.get_attribute('aria-label').split()[-1]
    for p,name in zip(pages[1:],names[1:]):
        if LIVE:
            p.bring_to_front()
        p.goto(BASE+'/?room='+code)
        p.get_by_placeholder('مثال: سارة').fill(name)
        wait(p,680)
        press(p,'يلا فوت!',620)
        see(p,'غرفة الشِلّة')
    if GAME!='mystery':
        return party_round(pages,names,cut)
    cut(host,'اختيار اللعبة والمحققين')
    press(host,'WHO DID IT?')
    for p,name in zip(pages,['سالم','زينب','نبيل','هند','أم يزن','فارس']):
        if LIVE:
            p.bring_to_front()
            wait(p,400)
        p.get_by_text(name,exact=True).first.click()
        wait(p,530)
    if LIVE:
        host.bring_to_front()
        wait(host,740)
    see(host,f'جاهزين: {len(pages)} / {len(pages)}')
    press(host,'يلا نلعب!',1200)
    for p in pages:
        p.locator('canvas[data-board=manor]').wait_for()
    if SIX:
        cuts.clear()
        cut(host,'ست شخصيات في القصر')
        board=host.get_by_test_id('manor-board')
        host.wait_for_timeout(850)
        board.screenshot(path=OUT/'six-models.png')
        press(host,'ارمِ النردين')
        press(host,'مربع 2,3')
        press(host,'مربع 4,3',1100)
        board.screenshot(path=OUT/'route.png')
        press(host,'تأكيد الحركة')
        host.wait_for_timeout(1450)
        board.screenshot(path=OUT/'landed.png')
        for i,p in enumerate(pages):
            cut(p,'تقريب • '+names[i])
            press(p,'موقعي',1000)
            p.wait_for_timeout(480)
            p.get_by_test_id('manor-board').screenshot(path=OUT/f'zoom-{i}.png')
        return
    if '--check-board' in sys.argv:
        check_board(host)
    cut(host,'القضية وأوراق نور')
    press(host,'كيف نلعب؟',2400)
    press(host,'إغلاق')
    press(host,'بطاقاتي',2300)
    see(host,'أوراقك السرية (6)')
    press(host,'إغلاق')
    cut(host,'دور نور في غرفة النوم')
    walk(host,'غرفة النوم')
    if '--check-board' in sys.argv:
        edges=host.get_by_test_id('investigation-edges')
        expect(edges).to_have_css('opacity','1')
        expect(second.get_by_test_id('investigation-edges')).to_have_css('opacity','0')
        host.wait_for_function('window.cues===1')
        assert second.evaluate('window.cues')==0
        snap(host,'investigation')
    propose(host,'سالم','فانوس قديم')
    if '--check-board' in sys.argv:
        expect(edges).to_have_css('opacity','0')
        assert host.evaluate('window.cues')==1
    evidence(host,second,'غرفة النوم')
    press(host,'دفتري')
    host.get_by_role('tab',name='الأماكن',exact=True).last.click()
    wait(host,1500)
    see(host,'شفته')
    press(host,'إغلاق')
    press(host,'أنهِ دوري',450)
    cut(second,'دور ليلى في المكتب')
    if '--check-board' in sys.argv:
        press(second,'كتم الصوت')
    walk(second,'المكتب')
    if '--check-board' in sys.argv:
        expect(second.get_by_test_id('investigation-edges')).to_have_css('opacity','1')
        assert second.evaluate('window.cues')==0
        press(second,'إلغاء الكتم')
    propose(second,'هند','مطرقة نجّار')
    evidence(second,third,'مطرقة نجّار')
    press(second,'أنهِ دوري',450)
    cut(third,'دور آدم في المطبخ')
    walk(third,'المطبخ')
    propose(third,'زينب','مفتاح نحاسي')
    evidence(third,host,'مفتاح نحاسي')
    press(third,'أنهِ دوري',450)
    cut(host,'الممر السرّي إلى غرفة الجلوس')
    press(host,'ممر سرّي إلى غرفة الجلوس',1400)
    see(host,'المكان الحالي: غرفة الجلوس')
    if '--check-board' in sys.argv:
        expect(edges).to_have_css('opacity','1')
        host.wait_for_function('window.cues===2')
    propose(host,'سالم','فانوس قديم')
    see(host,'ما حد معه دليل مطابق')
    wait(host,1300)
    cut(host,'الاتهام النهائي')
    press(host,'اتهام نهائي',1200)
    for name in ['سالم','غرفة الجلوس','فانوس قديم']:
        press(host,name,820,'radio')
    press(host,'أكيد، قدّم اتهامي',400)
    for p in pages:
        for text in ['انكشفت الحقيقة!','نور حل القضية!','مين؟ سالم','وين؟ غرفة الجلوس','بأي غرض؟ فانوس قديم']:
            see(p,text)
    cut(host,'النتيجة')
    snap(host,'result')
    wait(host,3100)
    press(host,'نرجع للّمة',900)
    for p in pages:
        see(p,'غرفة الشِلّة')
        see(p,'جاهزين: 3 / 3')
    wait(host,900)
    print('Completed four turns, three private reveals and a unanimous results screen. Room',code,flush=True)


def party_round(pages,names,cut):
    h,s=pages[:2]
    if GAME=='drawing':
        return drawing_round(pages,names,cut)
    cut(h,'اختيار بطاقات ليلة العقارب')
    press(h,'Scorpion Night')
    press(h,'يلا نلعب!')
    for key in ['SCORPION:0','SEER:0','VILLAGER:0','VILLAGER:1','VILLAGER:2','HUNTER:0','TANNER:0']:
        h.get_by_test_id('role-'+key).click()
        wait(h,550)
    press(h,'اعتمد البطاقات ووزّعها',1700)
    cut(h,'اكتشاف الأدوار')
    for p in pages:
        p.set_default_timeout(38000)
        press(p,'شوف بطاقتك',200)
    wait(h,2100)
    cut(s,'بطاقة ليلى')
    wait(s,1300)
    for p in pages:
        press(p,'حفظت دوري • جاهز',250)
    cut(s,'العقرب يفحص بطاقة من الوسط')
    press(s,'بطاقة الوسط 1',800)
    press(s,'تأكيد',2900)
    cut(h,'العرّافة تكشف هوية ليلى')
    h.get_by_test_id('seat-1').click()
    wait(h,700)
    press(h,'تأكيد',3000)
    see(h,'جاهز للتصويت')
    cut(h,'النقاش ومراجعة معلومات الليل')
    press(h,'معلوماتي',3000)
    press(h,'إخفاء معلوماتي')
    for p in pages:
        press(p,'جاهز للتصويت',310)
    cut(h,'التصويت')
    for i,p in enumerate(pages):
        target=0 if i==1 else 1
        p.get_by_test_id('seat-'+str(target)).click()
        wait(p,620)
        press(p,'تصويت • '+names[target],360)
    for p in pages:
        see(p,'أهل الحارة فازوا!')
    cut(h,'كشف البطاقات وفوز أهل الحارة')
    snap(h,'result')
    wait(h,4500)
    press(h,'العودة للوبي')
    for p in pages: see(p,'غرفة الشِلّة')
    wait(h,1200)


def drawing_round(pages,names,cut):
    from math import sin,cos,pi
    h=pages[0]
    press(h,'Draw It!')
    press(h,'يلا نلعب!')
    for p in pages:
        p.set_default_timeout(14000)
    for i,(artist,word,wrong) in enumerate(zip(pages,['بيت','شمس','سمكة'],['خيمة','زهرة','حوت'])):
        see(artist,'اختار كلمة وارسمها بدون حروف')
        cut(artist,'دور '+names[i]+' في الرسم')
        press(artist,word,800)
        pad=artist.get_by_test_id('sketchpad')
        box=pad.bounding_box()

        def stroke(*points):
            for k,(x,y) in enumerate(points):
                artist.mouse.move(box['x']+x*box['width']/600,box['y']+y*box['height']/400,
                                  steps=1 if not k else 2 if len(points)>14 else 8)
                if not k: artist.mouse.down()
            artist.mouse.up()
            wait(artist,95)

        def oval(x,y,rx,ry):
            stroke(*[(x+rx*cos(t*pi/18),y+ry*sin(t*pi/18)) for t in range(37)])

        def ink(name): press(artist,name,190)
        if i==0:
            ink('برتقالي')
            stroke((105,175),(300,40),(495,175),(105,175))
            stroke((390,102),(390,55),(430,55),(430,129))
            ink('برقوقي')
            stroke((133,175),(133,345),(467,345),(467,175))
            stroke((262,345),(262,233),(332,233),(332,345))
            oval(314,291,4,4)
            ink('أزرق')
            for x in [175,367]:
                stroke((x,210),(x+60,210),(x+60,268),(x,268),(x,210))
                stroke((x+30,210),(x+30,268))
                stroke((x,239),(x+60,239))
            ink('أخضر')
            stroke((50,346),(555,346))
        elif i==1:
            ink('ذهبي')
            oval(300,200,104,104)
            ink('برتقالي')
            for j in range(12):
                a=j*pi/6
                stroke(*[(300+r*cos(a),200+r*sin(a)) for r in (125,172)])
            ink('برقوقي')
            for x in [268,332]: oval(x,179,6,10)
            stroke(*[(300+45*cos(t*pi/20),211+35*sin(t*pi/20)) for t in range(21)])
        else:
            ink('أزرق')
            oval(280,202,151,93)
            stroke((430,201),(520,122),(520,282),(430,201))
            stroke((242,111),(313,62),(344,118))
            ink('برتقالي')
            stroke((278,192),(349,163),(330,222),(278,192))
            stroke((216,125),(232,172),(233,223),(209,282))
            ink('برقوقي')
            oval(177,181,9,9)
            stroke((137,227),(159,233),(181,221))
            ink('أزرق')
            for j in range(3): oval(100-j*16,145-j*40,9+j*3,9+j*3)
        first,other=pages[(i+1)%3],pages[(i+2)%3]
        cut(first,'تخمين '+names[(i+1)%3])
        def guess(p,answer):
            p.get_by_role('textbox',name='تخمينك').fill(answer)
            wait(p,720)
            press(p,'خمّن',850)
        guess(first,wrong)
        guess(first,word)
        see(first,'صح! استنّى باقي الشلّة')
        cut(other,'التخمين الأخير وكشف الكلمة')
        guess(other,word)
        for p in pages:
            see(p,'الكلمة هي '+word)
        wait(other,2200)
    for p in pages: see(p,'النتيجة النهائية')
    cut(h,'الترتيب النهائي')
    snap(h,'result')
    wait(h,3400)
    press(h,'العودة للّمة')
    for p in pages: see(p,'غرفة الشِلّة')


def publish(source,target):
    # Windows media indexers may briefly hold a handle on a new video.
    for _ in range(15):
        try:
            source.replace(target)
            return
        except PermissionError:
            time.sleep(.45)
    from shutil import copyfile
    copyfile(source,target)


def narration(target,chapters):
    # Playwright captures video only. Align the bundled Arabic narrator with
    # the actual phase boundaries of this particular seven-card selection.
    times=[t for t,_ in chapters]
    night=times[4]-.25
    dawn=times[6]
    cues=[(times[2]-1.4,'reveal_role'),(night,'night_start'),
          (night+6.1,'scorpions_open'),(dawn-26.5,'scorpions_close'),
          (dawn-22.5,'seer_open'),(dawn-3,'seer_close'),(dawn,'dawn'),
          (times[7]-.2,'vote_early'),(times[8]-.25,'reveal_results')]
    args=[]
    filters=[]
    for i,(at,name) in enumerate(cues):
        args.extend(['-i',f'assets/scorpion-narration/{name}.mp3'])
        filters.append(f'[{i+1}:a]adelay={int(at*1000)}:all=1[a{i}]')
    labels=''.join(f'[a{i}]' for i in range(len(cues)))
    filters.append(labels+f'amix=inputs={len(cues)}:normalize=0,alimiter=limit=0.96,apad[voice]')
    with TemporaryDirectory(dir=target.parent) as tmp:
        final=Path(tmp)/'narrated.mp4'
        subprocess.run(['ffmpeg','-v','error','-i',str(target),*args,'-filter_complex',';'.join(filters),
            '-map','0:v','-map','[voice]','-map_chapters','0','-c:v','copy','-c:a','aac','-b:a','160k',
            '-shortest','-movflags','+faststart',str(final)],check=True)
        publish(final,target)


def add_chapters(target,chapters):
    duration=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration',
        '-of','csv=p=0',str(target)]))
    metadata=[';FFMETADATA1','title='+TITLE]
    for i,(at,title) in enumerate(chapters):
        until=chapters[i+1][0] if i+1<len(chapters) else duration
        metadata.extend(['[CHAPTER]','TIMEBASE=1/1000',f'START={round(at*1000)}',
                         f'END={round(until*1000)}','title='+title])
    with TemporaryDirectory(dir=target.parent) as tmp:
        info=Path(tmp)/'chapters.txt'
        info.write_text('\n'.join(metadata)+'\n',encoding='utf8')
        finished=Path(tmp)/'indexed.mp4'
        subprocess.run(['ffmpeg','-v','error','-i',str(target),'-i',str(info),'-map','0:v:0',
            '-map_metadata','1','-map_chapters','1','-c','copy','-movflags','+faststart',str(finished)],check=True)
        publish(finished,target)


def export(pages,starts,cuts,end):
    # Align cuts in the three isolated browser videos to the moment each player acted.
    inputs=[]
    filters=[]
    chapters=[]
    offset=0
    for p in pages:
        inputs.extend(['-i',str(p.video.path())])
    for i,(who,at,title) in enumerate(cuts):
        until=cuts[i+1][1] if i+1<len(cuts) else end
        begin=max(0,at-starts[who])
        chapters.append([round(offset,1),title])
        offset+=until-at
        filters.append(f'[{who}:v]trim=start={begin:.3f}:duration={until-at:.3f},setpts=PTS-STARTPTS[t{i}]')
    labels=''.join(f'[t{i}]' for i in range(len(cuts)))
    filters.append(labels+f'concat=n={len(cuts)}:v=1:a=0[out]')
    target=OUT/('six-models.mp4' if SIX else GAME+'.mp4')
    subprocess.run(['ffmpeg','-v','error','-y',*inputs,'-filter_complex',';'.join(filters),
        '-map','[out]','-c:v','libx264','-crf','17','-preset','fast','-pix_fmt','yuv420p',
        '-movflags','+faststart',str(target)],check=True)
    (OUT/('six-chapters.json' if SIX else 'chapters.json')).write_text(json.dumps(chapters,ensure_ascii=False,indent=2),encoding='utf8')
    add_chapters(target,chapters)
    if GAME=='scorpion': narration(target,chapters)
    print('Saved',target,flush=True)


def run():
    if not Path('.qa_tmp/web/index.html').exists():
        raise SystemExit('Export the local QA web build first (see README).')
    OUT.mkdir(exist_ok=True,parents=True)
    with TemporaryDirectory() as tmp, subprocess.Popen(['node','-e',FIXTURE],
            stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True) as server, sync_playwright() as pw:
        assert server.stdout.readline().strip()=='ready'
        browser=pw.chromium.launch(channel='chrome',headless=not LIVE,
            args=['--enable-unsafe-swiftshader','--start-maximized','--force-device-scale-factor=0.9'] if LIVE else ['--enable-unsafe-swiftshader'])
        pages,starts,cuts,errors=[],[],[],[]
        options={'record_video_dir':tmp,'record_video_size':SIZE} if RECORD else {}
        try:
            for i in range(4 if GAME=='scorpion' else 6 if SIX else 3):
                p=browser.new_page(no_viewport=True,**options) if LIVE else browser.new_page(viewport=SIZE,**options)
                if GAME=='mystery':
                    p.add_init_script('''window.cues=0;
                      const play=HTMLMediaElement.prototype.play;
                      HTMLMediaElement.prototype.play=function(){
                        return play.call(this).then(()=>{
                          if(this.currentSrc.includes('/investigation.'))window.cues++;
                        });
                      }''')
                starts.append(time.monotonic())
                pages.append(p)
                p.set_default_timeout(20000 if LIVE else 7000)
                p.on('pageerror',lambda e:errors.append(str(e)))
                p.on('response',lambda r:errors.append(str(r.status)+' '+r.url) if r.status>=400 else None)
            play(pages,cuts)
            end=time.monotonic()
            assert not errors,errors
            if LIVE:
                print('Live run finished. Close the host window to end the demo.',flush=True)
                if not pages[0].is_closed():
                    pages[0].wait_for_event('close',timeout=0)
        except Exception:
            for i,p in enumerate(pages):
                p.screenshot(path=f'.qa_tmp/mystery-debug-{i}.png')
                print(i,p.locator('body').inner_text()[-520:])
            raise
        finally:
            for p in pages:
                if not p.is_closed():
                    p.context.close()
            browser.close()
            server.stdin.close()
        if RECORD:
            export(pages,starts,cuts,end)


if __name__=='__main__':
    run()
