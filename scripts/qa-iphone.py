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
                      ["ليلة العقارب","مين وراها","كود نيمز","سباق الصور","ارسمها"]]
            print(engine,w,[(int(b["x"]),int(b["y"])) for b in covers])
            page.screenshot(path=out/f"{engine}-{w}.png")
            assert len(set(b["y"] for b in covers)) == (1 if w>h else 5)
            action=page.get_by_role("button",name="أنشئ غرفة للّمة").bounding_box()
            assert (action['y']>covers[0]['y']) == (w>h)
            if w>h:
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
                    scrolled = "Array.from(document.querySelectorAll('#root *')).some(el => el.scrollTop>10)"
                    assert not page.evaluate(scrolled)
                    for y in range(600, 300, -20):
                        session.send("Input.dispatchTouchEvent",dict(type="touchStart" if y==600 else "touchMove",
                                                                    touchPoints=[dict(x=140,y=y)]))
                        page.wait_for_timeout(16)
                    session.send("Input.dispatchTouchEvent",dict(type="touchEnd",touchPoints=[]))
                    page.wait_for_function(scrolled,timeout=2500)
                session.detach()
        page.get_by_role("button",name="أنشئ غرفة للّمة").tap()
        page.locator("input").first.wait_for(timeout=4000)
        browser.close()
