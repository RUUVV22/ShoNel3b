from pathlib import Path
import json,subprocess
from playwright.sync_api import sync_playwright
Path('.qa_tmp').mkdir(exist_ok=True)
subprocess.run(['node','scripts/mafia-art.cjs'],check=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome')
 p=b.new_page(viewport=dict(width=800,height=1100))
 path=Path('.qa_tmp/plates.html')
 path.write_text('<style>@font-face{font-family:T;src:url(../node_modules/@expo-google-fonts/tajawal/800ExtraBold/Tajawal_800ExtraBold.ttf)}body{margin:0;font-family:T}</style><main></main>')
 p.goto(path.resolve().as_uri())
 p.evaluate("document.fonts.load('80px T','المحقق')")
 for k,v in json.loads(Path('.qa_tmp/plates.json').read_text(encoding='utf8')).items():
  p.evaluate("v=>document.querySelector('main').innerHTML=v",v)
  p.locator('svg').screenshot(path='assets/mafia/'+k+'.png',omit_background=True)
 b.close()
