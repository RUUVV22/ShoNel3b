"""Run against the built PWA served on port 3001."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

out = Path("output/playwright/iphone")
out.mkdir(exist_ok=True, parents=True)
with sync_playwright() as pw:
    for engine in ("webkit", "chrome"):
        if engine == "webkit":
            browser = pw.webkit.launch(executable_path=os.getenv("WEBKIT_BINARY"))
        else:
            browser = pw.chromium.launch(channel="chrome")
        page = browser.new_page(is_mobile=True,has_touch=True,viewport=dict(width=393,height=852))
        page.goto("http://127.0.0.1:3001")
        page.get_by_role("button",name="أنشئ غرفة للّمة").wait_for(timeout=12000)
        assert "viewport-fit=cover" in page.locator('meta[name="viewport"]').get_attribute("content")
        # Simulate the OS insets where the headless browser reports zero.
        page.add_style_tag(content="""body > div[style*="safe-area-inset"] {padding:59px 0 34px !important}
          @media (orientation:landscape) {body > div[style*="safe-area-inset"] {padding:0 59px 21px !important}}""")
        for w,h in [(393,852),(852,393),(844,390),(390,844)]:
            page.set_viewport_size(dict(width=w,height=h))
            page.wait_for_timeout(550)
            assert page.get_by_role("img",name="شو نلعب؟",exact=True).count()==0
            covers = [page.get_by_role("button",name=name,exact=True).bounding_box() for name in
                      ["ليلة العقارب","مين وراها","كود نيمز","سباق الصور","أُرسمها","مافيا"]]
            print(engine,w,[(int(b["x"]),int(b["y"])) for b in covers])
            assert page.get_by_test_id('game-range').evaluate_all(
                'nodes=>nodes.length===6 && nodes.every(e=>e.scrollWidth<=e.clientWidth+1)'
            ),(engine,w,'player counts')
            menu=page.get_by_test_id("game-shelf")
            assert menu.evaluate("el=>el.getBoundingClientRect().bottom")<h
            assert page.evaluate("""h=>Array.from(document.querySelectorAll("[data-testid=party-scene]")).some(img=>{
                const rect=img.getBoundingClientRect();
                return getComputedStyle(img).backgroundImage.includes("radial-gradient") && rect.top<=0 && rect.bottom>=h-1 && rect.width>=innerWidth-1;
            })""",h)
            page.screenshot(path=out/f"{engine}-{w}.png")
            assert len(set(b["y"] for b in covers)) == (1 if w>h else 6)
            action=page.get_by_role("button",name="أنشئ غرفة للّمة").bounding_box()
            assert action['y']>covers[0]['y']
            if w<=h:
                assert all(abs(b['width']-covers[0]['width'])<1 for b in covers)
                menu.evaluate('e=>e.scrollTop=e.scrollHeight')
                assert page.get_by_role("button",name="أنشئ غرفة للّمة").bounding_box()==action
                menu.evaluate('e=>e.scrollTop=0')
            if w>h:
                join=page.get_by_role("button",name="انضم للشِلّة").bounding_box()
                shelf_bottom=max(b['y']+b['height'] for b in covers)
                assert min(action['y'],join['y'])-shelf_bottom>=12,(engine,w,h,'room gap')
                assert abs(action['y']-join['y'])<1
                # Verify overflow and sideways navigation without adding fake games to the app.
                shelf=page.get_by_test_id('game-shelf')
                assert shelf.evaluate('''s=>{
                    const content=s.firstElementChild;
                    const copy=content.firstElementChild.cloneNode(true);
                    content.append(copy);
                    s.scrollLeft=-100;
                    if(!s.scrollLeft)s.scrollLeft=100;
                    const ok=Math.abs(s.scrollLeft)>0;
                    copy.remove();s.scrollLeft=0;
                    return ok;
                }''')
            margin=59 if w>h else 0
            visible=[b for b in covers if b['x']>=margin and b['x']+b['width']<=w-margin]
            assert len(visible)>=3 and all(b['y']>=(0 if w>h else 59) for b in visible)
            assert page.evaluate("""() => {
              const fire = (type,n) => {
                const e = new Event(type,{bubbles:true,cancelable:true});
                e.touches=Array(n);
                return document.body.dispatchEvent(e);
              };
              return fire('touchmove',1) && !fire('touchmove',2) && !fire('gesturestart',2) && !fire('gesturechange',2);
            }""")
            if engine=="chrome":
                session=page.context.new_cdp_session(page)
                session.send("Input.synthesizePinchGesture",dict(x=w//2,y=h//2,scaleFactor=1.8,gestureSourceType="touch"))
                assert page.evaluate("visualViewport.scale")==1
                if w==390:
                    page.set_viewport_size(dict(width=390,height=650))
                    page.wait_for_timeout(450)
                    scrolled = "Array.from(document.querySelectorAll('#root *')).some(el => el.scrollTop>10)"
                    assert not page.evaluate(scrolled)
                    for y in range(420, 150, -20):
                        session.send("Input.dispatchTouchEvent",dict(type="touchStart" if y==420 else "touchMove",
                                                                    touchPoints=[dict(x=140,y=y)]))
                        page.wait_for_timeout(16)
                    session.send("Input.dispatchTouchEvent",dict(type="touchEnd",touchPoints=[]))
                    page.wait_for_function(scrolled,timeout=2500)
                session.detach()
        page.set_viewport_size(dict(width=390,height=844))
        page.wait_for_timeout(700)
        page.get_by_role("button",name="أنشئ غرفة للّمة").tap()
        page.locator("input").first.wait_for(timeout=4000)
        # Simulate the standalone iPhone reporting a viewport 55px short.
        app=browser.new_page(is_mobile=True,has_touch=True,viewport=dict(width=393,height=797),screen=dict(width=393,height=852))
        app.add_init_script("Object.defineProperty(navigator,'standalone',{value:true});Object.defineProperty(navigator,'userAgent',{value:'iPhone'})")
        app.goto("http://127.0.0.1:3001")
        menu=app.get_by_test_id('game-shelf')
        menu.wait_for(timeout=12000)
        assert app.get_by_test_id("party-scene").first.evaluate("el=>el.getBoundingClientRect().bottom")>=851
        app.set_viewport_size(dict(width=393,height=852))
        app.wait_for_timeout(400)
        assert app.get_by_test_id("party-scene").first.evaluate("el=>el.getBoundingClientRect().bottom")>=851
        page.close()
        app.close()
        # Resize one session repeatedly, including split windows and desktop.
        for touch,sizes in [(True,[(320,568),(568,320),(360,800),(800,360),(375,667),(667,375),
                                    (430,932),(932,430),(540,720),(720,540),(768,1024),(1024,768),
                                    (820,1180),(1180,820),(1024,1366),(1366,1024)]),
                            (False,[(384,780),(640,640),(900,600),(1366,768),(1920,1080),(2560,1440)])]:
            view=browser.new_page(is_mobile=touch,has_touch=touch)
            view.add_init_script('''window.clips=[];
              if(window.AudioBufferSourceNode){
              const start=AudioBufferSourceNode.prototype.start;
              AudioBufferSourceNode.prototype.start=function(...args){
                clips.push(this.buffer.duration);
                return start.apply(this,args);
              };
              }
              const play=HTMLMediaElement.prototype.play;
              HTMLMediaElement.prototype.play=function(){clips.push('media');return play.call(this)}''')
            view.goto("http://127.0.0.1:3001")
            scroll=view.get_by_test_id('game-shelf')
            scroll.wait_for(timeout=12000)
            for w,h in sizes:
                view.set_viewport_size(dict(width=w,height=h))
                view.wait_for_timeout(300)
                assert scroll.evaluate('''el=>{
                  const r=el.getBoundingClientRect();
                  return r.bottom<innerHeight && r.height>50 && r.left>=-1 && r.right<=innerWidth+1 &&
                   Array.from(document.querySelectorAll("[data-testid=party-scene]")).some(im=>{
                     const b=im.getBoundingClientRect();
                     return getComputedStyle(im).backgroundImage.includes("radial-gradient") && b.top<=0 && b.left<=0 && b.right>=innerWidth-1 && b.bottom>=innerHeight-1;
                   });
                }'''),(engine,w,h)
                scroll.evaluate('el=>el.scrollTop=el.scrollHeight')
                bottom=view.get_by_role('button',name='English',exact=True).bounding_box()
                assert bottom['y']+bottom['height']<=h+1,(engine,w,h,bottom)
                scroll.evaluate('el=>el.scrollTop=0')
            print(engine,'responsive',len(sizes),'passed')
            def press(label):
                control=view.get_by_role('button',name=label,exact=True)
                control.scroll_into_view_if_needed()
                if touch:
                    control.tap()
                else:
                    control.click()
            view.evaluate('clips.length=0')
            press('سباق الصور')
            view.wait_for_function('clips.length===1',timeout=3000)
            press('الإعدادات')
            view.get_by_role('button',name='إغلاق',exact=True).wait_for(timeout=3500)
            view.wait_for_function('clips.length>=2',timeout=3000)
            assert view.evaluate('clips.length===2 && clips.every(x=>(window.AudioContext||window.webkitAudioContext)?typeof x==="number" && x>0:x==="media")'),view.evaluate('clips')
            press('إغلاق')
            view.wait_for_timeout(800)
            press('كتم الصوت')
            view.wait_for_timeout(300)
            view.evaluate('clips.length=0')
            press('سباق الصور')
            view.wait_for_timeout(800)
            assert not view.evaluate('clips')
            view.close()
        browser.close()
