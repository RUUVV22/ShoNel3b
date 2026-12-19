"""Verify brand 10 startup against the local Expo web build."""
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    for engine in ('chrome','webkit'):
        browser = pw.chromium.launch(channel='chrome') if engine=='chrome' else pw.webkit.launch(executable_path=os.getenv('WEBKIT_BINARY'))
        for language,width,height,reduce in [('ar',320,568,False),('en',844,390,False),('ar',390,844,True)]:
            p=browser.new_page(viewport=dict(width=width,height=height),is_mobile=True,has_touch=True,reduced_motion='reduce' if reduce else 'no-preference')
            errors=[]
            p.on('pageerror',lambda err:errors.append(str(err)))
            p.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
            p.add_init_script(f"localStorage.setItem('@sho-nel3b/language','{language}')")
            p.goto("http://127.0.0.1:3001/", wait_until='domcontentloaded')
            intro=p.get_by_test_id('brand-intro')
            intro.wait_for(timeout=8000)
            p.wait_for_timeout(180 if reduce else 1640)
            assert intro.get_attribute('aria-label')==('شو نلعب؟' if language=='ar' else 'Sho Nel3b?')
            box=intro.bounding_box()
            assert box['height']<=height and box['width']<=width
            assert intro.evaluate('''el=>Array.from(el.querySelectorAll("img")).filter(im=>im.complete&&im.naturalWidth>0).length''')==10
            p.get_by_test_id('menu-scroll').wait_for(timeout=1500 if reduce else 3000)
            assert not errors,errors
            print(engine,language,width,height,'reduced' if reduce else 'motion','OK')
            p.close()
        browser.close()
