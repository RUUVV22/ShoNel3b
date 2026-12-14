"""Full mystery browser playthrough. Use the web export in README's Playwright section first.
Run with --record for a silent multi-perspective MP4 (ffmpeg and ffprobe on PATH).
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
OUT = Path('output/playwright/mystery-run')
LIVE = '--live' in sys.argv
RECORD = '--record' in sys.argv
SIZE = {'width': 1280, 'height': 1024}
# Dependency injection in this loopback-only fixture keeps the deal and dice repeatable.
# No access to the running game's private state or extra endpoints.
FIXTURE = """
const {createGameServer}=require('./server/src/createServer');
let seed=6;
function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
const server=createGameServer({roomManager:{random}});
server.app.use(require('express').static('.qa_tmp/web',{etag:false,lastModified:false}));
server.start(3197,'127.0.0.1').then(()=>{
  console.log('ready');
  process.stdin.resume();
  process.stdin.on('end',()=>server.stop());
});
"""


def wait(p,ms=800):
    p.wait_for_timeout(round(ms*1.68) if LIVE else ms if RECORD else min(220,ms))


def press(p,name,ms=760,role='button'):
    p.get_by_role(role,name=name,exact=True).click()
    wait(p,ms)


def see(p,name):
    p.get_by_text(name,exact=True).first.wait_for()


def snap(p,filename):
    p.screenshot(path=OUT/(filename+'.png'))


def walk(p,place):
    press(p,'ارمِ النردين',1150)
    press(p,place,1330)
    press(p,'تأكيد الحركة',1300)
    see(p,'المكان الحالي: '+place)


def propose(p,who,item):
    press(p,who,630,'radio')
    press(p,item,970,'radio')
    press(p,'قدّم الاقتراح',1350)


def play(pages,cuts):
    host,second,third=pages

    def cut(p,title):
        if LIVE:
            p.bring_to_front()
        print(title,flush=True)
        cuts.append((pages.index(p),time.monotonic(),title))
        wait(p,790)

    def evidence(asked,holder,card):
        see(holder,'عندك دليل مطابق! اختر بطاقة واحدة لإظهارها فقط لصاحب الاقتراح.')
        cut(holder,'كشف دليل خاص من '+names[pages.index(holder)])
        holder.get_by_role('button',name=card,exact=True).and_(holder.locator('button:not([aria-label])')).click()
        wait(holder,480)
        see(asked,'الدليل الخاص: '+card)
        for other in pages:
            if other is not asked:
                expect(other.get_by_text('الدليل الخاص: '+card,exact=True)).to_have_count(0)
        cut(asked,'استلام الدليل عند '+names[pages.index(asked)])
        wait(asked,870)

    names=['نور','ليلى','آدم']
    if LIVE:
        host.bring_to_front()
    host.goto(BASE)
    see(host,'أنشئ غرفة للّمة')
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
    cut(host,'اختيار اللعبة والمحققين')
    press(host,'WHO DID IT?')
    for p,name in zip(pages,['سالم','زينب','نبيل']):
        if LIVE:
            p.bring_to_front()
            wait(p,400)
        p.get_by_text(name,exact=True).first.click()
        wait(p,530)
    if LIVE:
        host.bring_to_front()
        wait(host,740)
    see(host,'جاهزين: 3 / 3')
    press(host,'يلا نلعب!',1200)
    for p in pages:
        p.locator('canvas[data-board=manor]').wait_for()
    cut(host,'القضية وأوراق نور')
    press(host,'كيف نلعب؟',2400)
    press(host,'إغلاق')
    press(host,'بطاقاتي',2300)
    see(host,'أوراقك السرية (6)')
    press(host,'إغلاق')
    cut(host,'دور نور في حمّام الحارة')
    walk(host,'حمّام الحارة')
    propose(host,'سالم','فانوس قديم')
    evidence(host,second,'حمّام الحارة')
    press(host,'دفتري')
    host.get_by_role('tab',name='الأماكن',exact=True).last.click()
    wait(host,1500)
    see(host,'شفته')
    press(host,'إغلاق')
    press(host,'أنهِ دوري',450)
    cut(second,'دور ليلى في دكّان الحارة')
    walk(second,'دكّان الحارة')
    propose(second,'هند','مطرقة نجّار')
    evidence(second,third,'هند')
    press(second,'أنهِ دوري',450)
    cut(third,'دور آدم في مقهى الحارة')
    walk(third,'مقهى الحارة')
    propose(third,'زينب','مفتاح نحاسي')
    evidence(third,host,'مفتاح نحاسي')
    press(third,'أنهِ دوري',450)
    cut(host,'الممر السرّي إلى سطح أحد البيوت')
    press(host,'ممر سرّي إلى سطح أحد البيوت',1400)
    see(host,'المكان الحالي: سطح أحد البيوت')
    propose(host,'سالم','فانوس قديم')
    see(host,'ما حد معه دليل مطابق')
    wait(host,1300)
    cut(host,'الاتهام النهائي')
    press(host,'اتهام نهائي',1200)
    for name in ['سالم','سطح أحد البيوت','فانوس قديم']:
        press(host,name,820,'radio')
    press(host,'أكيد، قدّم اتهامي',400)
    for p in pages:
        for text in ['انكشفت الحقيقة!','نور حل القضية!','مين؟ سالم','وين؟ سطح أحد البيوت','بأي غرض؟ فانوس قديم']:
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


def add_chapters(target,chapters):
    duration=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration',
        '-of','csv=p=0',str(target)]))
    metadata=[';FFMETADATA1','title=مين وراها؟  •  سر القصر']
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
        finished.replace(target)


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
    target=OUT/'mystery.mp4'
    subprocess.run(['ffmpeg','-v','error','-y',*inputs,'-filter_complex',';'.join(filters),
        '-map','[out]','-c:v','libx264','-crf','17','-preset','fast','-pix_fmt','yuv420p',
        '-movflags','+faststart',str(target)],check=True)
    (OUT/'chapters.json').write_text(json.dumps(chapters,ensure_ascii=False,indent=2),encoding='utf8')
    add_chapters(target,chapters)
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
            for i in range(3):
                p=browser.new_page(no_viewport=True,**options) if LIVE else browser.new_page(viewport=SIZE,**options)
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
